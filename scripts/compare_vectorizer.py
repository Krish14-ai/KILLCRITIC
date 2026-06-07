import joblib
import numpy as np
from onnxruntime import InferenceSession

def compare(sample_path: str):
    vec = joblib.load('ml/vectorizer.joblib')
    with open(sample_path, 'r') as f:
        s = f.read()
    X = [' '.join([t for t in s.split() if t.strip()])]
    XV = vec.transform(X).astype('float32').toarray()
    print('joblib sum, max, nnz:', XV.sum(), XV.max(), (XV!=0).sum())
    sess = InferenceSession('models/vectorizer_v1.onnx')
    inp = sess.get_inputs()[0].name
    outs = sess.run(None, {inp: np.array(X, dtype=object)})
    for out in outs:
        a = np.array(out)
        print('onnx out shape', a.shape, 'sum', a.sum() if a.size else None, 'max', a.max() if a.size else None, 'nnz', (a!=0).sum() if a.size else None)

if __name__ == '__main__':
    import sys
    sample = sys.argv[1] if len(sys.argv) > 1 else 'VALIDATE/Adduser3.txt'
    compare(sample)
