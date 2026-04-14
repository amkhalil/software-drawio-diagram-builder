import type { Tab } from '../../types';

interface Props {
  tabs: Tab[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
}

export function TabBar({ tabs, activeId, onSelect, onClose, onNew }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: '#fff', borderBottom: '1px solid #E2E8F0', height: 36, padding: '0 1rem' }}>
      {tabs.map(tab => (
        <div
          key={tab.id}
          onClick={() => onSelect(tab.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px',
            height: '100%', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap',
            color: tab.id === activeId ? '#1B2B5A' : '#718096',
            fontWeight: tab.id === activeId ? 500 : 400,
            borderBottom: tab.id === activeId ? '2px solid #2A3F7E' : '2px solid transparent',
          }}
        >
          {tab.name}{tab.dirty ? ' •' : ''}
          <span
            onClick={e => { e.stopPropagation(); onClose(tab.id); }}
            style={{ fontSize: 10, opacity: 0.5, marginLeft: 2, cursor: 'pointer' }}
          >×</span>
        </div>
      ))}
      <span
        onClick={onNew}
        style={{ padding: '0 10px', fontSize: 18, color: '#A0AEC0', cursor: 'pointer', height: '100%', display: 'flex', alignItems: 'center' }}
      >+</span>
    </div>
  );
}
