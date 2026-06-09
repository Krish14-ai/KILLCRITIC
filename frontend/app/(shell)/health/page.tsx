'use client';

import { useEffect, useState, useCallback } from 'react';
import { fetchHealth } from '@/lib/api';

const ENDPOINTS = [
  { method: 'GET',  path: '/health',  description: 'Service health check' },
  { method: 'POST', path: '/predict', description: 'Syscall trace classification' },
  { method: 'GET',  path: '/metrics', description: 'Prediction statistics' },
  { method: 'GET',  path: '/history', description: 'Audit log (recent predictions)' },
];

export default function HealthPage() {
  const [status, setStatus] = useState<'unknown' | 'up' | 'down'>('unknown');
  const [latency, setLatency] = useState<number | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);

  const check = useCallback(async () => {
    setLoading(true);
    const t0 = performance.now();
    try {
      await fetchHealth();
      setLatency(Math.round(performance.now() - t0));
      setStatus('up');
    } catch {
      setStatus('down');
      setLatency(null);
    } finally {
      setLastChecked(new Date());
      setLoading(false);
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  const isUp = status === 'up';
  const isDown = status === 'down';

  const dotColor = isUp ? 'var(--accent)' : isDown ? 'var(--attack)' : 'var(--warning)';
  const labelColor = isUp ? 'var(--accent)' : isDown ? 'var(--attack)' : 'var(--muted)';
  const label = isUp ? 'OPERATIONAL' : isDown ? 'UNREACHABLE' : 'CHECKING…';

  return (
    <div style={{ padding: '32px 36px', maxWidth: '800px' }} className="fade-in">
      <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: 'var(--text)' }}>API Health</h1>
      <p style={{ margin: '4px 0 28px', fontSize: '13px', color: 'var(--muted)' }}>Backend connectivity and endpoint status</p>

      {/* Status card */}
      <div style={{
        background: 'var(--card)', border: `1px solid ${isUp ? '#10b98130' : isDown ? '#ef444430' : 'var(--border)'}`,
        borderRadius: '12px', padding: '28px 24px', marginBottom: '20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '50%',
            background: isUp ? 'var(--accent-dim)' : isDown ? 'var(--attack-dim)' : '#ffffff10',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px',
          }}>
            {isUp ? '✅' : isDown ? '🔴' : '⟳'}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span className={isUp ? 'pulse-dot' : ''} style={{ width: '8px', height: '8px', borderRadius: '50%', background: dotColor, display: 'inline-block' }} />
              <span style={{ fontSize: '20px', fontWeight: 700, color: labelColor }}>{label}</span>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--muted)' }}>
              {process.env.NEXT_PUBLIC_API_URL ?? 'https://killcritic-production.up.railway.app'}
              {lastChecked && <span style={{ marginLeft: '12px' }}>· Last checked {lastChecked.toLocaleTimeString()}</span>}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          {latency !== null && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--accent)' }}>{latency}<span style={{ fontSize: '14px', fontWeight: 400, marginLeft: '2px' }}>ms</span></div>
              <div style={{ fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Round Trip</div>
            </div>
          )}
          <button onClick={check} disabled={loading}
            style={{
              background: 'var(--accent)', color: '#000', border: 'none',
              borderRadius: '8px', padding: '9px 18px', fontSize: '13px', fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s',
            }}>
            {loading ? '⟳ Checking' : '↺ Refresh'}
          </button>
        </div>
      </div>

      {/* Endpoints list */}
      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>
          Available Endpoints
        </div>
        {ENDPOINTS.map(({ method, path, description }, i) => (
          <div key={path} style={{
            display: 'flex', alignItems: 'center', gap: '14px',
            padding: '14px 20px',
            borderBottom: i < ENDPOINTS.length - 1 ? '1px solid var(--border)' : 'none',
          }}>
            <span style={{
              padding: '2px 7px', borderRadius: '5px', fontSize: '11px', fontWeight: 700,
              background: method === 'POST' ? '#3b82f620' : '#6366f120',
              color: method === 'POST' ? '#60a5fa' : '#a5b4fc',
              border: `1px solid ${method === 'POST' ? '#3b82f630' : '#6366f130'}`,
              minWidth: '40px', textAlign: 'center',
            }}>{method}</span>
            <code style={{ fontSize: '13px', color: 'var(--accent)', flex: '0 0 auto' }}>{path}</code>
            <span style={{ fontSize: '13px', color: 'var(--muted)' }}>{description}</span>
            <span style={{ marginLeft: 'auto', fontSize: '11px', fontWeight: 600,
              color: isUp ? 'var(--accent)' : isDown ? 'var(--attack)' : 'var(--muted)' }}>
              {isUp ? '● UP' : isDown ? '● DOWN' : '○ —'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
