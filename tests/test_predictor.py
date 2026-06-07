import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.getcwd())))
from backend.app.predictor import Predictor


def main():
    predictor = Predictor()
    sample = '1 2 3 4 5 2 3 4 5 6 7 8 9 10 ' * 20
    res = predictor.predict_from_text(sample)
    print('Predictor test output:', res)

if __name__ == '__main__':
    main()
