import requests
import json


def test_predict_endpoint():
    url = 'http://127.0.0.1:8000/predict'
    files = {'file': open('tests/sample_trace.txt', 'rb')}
    r = requests.post(url, files=files)
    assert r.status_code == 200
    j = r.json()
    required = ['prediction', 'confidence', 'risk_score', 'threshold', 'model_version', 'inference_ms']
    for k in required:
        assert k in j
    print('API predict response OK')


if __name__ == '__main__':
    test_predict_endpoint()
