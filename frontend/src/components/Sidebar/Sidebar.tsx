import { useEffect, useState } from 'react';
import { diagramsApi, templatesApi } from '../../services/api';
import type { DiagramMeta, Template } from '../../types';

interface Props {
  onOpenDiagram: (id: string) => void;
  onNewFromTemplate: (template: Template) => void;
  activeDiagramId?: string;
}

export function Sidebar({ onOpenDiagram, onNewFromTemplate, activeDiagramId }: Props) {
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    diagramsApi.list().then(setDiagrams).catch(console.error);
    templatesApi.list().then(setTemplates).catch(console.error);
  }, []);

  const builtIn = templates.filter(t => t.builtIn);
  const custom = templates.filter(t => !t.builtIn);
  const icons: Record<string, string> = {
    'dmz': '🛡', 'strangler-fig': '🌿', 'capability-map': '🗺',
    'data-architecture': '🗄', 'bpmn-workflow': '⚙', 'sequence': '↔',
  };

  return (
    <div style={{ width: 220, background: '#fff', borderRight: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid #E2E8F0' }}>
        <input
          placeholder="Search diagrams…"
          style={{ width: '100%', padding: '5px 8px', border: '1px solid #E2E8F0', borderRadius: 4, fontSize: 12, fontFamily: 'inherit', outline: 'none', background: '#F8FAFC' }}
        />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Recent */}
        <div style={{ padding: '8px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>Recent</div>
        {diagrams.slice(0, 8).map(d => (
          <div
            key={d.id}
            onClick={() => onOpenDiagram(d.id)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: d.id === activeDiagramId ? '#1B2B5A' : '#4A5568', background: d.id === activeDiagramId ? '#EBF0F9' : 'transparent', borderLeft: d.id === activeDiagramId ? '2.5px solid #2A3F7E' : '2.5px solid transparent' }}
          >
            <span>🏗</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
          </div>
        ))}

        {/* Built-in templates */}
        <div style={{ padding: '10px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>Built-in Templates</div>
        {builtIn.map(t => (
          <div
            key={t.id}
            onClick={() => onNewFromTemplate(t)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: '#4A5568' }}
          >
            <span>{icons[t.id] ?? '📄'}</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
          </div>
        ))}

        {/* Custom templates */}
        {custom.length > 0 && (
          <>
            <div style={{ padding: '10px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>My Templates</div>
            {custom.map(t => (
              <div
                key={t.id}
                onClick={() => onNewFromTemplate(t)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: '#4A5568' }}
              >
                <span>🔧</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
              </div>
            ))}
          </>
        )}

        <div
          style={{ margin: '8px 10px', padding: '6px', border: '1px dashed #E2E8F0', borderRadius: 4, fontSize: 11, color: '#A0AEC0', cursor: 'pointer', textAlign: 'center' }}
          onClick={() => alert('Ask the AI to generate a diagram, then click "Save as Template" in the toolbar.')}
        >+ New Template</div>
      </div>

      <div style={{ padding: '8px 10px', borderTop: '1px solid #E2E8F0', fontSize: 11, color: '#A0AEC0', display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E' }} />
        Connected · GPT-4.1
      </div>
    </div>
  );
}
