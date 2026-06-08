from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import time
from .predictor import Predictor
from .storage import add_record, get_history
from .metrics_store import metrics
import logging

logger = logging.getLogger(__name__)

app = FastAPI(title="KILLCRITIC API")
predictor = Predictor()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        # Vercel deployments — replace with your exact URL after first deploy
        "https://killcritic.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    ok = predictor.load_onnx()

    if not ok:
        logger.warning(
            "ONNX model not loaded at startup; "
            "service will use fallback joblib model if present"
        )


@app.get('/health')
def health():
    return {"status": "ok"}


@app.post('/predict')
async def predict(file: UploadFile = File(...)):
    content = await file.read()
    try:
        text = content.decode()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file encoding")
    start = time.time()
    result = predictor.predict_from_text(text)
    result['inference_ms'] = (time.time() - start) * 1000
    result['model_version'] = 'v1.0'
    # update runtime metrics
    try:
        metrics.add(result.get('inference_ms', 0.0), result.get('inference_ms', 0.0) + 0.0)
    except Exception:
        pass
    # store minimal history
    try:
        add_record({
            'timestamp': time.time(),
            'filename': getattr(file, 'filename', None),
            'prediction': result['prediction'],
            'confidence': result['confidence'],
            'inference_ms': result['inference_ms']
        })
    except Exception:
        pass
    return result



@app.get('/history')
def history(limit: int = 100):
    return get_history(limit)


@app.get('/metrics')
def get_metrics():
    h = get_history(1000)
    total = len(h)
    attacks = sum(1 for r in h if r.get('prediction') == 'attack')
    avg_inference = sum(r.get('inference_ms', 0) for r in h) / total if total else 0
    m = metrics.snapshot()
    return {
        'total_records': total,
        'attacks': attacks,
        'attack_rate': attacks / total if total else 0,
        'avg_inference_ms': avg_inference,
        'model_version': m.get('model_version'),
        'average_inference_ms': m.get('average_inference_ms'),
        'average_request_ms': m.get('average_request_ms'),
    }
