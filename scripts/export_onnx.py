import os
import joblib
import json
import numpy as np
import time

def export():
    # try to import tools for both pipeline (skl2onnx) and xgboost-only conversion
    try:
        from onnxmltools import convert_xgboost
        from onnxmltools.convert.common.data_types import FloatTensorType
    except Exception:
        raise RuntimeError('Please install onnxmltools: pip install onnxmltools')

    try:
        from skl2onnx import convert_sklearn
        from skl2onnx.common.data_types import StringTensorType
        from sklearn.pipeline import Pipeline
        have_pipeline_export = True
    except Exception:
        have_pipeline_export = False

    base = os.path.abspath(os.getcwd())
    ml_dir = os.path.join(base, 'ml')
    models_dir = os.path.join(base, 'models')
    os.makedirs(models_dir, exist_ok=True)

    vec_path = os.path.join(ml_dir, 'vectorizer.joblib')
    model_path = os.path.join(ml_dir, 'xgb_model.joblib')
    if not os.path.exists(vec_path) or not os.path.exists(model_path):
        raise FileNotFoundError('vectorizer or xgb model joblib not found in ml/')

    vec = joblib.load(vec_path)
    xgb = joblib.load(model_path)

    # determine number of features expected by vectorizer
    try:
        n_features = len(vec.get_feature_names_out())
    except Exception:
        # fallback to vocabulary size
        n_features = len(vec.vocabulary_)

    # If possible, export entire pipeline (TF-IDF + XGBoost) as ONNX so preprocessing is embedded.
    pipeline_exported = False
    out_path = os.path.join(models_dir, 'model_v1.onnx')
    if have_pipeline_export:
        try:
            print('Attempting to export full sklearn pipeline (vectorizer + xgboost) to ONNX')
            from onnxmltools.utils import save_model as save_onnx_onnxml
            # build sklearn pipeline with vectorizer and xgb estimator
            sk_pipeline = Pipeline([('vec', vec), ('clf', xgb)])
            initial_type = [('input', StringTensorType([None]))]
            start = time.time()
            onx = convert_sklearn(sk_pipeline, initial_types=initial_type)
            duration = time.time() - start
            out_path = os.path.join(models_dir, 'model_v1.onnx')
            # skl2onnx returns an ONNX proto, save it
            with open(out_path, 'wb') as f:
                f.write(onx.SerializeToString())
            pipeline_exported = True
            print('Exported pipeline ONNX to', out_path)
        except Exception as e:
            print('Pipeline export failed, falling back to XGBoost-only ONNX:', e)

    if not pipeline_exported:
        print(f'Converting XGBoost to ONNX with input shape (None, {n_features})')
        initial_type = [('input', FloatTensorType([None, n_features]))]
        start = time.time()
        # prefer raw Booster for conversion when available
        model_to_convert = xgb
        try:
            if hasattr(xgb, 'get_booster'):
                model_to_convert = xgb.get_booster()
        except Exception:
            model_to_convert = xgb
        onnx_model = convert_xgboost(model_to_convert, initial_types=initial_type)
        duration = time.time() - start
        from onnxmltools.utils import save_model
        save_model(onnx_model, out_path)

    # attempt to export vectorizer alone to ONNX so we can chain ONNX vectorizer -> ONNX model
    try:
        from skl2onnx import convert_sklearn
        from skl2onnx.common.data_types import StringTensorType
        print('Exporting TF-IDF vectorizer to ONNX as vectorizer_v1.onnx')
        vec_onx = convert_sklearn(vec, initial_types=[('input', StringTensorType([None]))])
        vec_out = os.path.join(models_dir, 'vectorizer_v1.onnx')
        with open(vec_out, 'wb') as f:
            f.write(vec_onx.SerializeToString())
        print('Saved vectorizer ONNX to', vec_out)
    except Exception as e:
        print('Vectorizer ONNX export failed (optional):', e)

    # save vectorizer and threshold and metadata
    joblib.dump(vec, os.path.join(models_dir, 'vectorizer_v1.joblib'))
    # copy threshold if exists
    thr_src = os.path.join(ml_dir, 'threshold.json')
    if os.path.exists(thr_src):
        import shutil
        shutil.copy(thr_src, os.path.join(models_dir, 'threshold.json'))

    metadata = {
        'model_version': 'v1.0',
        'algorithm': 'XGBoost',
        'feature_type': 'TF-IDF'
    }
    # attach threshold if available
    try:
        with open(os.path.join(models_dir, 'threshold.json'), 'r') as f:
            t = json.load(f)
            metadata['threshold'] = float(t.get('threshold', 0.5))
    except Exception:
        metadata['threshold'] = 0.5

    with open(os.path.join(models_dir, 'metadata.json'), 'w') as f:
        json.dump(metadata, f, indent=2)

    print('Saved ONNX model to', out_path)
    print('Model conversion took %.3fs' % duration)


if __name__ == '__main__':
    export()
