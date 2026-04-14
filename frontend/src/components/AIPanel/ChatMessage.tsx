import type { ChatMessage as Msg, ConfirmResult } from '../../types';
import { ConfirmCard } from './ConfirmCard';

interface Props {
  message: Msg;
  onConfirm?: (r: ConfirmResult) => void;
  onCancelConfirm?: () => void;
}

export function ChatMessageItem({ message, onConfirm, onCancelConfirm }: Props) {
  const isUser = message.role === 'user';
  const isConfirm = message.role === 'confirm';

  if (isConfirm && message.confirmResult) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#A0AEC0', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em' }}>ArchitectAI</span>
        {message.content && <div style={{ fontSize: 12, color: '#4A5568', padding: '6px 10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6, marginBottom: 4 }}>{message.content}</div>}
        <ConfirmCard result={message.confirmResult} onConfirm={onConfirm!} onCancel={onCancelConfirm!} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: isUser ? 'flex-end' : 'flex-start' }}>
      <span style={{ fontSize: 10, color: '#A0AEC0', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{isUser ? 'You' : 'ArchitectAI'}</span>
      <div style={{
        padding: '8px 10px', borderRadius: isUser ? '6px 6px 2px 6px' : '6px 6px 6px 2px',
        background: isUser ? '#1B2B5A' : '#F8FAFC',
        color: isUser ? '#E2E8F0' : '#4A5568',
        border: isUser ? 'none' : '1px solid #E2E8F0',
        fontSize: 12, lineHeight: 1.5, maxWidth: '90%',
      }}>
        {message.content}
      </div>
    </div>
  );
}
