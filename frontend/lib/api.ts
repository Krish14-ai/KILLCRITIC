import type {
  HealthResponse,
  MetricsResponse,
  HistoryRecord,
  PredictionResponse,
} from "@/types/api";

const BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const fetchHealth = () => get<HealthResponse>("/health");

export const fetchMetrics = () => get<MetricsResponse>("/metrics");

export const fetchHistory = (limit = 100) =>
  get<HistoryRecord[]>(`/history?limit=${limit}`);

export async function predict(file: File): Promise<PredictionResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}/predict`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<PredictionResponse>;
}
