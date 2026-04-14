import { useState, useCallback, useRef } from 'react';
import { aiApi } from '../services/api';
import type { ChatMessage, ConfirmResult } from '../types';

export function useAI(onXmlReady: (xml: string) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<ConfirmResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentXml, setCurrentXml] = useState('');
  const [currentDiagramType, setCurrentDiagramType] = useState('');
  const pendingImageXml = useRef<string | null>(null);

  const push = (msg: ChatMessage) => setMessages(prev => [...prev, msg]);

  const sendPrompt = useCallback(async (text: string) => {
    push({ role: 'user', content: text });
    setLoading(true);
    try {
      const confirmed = await aiApi.confirm(text);
      setPending(confirmed);
      push({ role: 'confirm', content: '', confirmResult: confirmed });
    } catch (e) {
      push({ role: 'assistant', content: `Error: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  const confirmAndGenerate = useCallback(async (confirmed: ConfirmResult) => {
    setPending(null);
    setLoading(true);
    try {
      let xml: string;
      if (pendingImageXml.current) {
        // Image was already converted — use it directly instead of re-generating from metadata
        xml = pendingImageXml.current;
        pendingImageXml.current = null;
      } else {
        const result = await aiApi.generate(confirmed);
        xml = result.xml;
      }
      setCurrentXml(xml);
      setCurrentDiagramType(confirmed.diagramType);
      push({ role: 'assistant', content: '✓ Diagram generated. You can now edit it or ask me to refine it.', xml });
      onXmlReady(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Generation failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, [onXmlReady]);

  const sendChat = useCallback(async (text: string) => {
    push({ role: 'user', content: text });
    setLoading(true);
    try {
      const history = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      const { xml } = await aiApi.chat(currentXml, text, currentDiagramType, history);
      setCurrentXml(xml);
      push({ role: 'assistant', content: '✓ Diagram updated.', xml });
      onXmlReady(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Refinement failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, [messages, currentXml, currentDiagramType, onXmlReady]);

  const sendImage = useCallback(async (file: File, prompt?: string) => {
    push({ role: 'user', content: `[Image uploaded: ${file.name}]${prompt ? ` — ${prompt}` : ''}` });
    setLoading(true);
    try {
      const base64 = await fileToBase64(file);
      const { xml, confirmResult } = await aiApi.image(base64, file.type, prompt);
      pendingImageXml.current = xml;  // held until user confirms, then used directly
      setPending(confirmResult);
      push({ role: 'confirm', content: 'I analysed the image. Here is what I extracted:', confirmResult });
    } catch (e) {
      push({ role: 'assistant', content: `Image analysis failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, pending, loading, hasDiagram: !!currentXml, sendPrompt, confirmAndGenerate, sendChat, sendImage };
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
