import { forwardRef, useImperativeHandle } from 'react';
import { useDrawio } from '../../hooks/useDrawio';

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&spin=1&libraries=1&lang=en';

export interface DrawioCanvasHandle {
  loadXml: (xml: string) => void;
  getXml: () => Promise<string>;
  exportPng: () => Promise<string>;
}

interface Props {
  onSave?: (xml: string) => void;
}

export const DrawioCanvas = forwardRef<DrawioCanvasHandle, Props>(({ onSave }, ref) => {
  const { iframeRef, loadXml, getXml, exportPng } = useDrawio(onSave);

  useImperativeHandle(ref, () => ({ loadXml, getXml, exportPng }));

  return (
    <iframe
      ref={iframeRef}
      src={DRAWIO_URL}
      style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
      title="draw.io editor"
    />
  );
});

DrawioCanvas.displayName = 'DrawioCanvas';
