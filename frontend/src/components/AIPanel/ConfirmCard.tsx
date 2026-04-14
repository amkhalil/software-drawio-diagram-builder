import type { ConfirmResult } from '../../types';

interface Props {
  result: ConfirmResult;
  onConfirm: (r: ConfirmResult) => void;
  onCancel: () => void;
}

export function ConfirmCard({ result, onConfirm, onCancel }: Props) {
  const rows: Array<[string, string]> = [
    ['Type', result.diagramType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())],
    ['Cloud', result.cloudPlatform],
    ['Theme', result.theme],
    ...result.summary.map((s, i) => [`${i + 1}.`, s] as [string, string]),
  ];

  return (
    <div style={{ border: '1.5px solid #2A3F7E', borderRadius: 6, overflow: 'hidden', maxWidth: '95%' }}>
      <div style={{ background: '#1B2B5A', padding: '6px 10px', fontFamily: 'DM Mono, monospace', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94B4E0' }}>
        Detected — confirm before building
      </div>
      <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 8, fontSize: 11 }}>
            <span style={{ color: '#718096', fontFamily: 'monospace', minWidth: 60, flexShrink: 0 }}>{k}</span>
            <span style={{ color: '#1B2B5A', fontWeight: 500 }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '6px 10px', borderTop: '1px solid #E2E8F0' }}>
        <button
          onClick={() => onConfirm(result)}
          style={{ flex: 1, padding: '6px 0', background: '#1B2B5A', color: '#fff', border: 'none', borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
        >✓ Looks right — Build it</button>
        <button
          onClick={onCancel}
          style={{ flex: 1, padding: '6px 0', background: '#fff', color: '#4A5568', border: '1px solid #E2E8F0', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}
        >✎ Let me correct this</button>
      </div>
    </div>
  );
}
