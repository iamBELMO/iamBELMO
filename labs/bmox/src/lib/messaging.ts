import { supabase } from '@/lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type MessageAttachment = {
  id: string;
  message_id: string;
  conversation_id: string;
  uploader_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type ConversationSummary = {
  id: string;
  type: 'job' | 'direct' | 'support';
  title: string;
  subtitle: string;
  otherUserId: string | null;
  otherUserName: string;
  otherUserInitials: string;
  lastMessage: string;
  lastMessageAt: string | null;
  unreadCount: number | null;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  translations: Record<string, string>;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  message_attachments?: MessageAttachment[];
};

type ConversationRow = {
  id: string;
  type: 'job' | 'direct' | 'support';
  job_id: string | null;
  last_message_at: string | null;
  created_at: string;
  conversation_members: { user_id: string }[];
  jobs: { title: string; companies: { name: string } | null } | null;
};

const allowedAttachmentTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

export async function listConversations(userId: string) {
  const { data, error } = await supabase
    .from('conversations')
    .select('id, type, job_id, last_message_at, created_at, conversation_members(user_id), jobs(title, companies(name))')
    .order('last_message_at', { ascending: false, nullsFirst: false });
  if (error) throw error;

  const rows = (data ?? []) as unknown as ConversationRow[];
  if (!rows.length) return [];
  const otherUserIds = rows
    .flatMap((row) => row.conversation_members.map((member) => member.user_id))
    .filter((id) => id !== userId);

  const [{ data: profiles, error: profilesError }, { data: recentMessages, error: messagesError }, { data: unreadRows, error: unreadError }] = await Promise.all([
    otherUserIds.length
      ? supabase.from('profiles').select('id, full_name, headline').in('id', otherUserIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from('messages')
      .select('conversation_id, body, created_at, deleted_at')
      .in('conversation_id', rows.map((row) => row.id))
      .order('created_at', { ascending: false }),
    supabase.rpc('get_unread_conversation_counts'),
  ]);
  if (profilesError) throw profilesError;
  if (messagesError) throw messagesError;

  const profileMap = new Map(
    ((profiles ?? []) as { id: string; full_name: string; headline: string | null }[]).map((profile) => [profile.id, profile]),
  );
  const messageMap = new Map<string, { body: string; created_at: string }>();
  ((recentMessages ?? []) as { conversation_id: string; body: string; created_at: string; deleted_at: string | null }[]).forEach((message) => {
    if (!messageMap.has(message.conversation_id)) messageMap.set(message.conversation_id, { ...message, body: message.deleted_at ? 'Message removed' : message.body });
  });
  const unreadMap = new Map(
    ((unreadRows ?? []) as { conversation_id: string; unread_count: number | string }[]).map((row) => [row.conversation_id, Number(row.unread_count) || 0]),
  );

  return rows.map<ConversationSummary>((row) => {
    const otherId = row.conversation_members.find((member) => member.user_id !== userId)?.user_id ?? null;
    const profile = otherId ? profileMap.get(otherId) : undefined;
    const name = profile?.full_name || row.jobs?.companies?.name || 'BMOX member';
    const latest = messageMap.get(row.id);
    return {
      id: row.id,
      type: row.type,
      title: row.jobs?.title || name,
      subtitle: row.jobs?.companies?.name || profile?.headline || 'Secure BMOX conversation',
      otherUserId: otherId,
      otherUserName: name,
      otherUserInitials: name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(''),
      lastMessage: latest?.body || 'Start the conversation',
      lastMessageAt: latest?.created_at || row.last_message_at || row.created_at,
      unreadCount: unreadError ? null : unreadMap.get(row.id) ?? 0,
    };
  });
}

export async function listMessages(conversationId: string) {
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, translations, created_at, edited_at, deleted_at, message_attachments(id, message_id, conversation_id, uploader_id, storage_path, file_name, mime_type, size_bytes, created_at)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(300);
  if (error) throw error;
  return ((data ?? []) as unknown as ChatMessage[]).reverse();
}

export async function sendMessage(conversationId: string, senderId: string, body: string, messageId?: string) {
  const trimmed = body.trim();
  if (!trimmed) return null;
  if (trimmed.length > 4000) throw new Error('Messages must be 4,000 characters or fewer.');
  const { data, error } = await supabase
    .from('messages')
    .insert({ ...(messageId ? { id: messageId } : {}), conversation_id: conversationId, sender_id: senderId, body: trimmed })
    .select('id, conversation_id, sender_id, body, translations, created_at, edited_at, deleted_at')
    .single();
  if (error?.code === '23505' && messageId) {
    // The previous request may have committed before its response was lost.
    // Verify ownership and content; never update an unrelated existing message.
    const existing = await supabase.from('messages')
      .select('id, conversation_id, sender_id, body, translations, created_at, edited_at, deleted_at')
      .eq('id', messageId).eq('conversation_id', conversationId).eq('sender_id', senderId).single();
    if (existing.error) throw existing.error;
    if (existing.data.body !== trimmed || existing.data.deleted_at) throw error;
    return existing.data as ChatMessage;
  }
  if (error) throw error;
  return { ...(data as ChatMessage), message_attachments: [] };
}

export async function markConversationRead(conversationId: string) {
  const { error } = await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId });
  if (error) throw error;
}

export async function getConversationPeer(conversationId: string, userId: string) {
  const { data, error } = await supabase
    .from('conversation_members')
    .select('user_id')
    .eq('conversation_id', conversationId)
    .neq('user_id', userId)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.user_id as string | undefined;
}

export async function uploadMessageAttachment(input: {
  conversationId: string;
  userId: string;
  messageId: string;
  attachmentId?: string;
  asset: { uri: string; name: string; mimeType?: string | null; size?: number | null };
}) {
  const { size, mimeType } = validateMessageAttachment(input.asset);

  const safeName = input.asset.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-120) || 'attachment';
  const unique = input.attachmentId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const path = `${input.conversationId}/${input.userId}/${unique}-${safeName}`;
  const arrayBuffer = await fetch(input.asset.uri).then((response) => response.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from('message-attachments')
    .upload(path, arrayBuffer, { contentType: mimeType, upsert: false });
  if (uploadError && !(input.attachmentId && String(uploadError.statusCode) === '409')) throw uploadError;

  const { data, error } = await supabase
    .from('message_attachments')
    .insert({
      ...(input.attachmentId ? { id: input.attachmentId } : {}),
      message_id: input.messageId,
      conversation_id: input.conversationId,
      uploader_id: input.userId,
      storage_path: path,
      file_name: input.asset.name.slice(0, 255),
      mime_type: mimeType,
      size_bytes: size,
    })
    .select('id, message_id, conversation_id, uploader_id, storage_path, file_name, mime_type, size_bytes, created_at')
    .single();

  if (error) {
    if (input.attachmentId) {
      const existing = await supabase.from('message_attachments').select('*')
        .eq('id', input.attachmentId).eq('message_id', input.messageId).eq('uploader_id', input.userId).maybeSingle();
      if (existing.data) return existing.data as MessageAttachment;
    }
    // A lost response does not prove the insert failed. Do not delete an object
    // that may already be referenced by a successfully committed attachment.
    if (error.code && error.code !== '23505' && !error.message.toLowerCase().includes('fetch')) {
      await supabase.storage.from('message-attachments').remove([path]);
    }
    throw error;
  }
  return data as MessageAttachment;
}

export function validateMessageAttachment(asset: { size?: number | null; mimeType?: string | null }) {
  const size = Number(asset.size ?? 0);
  if (!Number.isFinite(size) || size <= 0 || size > 15 * 1024 * 1024) throw new Error('Choose a file between 1 byte and 15 MB.');
  const mimeType = asset.mimeType || 'application/octet-stream';
  if (!mimeType.startsWith('image/') && !allowedAttachmentTypes.includes(mimeType)) {
    throw new Error('This file type is not allowed. Use an image, PDF, Word document, or text file.');
  }
  return { size, mimeType };
}

export async function getMessageAttachmentUrl(storagePath: string) {
  const { data, error } = await supabase.storage.from('message-attachments').createSignedUrl(storagePath, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function isUserBlockedByMe(blockerId: string, blockedUserId: string) {
  const { data, error } = await supabase
    .from('user_blocks')
    .select('blocked_user_id')
    .eq('blocker_id', blockerId)
    .eq('blocked_user_id', blockedUserId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function blockUser(blockerId: string, blockedUserId: string) {
  const { error } = await supabase.from('user_blocks').upsert({ blocker_id: blockerId, blocked_user_id: blockedUserId }, { onConflict: 'blocker_id,blocked_user_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function unblockUser(blockerId: string, blockedUserId: string) {
  const { error } = await supabase.from('user_blocks').delete().eq('blocker_id', blockerId).eq('blocked_user_id', blockedUserId);
  if (error) throw error;
}

export async function reportUser(input: {
  reporterId: string;
  reportedUserId: string;
  conversationId?: string;
  category: 'spam' | 'harassment' | 'fraud' | 'unsafe' | 'other';
  details?: string;
}) {
  const { error } = await supabase.from('user_reports').insert({
    reporter_id: input.reporterId,
    reported_user_id: input.reportedUserId,
    conversation_id: input.conversationId ?? null,
    category: input.category,
    details: input.details?.trim() || null,
  });
  if (error) throw error;
}

export function subscribeToMessages(conversationId: string, onMessage: (message: ChatMessage) => void, onStatus?: (status: string) => void, onAttachment?: () => void): RealtimeChannel {
  return supabase
    .channel(`bmox-conversation-${conversationId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` }, (payload) => {
      if (payload.eventType !== 'DELETE') onMessage(payload.new as ChatMessage);
      else onAttachment?.();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_attachments', filter: `conversation_id=eq.${conversationId}` }, () => onAttachment?.())
    .subscribe((status) => onStatus?.(status));
}

export async function startJobConversation(jobId: string, candidateId?: string) {
  const { data, error } = await supabase.rpc('start_job_conversation', { p_job_id: jobId, p_candidate_id: candidateId ?? null });
  if (error) throw error;
  return data as string;
}

export async function startDirectConversation(otherUserId: string) {
  const { data, error } = await supabase.rpc('start_direct_conversation', { p_other_user_id: otherUserId });
  if (error) throw error;
  return data as string;
}

export async function listNotifications() {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, data, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as {
    id: string;
    type: 'job_match' | 'application_update' | 'message' | 'profile_view' | 'system';
    title: string;
    body: string;
    data: Record<string, string>;
    read_at: string | null;
    created_at: string;
  }[];
}

export async function markNotificationRead(id: string) {
  const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}
