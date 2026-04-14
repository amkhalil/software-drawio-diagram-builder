import { useState, useRef, type KeyboardEvent, type ChangeEvent } from 'react';

interface Props {
  onSend: (text: string) => void;
  onImageUpload: (file: File, prompt?: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, onImageUpload, disabled }: Props) {
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prompt = window.prompt('Describe any specific requirements for this diagram (optional):') ?? undefined;
    onImageUpload(file, prompt || undefined);
    e.target.value = '';
  };

  return (
    <div style={{ padding: '8px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6, padding: '6px 8px' }}>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Describe a diagram, ask to refine, or upload an image…"
          disabled={disabled}
          rows={2}
          style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontFamily: 'DM Sans, sans-serif', fontSize: 12, color: '#1B2B5A', resize: 'none', lineHeight: 1.45 }}
        />
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            onClick={() => fileRef.current?.click()}
            title="Upload image"
            style={{ width: 28, height: 28, border: '1px solid #E2E8F0', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >📎</button>
          <button
            onClick={handleSend}
            disabled={disabled || !text.trim()}
            style={{ width: 30, height: 28, border: 'none', borderRadius: 4, background: disabled ? '#94A3B8' : '#1B2B5A', color: '#fff', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >➤</button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }} onChange={handleFile} />
      <div style={{ fontSize: 10, color: '#A0AEC0', textAlign: 'center', marginTop: 4 }}>
        Azure OpenAI · GPT-4.1 generation · gpt-5.4-mini chat
      </div>
    </div>
  );
}
