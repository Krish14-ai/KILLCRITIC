import os
import json
from threading import Lock

_lock = Lock()
# Store history inside backend/ so it works on Railway (../../ml/ won't exist there)
_hist_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), '..', 'data', 'history.json')


def add_record(record: dict):
    with _lock:
        os.makedirs(os.path.dirname(_hist_path), exist_ok=True)
        data = []
        if os.path.exists(_hist_path):
            try:
                with open(_hist_path, 'r') as f:
                    data = json.load(f)
            except Exception:
                data = []
        data.append(record)
        with open(_hist_path, 'w') as f:
            json.dump(data[-1000:], f)


def get_history(limit=100):
    with _lock:
        if not os.path.exists(_hist_path):
            return []
        try:
            with open(_hist_path, 'r') as f:
                data = json.load(f)
                return data[-limit:][::-1]
        except Exception:
            return []
