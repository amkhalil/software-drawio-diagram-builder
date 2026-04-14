import { useRef, useEffect } from 'react';
import { useAI } from '../../hooks/useAI';
import { ChatMessageItem } from './ChatMessage';
import { ChatInput } from './ChatInput';
import type { ConfirmResult } from '../../types';

interface Props { onXmlReady: (xml: string) => void; }

export function AIPanel({ onXmlReady }: Props) {
  const { messages, pending, loading, hasDiagram, sendPrompt, confirmAndGenerate, sendChat, sendImage } = useAI(onXmlReady);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (text: string) => {
    // If a diagram already exists, refine it — only start fresh if there's no diagram yet
    if (hasDiagram) { sendChat(text); } else { sendPrompt(text); }
  };

  const handleConfirm = (r: ConfirmResult) => confirmAndGenerate(r);
  const handleCancelConfirm = () => sendPrompt('');

  return (
    <div style={{ width: 320, background: '#fff', borderLeft: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
      <div style={{ padding: '10px 12px 6px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1B2B5A' }}>✦ AI Assistant</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 3, padding: '2px 6px', color: '#718096' }}>
          {loading ? 'thinking…' : 'gpt-4.1'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ fontSize: 12, color: '#A0AEC0', textAlign: 'center', marginTop: 40 }}>
            Describe a diagram to get started,<br/>or select a template from the sidebar.
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessageItem
            key={i}
            message={msg}
            onConfirm={handleConfirm}
            onCancelConfirm={handleCancelConfirm}
          />
        ))}
        {loading && (
          <div style={{ fontSize: 12, color: '#A0AEC0', fontStyle: 'italic' }}>Generating…</div>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={handleSend} onImageUpload={sendImage} disabled={loading} />
    </div>
  );
}
