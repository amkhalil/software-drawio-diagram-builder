import { useRef, useState, useCallback } from 'react';
import { Toolbar } from './components/Toolbar/Toolbar';
import { Sidebar } from './components/Sidebar/Sidebar';
import { DrawioCanvas, type DrawioCanvasHandle } from './components/Canvas/DrawioCanvas';
import { TabBar } from './components/Canvas/TabBar';
import { AIPanel } from './components/AIPanel/AIPanel';
import { diagramsApi } from './services/api';
import type { Tab, Template } from './types';

let tabCounter = 0;

export default function App() {
  const canvasRef = useRef<DrawioCanvasHandle>(null);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string>('');

  const activeTab = tabs.find(t => t.id === activeTabId);

  const openTab = useCallback((id: string, name: string, xml: string) => {
    setTabs(prev => {
      const existing = prev.find(t => t.id === id);
      if (existing) { setActiveTabId(id); return prev; }
      const newTab: Tab = { id, name, xml, dirty: false };
      setActiveTabId(id);
      return [...prev, newTab];
    });
    setTimeout(() => canvasRef.current?.loadXml(xml), 100);
  }, []);

  const handleOpenDiagram = useCallback(async (id: string) => {
    const diagram = await diagramsApi.get(id);
    openTab(diagram.id, diagram.name, diagram.xml);
  }, [openTab]);

  const handleNewFromTemplate = useCallback((template: Template) => {
    const id = `new-${++tabCounter}`;
    openTab(id, `New ${template.name}`, '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>');
  }, [openTab]);

  const handleXmlReady = useCallback((xml: string) => {
    const id = `generated-${++tabCounter}`;
    openTab(id, `Generated Diagram ${tabCounter}`, xml);
  }, [openTab]);

  const handleTabSelect = useCallback((id: string) => {
    setActiveTabId(id);
    const tab = tabs.find(t => t.id === id);
    if (tab) setTimeout(() => canvasRef.current?.loadXml(tab.xml), 50);
  }, [tabs]);

  const handleTabClose = useCallback((id: string) => {
    setTabs(prev => {
      const next = prev.filter(t => t.id !== id);
      if (activeTabId === id && next.length > 0) {
        setActiveTabId(next[next.length - 1].id);
        setTimeout(() => canvasRef.current?.loadXml(next[next.length - 1].xml), 50);
      }
      return next;
    });
  }, [activeTabId]);

  const handleSave = useCallback((id: string, name: string) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, id, name, dirty: false } : t));
    if (activeTabId !== id) setActiveTabId(id);
  }, [activeTabId]);

  const handleDrawioSave = useCallback((xml: string) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, xml, dirty: true } : t));
  }, [activeTabId]);

  return (
    <>
      <Toolbar
        activeDiagramId={activeTab?.id}
        activeDiagramName={activeTab?.name}
        canvasRef={canvasRef}
        onSaved={handleSave}
      />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar
          onOpenDiagram={handleOpenDiagram}
          onNewFromTemplate={handleNewFromTemplate}
          activeDiagramId={activeTab?.id}
        />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <TabBar
            tabs={tabs}
            activeId={activeTabId}
            onSelect={handleTabSelect}
            onClose={handleTabClose}
            onNew={() => handleNewFromTemplate({ id: 'blank', name: 'Blank', description: '', category: '', builtIn: true, defaultTheme: 'default' })}
          />
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <DrawioCanvas ref={canvasRef} onSave={handleDrawioSave} />
          </div>
        </div>
        <AIPanel onXmlReady={handleXmlReady} />
      </div>
    </>
  );
}
