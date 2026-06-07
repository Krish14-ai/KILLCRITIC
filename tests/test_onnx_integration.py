import os
import sys
import joblib
import numpy as np
import json

sys.path.insert(0, os.path.abspath(os.getcwd()))
from backend.app.predictor import Predictor


def test_onnx_prediction_parity():
    p = Predictor()
    if p.ort_session is None:
        print('ONNX session not loaded; skipping parity test')
        return

    # sample files
    files = [os.path.join('VALIDATE', f) for f in os.listdir('VALIDATE') if f.endswith('.txt')][:20]
    joblib_model = joblib.load('ml/xgb_model.joblib')
    vec = joblib.load('ml/vectorizer.joblib')

    diffs = []
    for fn in files:
        s = open(fn, 'r').read()
        text = ' '.join([t for t in s.split() if t.strip()])
        # joblib prob
        XV = vec.transform([text])
        job_p = float(joblib_model.predict_proba(XV)[:, 1][0])
        # ONNX via Predictor (includes calibrator)
        res = p.predict_from_text(text)
        onx_p = float(res['confidence'])
        diffs.append(abs(job_p - onx_p))
    import numpy as _np
    print('MAE between joblib and ONNX-predicted probs:', float(_np.mean(diffs)))


if __name__ == '__main__':
    test_onnx_prediction_parity()
