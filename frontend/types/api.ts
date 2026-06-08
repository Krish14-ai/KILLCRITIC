export interface HealthResponse {
  status: string;
}

export interface PredictionResponse {
  prediction: "normal" | "attack";
  confidence: number;
  risk_score: number;
  threshold: number;
  inference_ms: number;
  model_version: string;
}

export interface MetricsResponse {
  total_records: number;
  attacks: number;
  attack_rate: number;
  avg_inference_ms: number;
  model_version: string | null;
  average_inference_ms: number | null;
  average_request_ms: number | null;
}

export interface HistoryRecord {
  timestamp: number;
  filename: string | null;
  prediction: "normal" | "attack";
  confidence: number;
  inference_ms: number;
}
