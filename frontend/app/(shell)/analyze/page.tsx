'use client';

import { useState, useCallback, useRef } from 'react';
import { predict } from '@/lib/api';
import type { PredictionResponse } from '@/types/api';

const S = {
  page: { padding: '32px 36px', maxWidth: '800px' } as React.CSSProperties,
  h1: { margin: 0, fontSize: '24px', fontWeight: 700, color: 'var(--text)' } as React.CSSProperties,
  sub: { margin: '4px 0 28px', fontSize: '13px', color: 'var(--muted)' } as React.CSSProperties,
  card: { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '24px' } as React.CSSProperties,
  label: { fontSize: '11px', fontWeight: 600, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: '6px' },
};

function RiskCircle({ score }: { score: number }) {
  const pct = Math.min(score, 100);
  const r = 44, circ = 2 * Math.PI * r;
  const dash = circ * (1 - pct / 100);
  const color = pct >= 67 ? 'var(--attack)' : pct >= 40 ? '#f59e0b' : 'var(--accent)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
      <svg width="108" height="108" viewBox="0 0 108 108">
        <circle cx="54" cy="54" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
        <circle cx="54" cy="54" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circ} strokeDashoffset={dash}
          strokeLinecap="round" transform="rotate(-90 54 54)"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
        <text x="54" y="50" textAnchor="middle" fill="var(--text)" fontSize="22" fontWeight="700">{pct}</text>
        <text x="54" y="66" textAnchor="middle" fill="var(--muted)" fontSize="10">RISK</text>
      </svg>
    </div>
  );
}

export default function AnalyzePage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => { setFile(f); setResult(null); setError(null); };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await predict(file);
      setResult(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Prediction failed');
    } finally { setLoading(false); }
  };

  const isAttack = result?.prediction === 'attack';

  return (
    <div style={S.page} className="fade-in">
      <h1 style={S.h1}>Analyze Syscall Trace</h1>
      <p style={S.sub}>Upload a syscall trace file (.txt) — space-separated syscall IDs on a single line</p>

      {/* Upload zone */}
      <div
        style={{
          ...S.card, marginBottom: '20px',
          border: `2px dashed ${dragging ? 'var(--accent)' : file ? '#10b98150' : 'var(--border)'}`,
          background: dragging ? 'var(--accent-dim)' : 'var(--card)',
          textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
        }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept=".txt,text/plain" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
        <div style={{ fontSize: '36px', marginBottom: '8px' }}>{file ? '📄' : '⬆️'}</div>
        {file ? (
          <>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--accent)' }}>{file.name}</div>
            <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
              {(file.size / 1024).toFixed(1)} KB · click to change
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: '15px', color: 'var(--text)', marginBottom: '4px' }}>Drop file here or click to browse</div>
            <div style={{ fontSize: '12px', color: 'var(--muted)' }}>Plain text file with space-separated syscall IDs</div>
          </>
        )}
      </div>

      {/* Analyze button */}
      <button
        onClick={handleSubmit}
        disabled={!file || loading}
        style={{
          width: '100%', padding: '13px', borderRadius: '10px', border: 'none',
          background: (!file || loading) ? 'var(--border)' : 'var(--accent)',
          color: (!file || loading) ? 'var(--muted)' : '#000',
          fontSize: '14px', fontWeight: 700, cursor: (!file || loading) ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s', marginBottom: '24px', letterSpacing: '0.02em',
        }}
      >
        {loading ? '⟳ Analysing…' : '🔍 Run Analysis'}
      </button>

      {error && (
        <div style={{ background: 'var(--attack-dim)', border: '1px solid #ef444430', borderRadius: '10px', padding: '14px 18px', marginBottom: '20px', fontSize: '13px', color: 'var(--attack)' }}>
          ⚠ {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div style={{ ...S.card, border: `1px solid ${isAttack ? '#ef444440' : '#10b98140'}`, animation: 'fade-in 0.3s ease forwards' }} className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ flex: 1 }}>
              <div style={S.label}>Prediction</div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: isAttack ? 'var(--attack)' : 'var(--accent)', marginBottom: '16px' }}>
                {isAttack ? '🚨 ATTACK' : '✅ NORMAL'}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { label: 'Confidence', value: `${(result.confidence * 100).toFixed(1)}%` },
                  { label: 'Threshold', value: result.threshold.toString() },
                  { label: 'Inference', value: `${result.inference_ms.toFixed(2)} ms` },
                  { label: 'Model', value: result.model_version },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div style={S.label}>{label}</div>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text)' }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* Confidence bar */}
              <div style={{ marginTop: '20px' }}>
                <div style={S.label}>Confidence Level</div>
                <div style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden', marginTop: '6px' }}>
                  <div style={{
                    height: '100%', borderRadius: '4px',
                    width: `${result.confidence * 100}%`,
                    background: isAttack ? 'var(--attack)' : 'var(--accent)',
                    transition: 'width 0.8s ease',
                  }} />
                </div>
              </div>
            </div>

            <RiskCircle score={result.risk_score} />
          </div>

          {isAttack && (
            <div style={{ marginTop: '20px', padding: '12px 14px', background: 'var(--attack-dim)', borderRadius: '8px', fontSize: '12px', color: 'var(--attack)', lineHeight: 1.5 }}>
              ⚠ Anomalous syscall patterns detected. Review the process syscall sequence and isolate if necessary.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
