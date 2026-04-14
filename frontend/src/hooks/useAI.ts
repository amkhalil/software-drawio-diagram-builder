import { useState, useCallback } from 'react';
import { aiApi } from '../services/api';
import type { ChatMessage, ConfirmResult } from '../types';

export function useAI(onXmlReady: (xml: string) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<ConfirmResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentXml, setCurrentXml] = useState('');
  const [currentDiagramType, setCurrentDiagramType] = useState('');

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
      const { xml } = await aiApi.generate(confirmed);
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
      setPending(confirmResult);
      push({ role: 'confirm', content: 'I analysed the image. Here is what I extracted:', confirmResult });
      setCurrentXml(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Image analysis failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, pending, loading, sendPrompt, confirmAndGenerate, sendChat, sendImage };
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
