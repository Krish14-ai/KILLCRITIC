import os
import glob
import time
import json
import sys
import os
sys.path.insert(0, os.path.abspath(os.getcwd()))
from backend.app.predictor import Predictor
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score


def load_files(folder):
    paths = glob.glob(os.path.join(folder, '**', '*.txt'), recursive=True)
    samples = []
    for p in paths:
        try:
            with open(p, 'r', errors='ignore') as f:
                samples.append((p, ' '.join([t.strip() for t in f.read().split() if t.strip()])))
        except Exception:
            continue
    return samples


def main():
    base = os.path.abspath(os.getcwd())
    pred = Predictor()

    # Normal validation from ADFA-LD/Validation_Data_Master
    val_norm = os.path.join(base, 'ADFA-LD', 'Validation_Data_Master')
    normals = load_files(val_norm)

    # Attacks from VALIDATE/ directory in workspace
    attacks_dir = os.path.join(base, 'VALIDATE')
    attacks = load_files(attacks_dir)

    X = []
    y = []
    times = []

    for _, text in normals:
        start = time.time()
        r = pred.predict_from_text(text)
        times.append((time.time() - start) * 1000)
        X.append(r['confidence'])
        y.append(0)

    for _, text in attacks:
        start = time.time()
        r = pred.predict_from_text(text)
        times.append((time.time() - start) * 1000)
        X.append(r['confidence'])
        y.append(1)

    # simple default-threshold evaluation
    preds_default = [1 if p >= 0.5 else 0 for p in X]
    prec = precision_score(y, preds_default, zero_division=0)
    rec = recall_score(y, preds_default)
    f1 = f1_score(y, preds_default)
    acc = accuracy_score(y, preds_default)
    print(f'Default threshold=0.5 — precision={prec:.4f} recall={rec:.4f} f1={f1:.4f} accuracy={acc:.4f} avg_inference_ms={sum(times)/len(times):.2f}')

    # threshold optimization on validation set (maximize F1)
    best_thr = 0.5
    best_f1 = f1
    for thr in [i/100.0 for i in range(1,100)]:
        preds = [1 if p >= thr else 0 for p in X]
        f = f1_score(y, preds)
        if f > best_f1:
            best_f1 = f
            best_thr = thr

    print(f'Best threshold by F1={best_f1:.4f} at threshold={best_thr}')

    # save threshold
    os.makedirs('ml', exist_ok=True)
    with open(os.path.join('ml', 'threshold.json'), 'w') as f:
        json.dump({'threshold': best_thr}, f)

    print('Saved threshold to ml/threshold.json')

    # reload predictor and evaluate using new threshold
    pred = Predictor()
    preds_new = [1 if c >= pred.threshold else 0 for c in X]
    print('Re-evaluating with threshold=', pred.threshold)
    print('precision, recall, f1, accuracy =', precision_score(y, preds_new, zero_division=0), recall_score(y, preds_new), f1_score(y, preds_new), accuracy_score(y, preds_new))


if __name__ == '__main__':
    main()
