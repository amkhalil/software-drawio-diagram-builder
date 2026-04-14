import type { CSSProperties, RefObject } from 'react';
import type { DrawioCanvasHandle } from '../Canvas/DrawioCanvas';
import { diagramsApi, exportApi } from '../../services/api';

interface Props {
  activeDiagramId?: string;
  activeDiagramName?: string;
  canvasRef: RefObject<DrawioCanvasHandle>;
  onSaved: (id: string, name: string) => void;
}

export function Toolbar({ activeDiagramId, activeDiagramName, canvasRef, onSaved }: Props) {
  const handleSave = async () => {
    if (!canvasRef.current) return;
    const xml = await canvasRef.current.getXml();
    if (!xml) return;
    const name = activeDiagramName ?? prompt('Name this diagram:') ?? 'untitled';
    const id = activeDiagramId ?? name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    await diagramsApi.save(id, xml);
    onSaved(id, name);
  };

  const handleDownloadDrawio = async () => {
    if (!canvasRef.current) return;
    const xml = await canvasRef.current.getXml();
    if (!xml) return;
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.drawio`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = new Blob([Uint8Array.from(atob(pngBase64), c => c.charCodeAt(0))], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPptx = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = await exportApi.toPptx(pngBase64, activeDiagramName ?? 'Architecture Diagram', 'Exhibit 1');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.pptx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDocx = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = await exportApi.toDocx(pngBase64, activeDiagramName ?? 'Architecture Diagram');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const btn = (label: string, onClick: () => void, style?: CSSProperties) => (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.07)', color: '#E2E8F0', fontSize: 11.5, fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', ...style }}>
      {label}
    </button>
  );

  return (
    <div style={{ height: 48, background: '#1B2B5A', display: 'flex', alignItems: 'center', padding: '0 14px', gap: 6, flexShrink: 0, borderBottom: '1px solid #162244' }}>
      <span style={{ fontFamily: 'Playfair Display, serif', fontSize: 15, color: '#fff', fontWeight: 700, marginRight: 10 }}>
        Architect<span style={{ color: '#94B4E0' }}>AI</span>
      </span>
      <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.12)', margin: '0 4px' }} />
      {btn('+ New Diagram', () => {}, { background: '#2A3F7E', borderColor: '#3A5299' })}
      {btn('💾 Save', handleSave)}
      <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.12)', margin: '0 2px' }} />
      {btn('⬇ Download .drawio', handleDownloadDrawio, { borderColor: 'rgba(100,200,100,0.3)', color: '#86EFAC' })}
      {btn('↗ Export PNG', handleExportPng)}
      {btn('↗ Export PPTX', handleExportPptx)}
      {btn('↗ Export DOCX', handleExportDocx)}
      <div style={{ flex: 1 }} />
      {btn('Theme ▾', () => {})}
      {btn('⚙', () => {})}
    </div>
  );
}
