'use client';

import { useEffect, useState, useCallback } from 'react';
import { fetchMetrics, fetchHistory } from '@/lib/api';
import type { MetricsResponse, HistoryRecord } from '@/types/api';

const S = {
  page: { padding: '32px 36px', maxWidth: '1100px' } as React.CSSProperties,
  header: { marginBottom: '28px' } as React.CSSProperties,
  h1: { margin: 0, fontSize: '24px', fontWeight: 700, color: 'var(--text)' } as React.CSSProperties,
  sub: { margin: '4px 0 0', fontSize: '13px', color: 'var(--muted)' } as React.CSSProperties,
  grid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '16px', marginBottom: '28px' } as React.CSSProperties,
  card: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px' } as React.CSSProperties,
  cardLabel: { fontSize: '11px', fontWeight: 600, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: '8px' },
  cardValue: { fontSize: '30px', fontWeight: 700, color: 'var(--text)', lineHeight: 1 } as React.CSSProperties,
  cardSub: { fontSize: '12px', color: 'var(--muted)', marginTop: '6px' } as React.CSSProperties,
  tableCard: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' } as React.CSSProperties,
  tableHeader: { padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' } as React.CSSProperties,
  th: { padding: '10px 16px', fontSize: '11px', fontWeight: 600, color: 'var(--muted)', textAlign: 'left' as const, letterSpacing: '0.05em', textTransform: 'uppercase' as const, borderBottom: '1px solid var(--border)' },
  td: { padding: '12px 16px', fontSize: '13px', color: 'var(--text)', borderBottom: '1px solid #0d1117' } as React.CSSProperties,
};

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div style={S.card}>
      <div style={S.cardLabel}>{label}</div>
      <div style={{ ...S.cardValue, color: accent ? 'var(--attack)' : 'var(--text)' }}>{value}</div>
      {sub && <div style={S.cardSub}>{sub}</div>}
    </div>
  );
}

function Badge({ prediction }: { prediction: 'normal' | 'attack' }) {
  const attack = prediction === 'attack';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
      background: attack ? 'var(--attack-dim)' : 'var(--accent-dim)',
      color: attack ? 'var(--attack)' : 'var(--accent)',
      border: `1px solid ${attack ? '#ef444430' : '#10b98130'}`,
    }}>
      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
      {prediction.toUpperCase()}
    </span>
  );
}

function fmt(ts: number) {
  return new Date(ts * 1000).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [m, h] = await Promise.all([fetchMetrics(), fetchHistory(20)]);
      setMetrics(m); setHistory(h);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to connect to API');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const attackPct = metrics ? (metrics.attack_rate * 100).toFixed(1) : '—';
  const totalScans = metrics?.total_records ?? 0;
  const attacks = metrics?.attacks ?? 0;
  const avgMs = metrics?.avg_inference_ms != null ? metrics.avg_inference_ms.toFixed(2) : '—';

  return (
    <div style={S.page} className="fade-in">
      <div style={S.header}>
        <h1 style={S.h1}>Security Dashboard</h1>
        <p style={S.sub}>Real-time syscall threat detection · Model v1.0 · ONNX Runtime</p>
      </div>

      {error && (
        <div style={{ background: 'var(--attack-dim)', border: '1px solid #ef444430', borderRadius: '10px', padding: '14px 18px', marginBottom: '24px', fontSize: '13px', color: 'var(--attack)' }}>
          ⚠ {error} — Is the backend running at <code>killcritic-production.up.railway.app</code>?
        </div>
      )}

      {loading ? (
        <div style={{ color: 'var(--muted)', fontSize: '14px', padding: '40px 0' }}>Loading metrics…</div>
      ) : (
        <>
          <div style={S.grid}>
            <StatCard label="Total Scans" value={totalScans.toLocaleString()} sub="Syscall traces analysed" />
            <StatCard label="Attacks Detected" value={attacks.toLocaleString()} sub="Threats flagged" accent={attacks > 0} />
            <StatCard label="Attack Rate" value={`${attackPct}%`} sub="% of traces flagged" accent={parseFloat(attackPct) > 10} />
            <StatCard label="Avg Inference" value={`${avgMs} ms`} sub="End-to-end latency" />
          </div>

          {/* Attack rate bar */}
          <div style={{ ...S.card, marginBottom: '24px' }}>
            <div style={S.cardLabel}>Detection Rate</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '8px' }}>
              <div style={{ flex: 1, height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: '4px',
                  width: `${metrics?.attack_rate ? Math.min(metrics.attack_rate * 100, 100) : 0}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--attack))',
                  transition: 'width 0.6s ease',
                }} />
              </div>
              <span style={{ fontSize: '13px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>{attackPct}% attack</span>
            </div>
            <div style={{ display: 'flex', gap: '24px', marginTop: '12px', fontSize: '12px', color: 'var(--muted)' }}>
              <span><span style={{ color: 'var(--accent)' }}>●</span> Normal: {(totalScans - attacks).toLocaleString()}</span>
              <span><span style={{ color: 'var(--attack)' }}>●</span> Attack: {attacks.toLocaleString()}</span>
            </div>
          </div>

          {/* Recent activity */}
          <div style={S.tableCard}>
            <div style={S.tableHeader}>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>Recent Activity</span>
              <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{history.length} recent records</span>
            </div>
            {history.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted)', fontSize: '13px' }}>
                No predictions yet. <a href="/analyze" style={{ color: 'var(--accent)' }}>Run your first analysis →</a>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['Timestamp', 'File', 'Prediction', 'Confidence', 'Inference'].map(h => <th key={h} style={S.th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {history.map((r, i) => (
                    <tr key={i} style={{ transition: 'background 0.1s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--card-hover)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <td style={{ ...S.td, color: 'var(--muted)', fontSize: '12px' }}>{fmt(r.timestamp)}</td>
                      <td style={{ ...S.td, maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.filename ?? '—'}</td>
                      <td style={S.td}><Badge prediction={r.prediction} /></td>
                      <td style={S.td}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '60px', height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${r.confidence * 100}%`, background: r.prediction === 'attack' ? 'var(--attack)' : 'var(--accent)', borderRadius: '2px' }} />
                          </div>
                          <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{(r.confidence * 100).toFixed(0)}%</span>
                        </div>
                      </td>
                      <td style={{ ...S.td, color: 'var(--muted)', fontSize: '12px' }}>{r.inference_ms.toFixed(2)} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
