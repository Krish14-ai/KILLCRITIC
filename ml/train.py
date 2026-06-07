import os
import glob
from sklearn.feature_extraction.text import TfidfVectorizer
from xgboost import XGBClassifier
import joblib


def load_files(folder):
    paths = glob.glob(os.path.join(folder, '**', '*.txt'), recursive=True)
    samples = []
    for p in paths:
        try:
            with open(p, 'r', errors='ignore') as f:
                samples.append(' '.join([t.strip() for t in f.read().split() if t.strip()]))
        except Exception:
            continue
    return samples


def main():
    base = os.path.join(os.getcwd(), 'ADFA-LD')
    train_norm = os.path.join(base, 'Training_Data_Master')
    attack = os.path.join(base, 'Attack_Data_Master')
    X_norm = load_files(train_norm)
    X_attack = load_files(attack)
    X = X_norm + X_attack
    y = [0] * len(X_norm) + [1] * len(X_attack)

    print(f'Loaded {len(X_norm)} normal and {len(X_attack)} attack traces')

    vec = TfidfVectorizer(ngram_range=(2, 4), max_features=20000, analyzer='word')
    Xv = vec.fit_transform(X)

    scale_pos_weight = max(1, len(X_norm) / max(1, len(X_attack)))
    clf = XGBClassifier(use_label_encoder=False, eval_metric='logloss', scale_pos_weight=scale_pos_weight)
    clf.fit(Xv, y)

    os.makedirs('ml', exist_ok=True)
    joblib.dump(vec, os.path.join('ml', 'vectorizer.joblib'))
    joblib.dump(clf, os.path.join('ml', 'xgb_model.joblib'))
    print('Saved vectorizer and model to ml/')


if __name__ == '__main__':
    main()
