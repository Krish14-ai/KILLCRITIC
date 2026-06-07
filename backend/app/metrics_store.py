import threading

class MetricsStore:
    def __init__(self):
        self.lock = threading.Lock()
        self.total_requests = 0
        self.total_inference_ms = 0.0
        self.total_request_ms = 0.0
        self.model_version = 'v1.0'

    def add(self, inference_ms: float, request_ms: float):
        with self.lock:
            self.total_requests += 1
            self.total_inference_ms += inference_ms
            self.total_request_ms += request_ms

    def snapshot(self):
        with self.lock:
            if self.total_requests:
                return {
                    'model_version': self.model_version,
                    'average_inference_ms': self.total_inference_ms / self.total_requests,
                    'average_request_ms': self.total_request_ms / self.total_requests,
                    'total_requests': self.total_requests,
                }
            else:
                return {
                    'model_version': self.model_version,
                    'average_inference_ms': 0.0,
                    'average_request_ms': 0.0,
                    'total_requests': 0,
                }


metrics = MetricsStore()
