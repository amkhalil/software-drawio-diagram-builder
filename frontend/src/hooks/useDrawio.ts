import { useRef, useCallback, useEffect } from 'react';

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&spin=1&libraries=1&lang=en';

export function useDrawio(onSave?: (xml: string) => void) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Send a message to the draw.io iframe
  const send = useCallback((msg: object) => {
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(msg), '*');
  }, []);

  // Load XML into the editor
  const loadXml = useCallback((xml: string) => {
    send({ action: 'load', xml, autosave: 1 });
  }, [send]);

  // Request current XML via export action
  const getXml = useCallback((): Promise<string> => {
    return new Promise(resolve => {
      const handler = (e: MessageEvent) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.event === 'export' || msg.event === 'save') {
            window.removeEventListener('message', handler);
            resolve(msg.xml ?? msg.data);
          }
        } catch {}
      };
      window.addEventListener('message', handler);
      send({ action: 'export', format: 'xml' });
      // Timeout after 3s
      setTimeout(() => { window.removeEventListener('message', handler); resolve(''); }, 3000);
    });
  }, [send]);

  // Request PNG export at 2x scale for high quality
  const exportPng = useCallback((): Promise<string> => {
    return new Promise(resolve => {
      const handler = (e: MessageEvent) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.event === 'export' && msg.format === 'png') {
            window.removeEventListener('message', handler);
            resolve(msg.data.replace('data:image/png;base64,', ''));
          }
        } catch {}
      };
      window.addEventListener('message', handler);
      send({ action: 'export', format: 'png', scale: 2 });
      setTimeout(() => { window.removeEventListener('message', handler); resolve(''); }, 5000);
    });
  }, [send]);

  // Handle messages FROM the iframe
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === 'save') onSave?.(msg.xml);
        if (msg.event === 'init') send({ action: 'status' });
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [send, onSave]);

  return { iframeRef, loadXml, getXml, exportPng };
}

export { DRAWIO_URL };
