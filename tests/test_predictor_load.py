from backend.app.predictor import Predictor


def test_load():
    p = Predictor()
    assert p.vec is not None, 'Vectorizer not loaded'
    assert p.model is not None or p.ort_session is not None, 'No model loaded (joblib or ONNX)'
    # calibrator is optional; warn if missing
    print('ONNX loaded:', p.ort_session is not None, 'Calibrator loaded:', p.calibrator is not None)


if __name__ == '__main__':
    test_load()
