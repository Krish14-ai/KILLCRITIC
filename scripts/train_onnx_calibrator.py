import os
import joblib
import numpy as np
from sklearn.isotonic import IsotonicRegression
from onnxruntime import InferenceSession


def collect_probs():
    vec = joblib.load('ml/vectorizer.joblib')
    model = joblib.load('ml/xgb_model.joblib')
    sess = InferenceSession('models/model_v1.onnx')
    files = [os.path.join('VALIDATE', f) for f in os.listdir('VALIDATE') if f.endswith('.txt')]
    onx_probs = []
    job_probs = []
    for fn in files:
        s = open(fn, 'r').read()
        X = [' '.join([t for t in s.split() if t.strip()])]
        XV = vec.transform(X)
        jp = model.predict_proba(XV)[:, 1][0]
        XV_dense = XV.astype('float32').toarray()
        input_name = sess.get_inputs()[0].name
        outputs = sess.run(None, {input_name: XV_dense})
        # find probabilities output
        prob = None
        for out in outputs:
            a = np.array(out)
            if a.ndim == 2 and a.shape[1] == 2:
                prob = float(a[0, 1])
                break
        if prob is None:
            prob = float(np.array(outputs[0]).ravel()[0])
        onx_probs.append(prob)
        job_probs.append(jp)
    return np.array(onx_probs), np.array(job_probs)


def main():
    X_onx, y_job = collect_probs()
    # fit isotonic regression monotonic mapping
    ir = IsotonicRegression(out_of_bounds='clip')
    ir.fit(X_onx, y_job)
    os.makedirs('models', exist_ok=True)
    joblib.dump(ir, os.path.join('models', 'onnx_calibrator.joblib'))
    print('Saved ONNX calibrator to models/onnx_calibrator.joblib')
    # report mean absolute error after calibration
    y_cal = ir.transform(X_onx)
    mae = float(np.mean(np.abs(y_cal - y_job)))
    print('Calibration MAE:', mae)


if __name__ == '__main__':
    main()
