import type { ChatMessage } from '@/lib/messaging';

export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const message of incoming) {
    const previous = byId.get(message.id);
    byId.set(message.id, { ...previous, ...message,
      message_attachments: message.message_attachments ?? previous?.message_attachments,
    });
  }
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

/** An idempotency identifier, never a credential or security token. */
export function newMessageId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const n = Math.floor(Math.random() * 16);
    return (char === 'x' ? n : (n & 3) | 8).toString(16);
  });
}
