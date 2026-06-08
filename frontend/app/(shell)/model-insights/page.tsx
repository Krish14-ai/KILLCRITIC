import React from 'react';

const METRICS = [
  { label: 'Accuracy',          value: '86.06%', sub: 'Overall classification accuracy',   color: 'var(--accent)' },
  { label: 'Balanced Accuracy', value: '89.50%', sub: 'Adjusted for class imbalance',      color: 'var(--accent)' },
  { label: 'F1 Score',          value: '0.903',  sub: 'Weighted F1 (normal + attack)',     color: 'var(--accent)' },
  { label: 'ROC-AUC',           value: '0.965',  sub: 'Area under ROC curve',              color: 'var(--accent)' },
  { label: 'Attack Recall',     value: '93%',    sub: 'Attacks correctly detected',        color: 'var(--accent)' },
  { label: 'Attack Precision',  value: '25%',    sub: 'Intentionally low (security trade-off)', color: '#f59e0b' },
];

const PIPELINE = [
  { step: '01', title: 'Syscall Tokenization',  desc: 'Raw trace → integer syscall ID sequence' },
  { step: '02', title: 'N-Gram Generation',      desc: '2–4 grams extracted from syscall sequence' },
  { step: '03', title: 'TF-IDF Vectorization',  desc: 'Sparse 512-feature matrix via joblib vectorizer' },
  { step: '04', title: 'ONNX Inference',         desc: 'XGBoost model exported to ONNX Runtime' },
  { step: '05', title: 'Isotonic Calibration',   desc: 'Raw probabilities remapped to calibrated scale' },
  { step: '06', title: 'Threshold Decision',     desc: 'p ≥ 0.67 → ATTACK, p < 0.67 → NORMAL' },
];

const ARTIFACTS = [
  { name: 'model_v1.onnx',            size: '57 KB',  desc: 'ONNX-exported XGBoost classifier' },
  { name: 'vectorizer_v1.joblib',     size: '823 KB', desc: 'Trained TF-IDF vectorizer' },
  { name: 'onnx_calibrator.joblib',   size: '0.6 KB', desc: 'Isotonic regression calibrator' },
  { name: 'threshold.json',           size: '<1 KB',  desc: 'Decision threshold config (0.67)' },
  { name: 'xgb_model.pkl',            size: '161 KB', desc: 'Fallback joblib XGBoost model' },
];

const Card = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', ...style }}>
    {children}
  </div>
);

export default function ModelInsightsPage() {
  return (
    <div style={{ padding: '32px 36px', maxWidth: '1000px' }} className="fade-in">
      <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: 'var(--text)' }}>Model Insights</h1>
      <p style={{ margin: '4px 0 28px', fontSize: '13px', color: 'var(--muted)' }}>
        XGBoost + ONNX · Trained on ADFA-LD · n-gram (2–4) + TF-IDF features
      </p>

      {/* Model version banner */}
      <Card style={{ padding: '20px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ fontSize: '36px' }}>🧠</div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '4px' }}>Active Model</div>
            <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text)' }}>KILLCRITIC v1.0</div>
            <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>XGBoost · ONNX Runtime · Isotonic Calibration</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {[
            { label: 'Threshold', value: '0.67' },
            { label: 'Features', value: '512' },
            { label: 'n-Gram', value: '2–4' },
          ].map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center', padding: '10px 18px', background: 'var(--accent-dim)', border: '1px solid #10b98130', borderRadius: '8px' }}>
              <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent)' }}>{value}</div>
              <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>{label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Performance metrics grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
        {METRICS.map(({ label, value, sub, color }) => (
          <Card key={label} style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '6px' }}>{label}</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color, lineHeight: 1, marginBottom: '4px' }}>{value}</div>
            <div style={{ fontSize: '11px', color: 'var(--muted)', lineHeight: 1.4 }}>{sub}</div>
          </Card>
        ))}
      </div>

      {/* Confusion matrix */}
      <Card style={{ padding: '20px 24px', marginBottom: '20px' }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', marginBottom: '16px' }}>Confusion Matrix (Validation Set · 3,972 samples)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '4px', maxWidth: '400px' }}>
          <div />
          {['Pred Normal', 'Pred Attack'].map(h => (
            <div key={h} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', textAlign: 'center', padding: '6px', letterSpacing: '0.04em' }}>{h}</div>
          ))}
          {[
            { row: 'Actual Normal', tn: '3,748 ✓', fp: '625 FP', tnOk: true,  fpOk: false },
            { row: 'Actual Attack', fn: '16 FN',   tp: '208 ✓', fnOk: false,  tpOk: true  },
          ].map(({ row, tn, fp, fn, tp, tnOk, fpOk, fnOk, tpOk }) => (
            <React.Fragment key={row}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', padding: '6px 10px 6px 0', display: 'flex', alignItems: 'center' }}>{row}</div>
              {tn && <div style={{ background: tnOk ? 'var(--accent-dim)' : 'var(--attack-dim)', border: `1px solid ${tnOk ? '#10b98140' : '#ef444440'}`, borderRadius: '8px', padding: '12px', textAlign: 'center', fontSize: '14px', fontWeight: 700, color: tnOk ? 'var(--accent)' : 'var(--attack)' }}>{tn}</div>}
              {fp && <div style={{ background: fpOk ? 'var(--accent-dim)' : 'var(--attack-dim)', border: `1px solid ${fpOk ? '#10b98140' : '#ef444440'}`, borderRadius: '8px', padding: '12px', textAlign: 'center', fontSize: '14px', fontWeight: 700, color: fpOk ? 'var(--accent)' : 'var(--attack)' }}>{fp}</div>}
              {fn && <div style={{ background: fnOk ? 'var(--accent-dim)' : 'var(--attack-dim)', border: `1px solid ${fnOk ? '#10b98140' : '#ef444440'}`, borderRadius: '8px', padding: '12px', textAlign: 'center', fontSize: '14px', fontWeight: 700, color: fnOk ? 'var(--accent)' : 'var(--attack)' }}>{fn}</div>}
              {tp && <div style={{ background: tpOk ? 'var(--accent-dim)' : 'var(--attack-dim)', border: `1px solid ${tpOk ? '#10b98140' : '#ef444440'}`, borderRadius: '8px', padding: '12px', textAlign: 'center', fontSize: '14px', fontWeight: 700, color: tpOk ? 'var(--accent)' : 'var(--attack)' }}>{tp}</div>}
            </React.Fragment>
          ))}
        </div>
      </Card>

      {/* Inference pipeline */}
      <Card style={{ padding: '20px 24px', marginBottom: '20px' }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', marginBottom: '16px' }}>Inference Pipeline</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
          {PIPELINE.map(({ step, title, desc }, i) => (
            <div key={step} style={{ display: 'flex', gap: '14px', paddingBottom: i < PIPELINE.length - 1 ? '16px' : '0', position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-dim)', border: '1px solid #10b98140', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>{step}</div>
                {i < PIPELINE.length - 1 && <div style={{ width: '1px', flex: 1, background: 'var(--border)', margin: '4px 0' }} />}
              </div>
              <div style={{ paddingTop: '6px' }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>{title}</div>
                <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Model artifacts */}
      <Card style={{ overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>Model Artifacts</div>
        {ARTIFACTS.map(({ name, size, desc }, i) => (
          <div key={name} style={{
            display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px',
            borderBottom: i < ARTIFACTS.length - 1 ? '1px solid var(--border)' : 'none',
          }}>
            <span style={{ fontSize: '16px' }}>📦</span>
            <code style={{ fontSize: '13px', color: 'var(--accent)', flex: '0 0 auto' }}>{name}</code>
            <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{desc}</span>
            <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>{size}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
