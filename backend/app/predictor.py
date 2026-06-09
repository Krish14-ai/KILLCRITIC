import time
import os
import joblib
import json
import logging
from typing import Optional
import numpy as np
import onnxruntime as ort

class Predictor:
    def __init__(self, model_path=None, vec_path=None):
        # Resolve models directory: prefer backend/models/, fall back to repo-root models/
        # This works whether Railway root dir is set to 'backend' or repo root.
        backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
        candidate_models = os.path.join(backend_dir, 'models')
        repo_root_models = os.path.abspath(os.path.join(backend_dir, '..', 'models'))
        if os.path.isdir(candidate_models):
            self.models_dir = candidate_models
        elif os.path.isdir(repo_root_models):
            self.models_dir = repo_root_models
        else:
            self.models_dir = candidate_models  # will gracefully degrade to stub
        self.ml_dir = self.models_dir
        # Support both .joblib and .pkl for the XGBoost model
        joblib_path = os.path.join(self.models_dir, 'xgb_model.joblib')
        pkl_path = os.path.join(self.models_dir, 'xgb_model.pkl')
        self.model_path = model_path or (joblib_path if os.path.exists(joblib_path) else pkl_path)
        self.vec_path = vec_path or os.path.join(self.models_dir, 'vectorizer_v1.joblib')
        self.model = None
        self.vec = None
        self.ort_session: Optional[ort.InferenceSession] = None
        self.vec_onnx = None
        self.calibrator = None
        self.model_load_ms = None
        self.feature_time_ms = 0.0
        self.inference_time_ms = 0.0
        self.request_time_ms = 0.0
        self.request_count = 0
        logging.getLogger(__name__).setLevel(logging.INFO)
        self._load()

    def load_onnx(self, onnx_path: Optional[str] = None) -> bool:
        path = onnx_path or os.path.join(self.models_dir, 'model_v1.onnx')
        if not os.path.exists(path):
            logging.warning('ONNX model not found at %s', path)
            return False
        try:
            start = time.time()
            self.ort_session = ort.InferenceSession(path, providers=['CPUExecutionProvider'])
            # determine input type (string pipeline vs numeric features)
            try:
                inp = self.ort_session.get_inputs()[0]
                if 'string' in str(inp.type).lower() or inp.type == 'tensor(string)':
                    self.onnx_input_type = 'string'
                else:
                    self.onnx_input_type = 'float'
            except Exception:
                self.onnx_input_type = 'float'
            self.model_load_ms = (time.time() - start) * 1000.0
            logging.info('Loaded ONNX model from %s in %.2fms', path, self.model_load_ms)
            return True
        except Exception as e:
            logging.exception('Failed to load ONNX model: %s', e)
            self.ort_session = None
            return False

    def load_vectorizer_onnx(self, vec_path: Optional[str] = None) -> bool:
        path = vec_path or os.path.join(self.models_dir, 'vectorizer_v1.onnx')
        if not os.path.exists(path):
            logging.info('Vectorizer ONNX not found at %s', path)
            return False
        try:
            self.vec_onnx = ort.InferenceSession(path, providers=['CPUExecutionProvider'])
            logging.info('Loaded vectorizer ONNX from %s', path)
            return True
        except Exception as e:
            logging.exception('Failed to load vectorizer ONNX: %s', e)
            self.vec_onnx = None
            return False

    def _load(self):
        try:
            # prefer models/ vectorizer if present
            vec_candidates = [
                os.path.join(self.models_dir, 'vectorizer_v1.joblib'),
                self.vec_path,
            ]
            for p in vec_candidates:
                if os.path.exists(p):
                    self.vec = joblib.load(p)
                    break
            # load joblib XGBoost as fallback
            if os.path.exists(self.model_path):
                self.model = joblib.load(self.model_path)
            # attempt to load ONNX from models/
            self.load_onnx()
            # also attempt to load vectorizer ONNX
            self.load_vectorizer_onnx()
            # load calibrator if present
            calib_path = os.path.join(self.models_dir, 'onnx_calibrator.joblib')
            if os.path.exists(calib_path):
                try:
                    self.calibrator = joblib.load(calib_path)
                except Exception:
                    self.calibrator = None
            # load threshold if available
            thr_path = os.path.join(os.path.dirname(self.model_path), 'threshold.json')
            if os.path.exists(thr_path):
                try:
                    with open(thr_path, 'r') as f:
                        data = json.load(f)
                        self.threshold = float(data.get('threshold', 0.5))
                except Exception:
                    self.threshold = 0.5
            else:
                self.threshold = 0.5
        except Exception:
            # models not present yet — fall back to stub
            self.vec = None
            self.model = None
            self.threshold = 0.5

    def predict_from_text(self, text: str):
        # Expect syscall ids separated by whitespace
        tokens = [t for t in text.split() if t.strip()]
        self.request_count += 1
        request_start = time.time()
        if self.vec is None:
            prob = 0.9 if len(tokens) > 200 else 0.05
        else:
            X = [" ".join(tokens)]
            feat_start = time.time()
            # prefer joblib vec; otherwise try vec_onnx
            if self.vec is not None:
                XV = self.vec.transform(X)
                XV_dense = XV.astype(np.float32).toarray()
            elif getattr(self, 'vec_onnx', None) is not None:
                # run vectorizer ONNX which expects string input and outputs float features
                vin = np.array(X, dtype=object)
                v_input = self.vec_onnx.get_inputs()[0].name
                v_outs = self.vec_onnx.run(None, {v_input: vin})
                # find float output
                XV_dense = None
                for out in v_outs:
                    a = np.array(out)
                    if a.ndim == 2:
                        XV_dense = a.astype(np.float32)
                        break
                if XV_dense is None:
                    # fallback: convert first output
                    XV_dense = np.array(v_outs[0]).astype(np.float32)
            else:
                raise RuntimeError('No vectorizer available')
            # convert to dense float32 for ONNX
            feat_ms = (time.time() - feat_start) * 1000.0
            self.feature_time_ms = ((self.feature_time_ms * (self.request_count - 1)) + feat_ms) / self.request_count

            # prefer ONNX runtime if available
            if self.ort_session is not None:
                inf_start = time.time()
                input_meta = self.ort_session.get_inputs()[0]
                input_name = input_meta.name
                if getattr(self, 'onnx_input_type', 'float') == 'string':
                    # pipeline ONNX expects raw string input
                    inputs = np.array(X, dtype=object)
                    outputs = self.ort_session.run(None, {input_name: inputs})
                else:
                    outputs = self.ort_session.run(None, {input_name: XV_dense})
                inf_ms = (time.time() - inf_start) * 1000.0
                self.inference_time_ms = ((self.inference_time_ms * (self.request_count - 1)) + inf_ms) / self.request_count
                # find probability for positive class
                prob = None
                for out in outputs:
                    arr = np.array(out)
                    if arr.ndim == 2 and arr.shape[1] == 2:
                        prob = float(arr[0, 1])
                        break
                if prob is None:
                    # fallback: take first output's first value
                    prob = float(np.array(outputs[0]).ravel()[0])
                # apply calibrator mapping if available (map ONNX prob -> joblib prob)
                try:
                    if self.calibrator is not None:
                        prob = float(self.calibrator.transform([prob])[0])
                except Exception:
                    pass
            else:
                # fallback to joblib model
                prob = float(self.model.predict_proba(XV)[:, 1][0])

        request_ms = (time.time() - request_start) * 1000.0
        self.request_time_ms = ((self.request_time_ms * (self.request_count - 1)) + request_ms) / self.request_count
        # reload threshold if it changed on disk
        try:
            thr_path = os.path.join(os.path.dirname(self.model_path), 'threshold.json')
            if os.path.exists(thr_path):
                with open(thr_path, 'r') as f:
                    data = json.load(f)
                    self.threshold = float(data.get('threshold', self.threshold))
        except Exception:
            pass

        label = 'attack' if prob >= self.threshold else 'normal'
        return {
            'prediction': label,
            'confidence': round(prob, 4),
            'risk_score': int(prob * 100),
            'threshold': self.threshold
        }
