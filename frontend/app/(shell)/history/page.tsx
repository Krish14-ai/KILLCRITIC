'use client';

import { useEffect, useState, useCallback } from 'react';
import { fetchHistory } from '@/lib/api';
import type { HistoryRecord } from '@/types/api';

function Badge({ prediction }: { prediction: 'normal' | 'attack' }) {
  const a = prediction === 'attack';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
      background: a ? 'var(--attack-dim)' : 'var(--accent-dim)',
      color: a ? 'var(--attack)' : 'var(--accent)',
      border: `1px solid ${a ? '#ef444430' : '#10b98130'}`,
    }}>
      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
      {prediction.toUpperCase()}
    </span>
  );
}

function fmt(ts: number) {
  return new Date(ts * 1000).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

const TH: React.CSSProperties = { padding: '10px 16px', fontSize: '11px', fontWeight: 600, color: 'var(--muted)', textAlign: 'left', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: '1px solid var(--border)' };
const TD: React.CSSProperties = { padding: '12px 16px', fontSize: '13px', color: 'var(--text)', borderBottom: '1px solid #0d1117' };

export default function HistoryPage() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(100);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRecords(await fetchHistory(limit)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const attacks = records.filter(r => r.prediction === 'attack').length;

  return (
    <div style={{ padding: '32px 36px', maxWidth: '1100px' }} className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '28px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: 'var(--text)' }}>Prediction History</h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
            {records.length} records · {attacks} attacks · {records.length - attacks} normal
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <select value={limit} onChange={e => setLimit(Number(e.target.value))}
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '8px', padding: '7px 12px', fontSize: '13px', cursor: 'pointer' }}>
            {[25, 50, 100, 250].map(n => <option key={n} value={n}>Last {n}</option>)}
          </select>
          <button onClick={load}
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--accent)', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', cursor: 'pointer' }}>
            ↺ Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: 'var(--attack-dim)', border: '1px solid #ef444430', borderRadius: '10px', padding: '14px 18px', marginBottom: '20px', fontSize: '13px', color: 'var(--attack)' }}>⚠ {error}</div>
      )}

      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--muted)', fontSize: '14px' }}>Loading…</div>
        ) : records.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--muted)', fontSize: '14px' }}>
            No records yet. <a href="/analyze" style={{ color: 'var(--accent)' }}>Run your first analysis →</a>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['#', 'Timestamp', 'Filename', 'Prediction', 'Confidence', 'Inference (ms)'].map(h => <th key={h} style={TH}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={i}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--card-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  style={{ transition: 'background 0.1s' }}>
                  <td style={{ ...TD, color: 'var(--muted)', fontSize: '12px', width: '48px' }}>{i + 1}</td>
                  <td style={{ ...TD, color: 'var(--muted)', fontSize: '12px', whiteSpace: 'nowrap' }}>{fmt(r.timestamp)}</td>
                  <td style={{ ...TD, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.filename ?? <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                  <td style={TD}><Badge prediction={r.prediction} /></td>
                  <td style={TD}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '64px', height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0 }}>
                        <div style={{ height: '100%', width: `${r.confidence * 100}%`, background: r.prediction === 'attack' ? 'var(--attack)' : 'var(--accent)', borderRadius: '2px' }} />
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{(r.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td style={{ ...TD, color: 'var(--muted)', fontSize: '12px' }}>{r.inference_ms.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
