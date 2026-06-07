import os
import joblib
import numpy as np
from onnxruntime import InferenceSession

def inspect(sample_path: str, n=5):
    vec = joblib.load('ml/vectorizer.joblib')
    model = joblib.load('ml/xgb_model.joblib')
    sess = InferenceSession('models/model_v1.onnx')

    files = [os.path.join('VALIDATE', f) for f in os.listdir('VALIDATE') if f.endswith('.txt')]
    for fn in files[:n]:
        s = open(fn, 'r').read()
        X = [' '.join([t for t in s.split() if t.strip()])]
        XV = vec.transform(X)
        prob_joblib = model.predict_proba(XV)[:, 1]
        XV_dense = XV.astype('float32').toarray()
        input_name = sess.get_inputs()[0].name
        outputs = sess.run(None, {input_name: XV_dense})
        print('FILE:', fn)
        print(' joblib proba shape:', prob_joblib.shape, 'values:', prob_joblib)
        for i, out in enumerate(outputs):
            a = np.array(out)
            print(f' onnx output[{i}] shape', a.shape, 'values:', a)
        print('-' * 60)

if __name__ == '__main__':
    inspect('VALIDATE', n=5)
