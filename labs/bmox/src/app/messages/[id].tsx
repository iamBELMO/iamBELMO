import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { OpportunityContext } from '@/components/OpportunityContext';
import { Alert } from '@/lib/alert';
import { AppButton } from '@/components/Buttons';
import { Notice } from '@/components/Experience';
import { ScreenHeader } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius } from '@/constants/theme';
import { isForeground, watchForeground } from '@/lib/foreground';
import { mergeMessages, newMessageId } from '@/lib/messageState';
import { blockUser, type ChatMessage, getConversationPeer, getMessageAttachmentUrl, isUserBlockedByMe, listMessages, markConversationRead, reportUser, sendMessage, subscribeToMessages, unblockUser, uploadMessageAttachment, validateMessageAttachment } from '@/lib/messaging';
import { errorMessage } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type PendingFile = { asset: DocumentPicker.DocumentPickerAsset; messageId: string; attachmentId: string; body: string; delivered: boolean };
export default function ConversationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  return <ConversationScreen key={`${user?.id}:${id}`} />;
}

function ConversationScreen() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { user } = useAuth();
  const userId = user?.id;
  const { isRtl, translate, language } = usePreferences();
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [readWarning, setReadWarning] = useState(false);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [live, setLive] = useState(false);
  const [pendingFile, setPendingFile] = useState<PendingFile | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const sendingRef = useRef(false);
  const nearBottom = useRef(true);
  const pendingText = useRef<{ id: string; text: string } | null>(null);
  const reload = useRef<() => void>(() => undefined);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const markRead = useCallback(() => {
    if (id && isForeground()) void markConversationRead(id).then(() => { if (mounted.current) setReadWarning(false); }).catch(() => { if (mounted.current) setReadWarning(true); });
  }, [id]);

  useEffect(() => { setItems([]); setBody(''); setPeerId(null); setBlocked(false); setPendingFile(null); pendingText.current = null; nearBottom.current = true; }, [id, userId]);
  useFocusEffect(useCallback(() => {
    if (!id || !userId) return;
    let active = true;
    let running = false;
    let rerun = false;
    setLoading(true);
    const load = async () => {
      if (running) { rerun = true; return; }
      running = true;
      try {
        const messages = await listMessages(id);
        if (active) { setItems((current) => mergeMessages(current, messages)); setError(null); markRead(); }
      } catch (caught) { if (active) setError(errorMessage(caught)); }
      finally {
        running = false;
        if (active) { setLoading(false); if (rerun) { rerun = false; void load(); } }
      }
    };
    const loadPeer = async () => {
      try {
        const peer = await getConversationPeer(id, userId);
        const isBlocked = peer ? await isUserBlockedByMe(userId, peer) : false;
        if (active) { setPeerId(peer ?? null); setBlocked(isBlocked); }
      } catch { /* Message authorization is enforced by the server on every send. */ }
    };
    reload.current = () => { void load(); void loadPeer(); };
    void load(); void loadPeer();
    const channel = subscribeToMessages(id, (message) => {
      if (!active) return;
      setItems((current) => mergeMessages(current, [message]));
      if (message.sender_id !== userId) markRead();
    }, (status) => {
      if (!active) return;
      setLive(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') void load();
    }, () => { if (active) void load(); });
    const stop = watchForeground(() => { void load(); void loadPeer(); }, 20000);
    return () => { active = false; stop(); reload.current = () => undefined; void supabase.removeChannel(channel); };
  }, [id, markRead, userId]));

  const append = (message: ChatMessage) => { if (mounted.current) setItems((current) => mergeMessages(current, [message])); };
  const submit = async () => {
    const text = body.trim();
    if (!id || !userId || !text || sendingRef.current || blocked || pendingFile) return;
    sendingRef.current = true; setIsSending(true); setActionError(null);
    if (pendingText.current?.text !== text) pendingText.current = { id: newMessageId(), text };
    try {
      const message = await sendMessage(id, userId, text, pendingText.current.id);
      if (!mounted.current) return;
      if (message) append(message);
      setBody(''); pendingText.current = null; nearBottom.current = true;
    } catch (caught) { if (mounted.current) setActionError(errorMessage(caught)); }
    finally { sendingRef.current = false; if (mounted.current) setIsSending(false); }
  };

  const uploadPending = async (pending: PendingFile) => {
    if (!userId || !id) return;
    const message = await sendMessage(id, userId, pending.body, pending.messageId);
    if (!message) return;
    append(message);
    if (mounted.current) { setPendingFile({ ...pending, delivered: true }); setBody(''); }
    const attachment = await uploadMessageAttachment({ conversationId: id, userId, messageId: pending.messageId, attachmentId: pending.attachmentId, asset: pending.asset });
    append({ ...message, message_attachments: [attachment] });
    if (mounted.current) setPendingFile(null);
    nearBottom.current = true;
  };
  const attachFile = async (retry?: PendingFile) => {
    if (!id || !userId || sendingRef.current || blocked) return;
    sendingRef.current = true; setIsSending(true); setActionError(null);
    try {
      let pending = retry;
      if (!pending) {
        const result = await DocumentPicker.getDocumentAsync({ multiple: false, copyToCacheDirectory: true, type: ['image/*', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'] });
        if (!mounted.current || result.canceled || !result.assets?.[0]) return;
        const asset = result.assets[0];
        validateMessageAttachment(asset);
        pending = { asset, messageId: newMessageId(), attachmentId: newMessageId(), body: body.trim() || `📎 ${asset.name}`, delivered: false };
        if (mounted.current) setPendingFile(pending);
      }
      await uploadPending(pending);
    } catch (caught) { if (mounted.current) setActionError(errorMessage(caught)); }
    finally { sendingRef.current = false; if (mounted.current) setIsSending(false); }
  };
  const openAttachment = async (path: string) => {
    try { await Linking.openURL(await getMessageAttachmentUrl(path)); }
    catch (caught) { if (mounted.current) setActionError(errorMessage(caught)); }
  };
  const safety = () => {
    if (!peerId || !userId) return;
    Alert.alert('Conversation controls', 'Choose an action for this conversation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: blocked ? 'Unblock' : 'Block', style: blocked ? 'default' : 'destructive', onPress: () => {
        Alert.alert(blocked ? 'Unblock member?' : 'Block member?', blocked ? 'This will allow new messages again.' : 'Neither side will be able to send new messages.', [
          { text: 'Cancel', style: 'cancel' }, { text: 'Confirm', onPress: () => {
            void (blocked ? unblockUser(userId, peerId) : blockUser(userId, peerId)).then(() => setBlocked(!blocked)).catch((caught) => setActionError(errorMessage(caught)));
          } },
        ]);
      } },
      { text: 'Report', onPress: () => {
        const report = (category: 'spam' | 'harassment' | 'fraud' | 'unsafe' | 'other') => {
          void reportUser({ reporterId: userId, reportedUserId: peerId, conversationId: id, category }).then(() => Alert.alert('Report received', 'Your report was submitted for review.')).catch((caught) => setActionError(errorMessage(caught)));
        };
        Alert.alert('Report conversation', 'Choose the closest reason.', [
          { text: 'Spam', onPress: () => report('spam') },
          { text: 'Harassment', onPress: () => report('harassment') },
          { text: 'More reasons', onPress: () => Alert.alert('Report conversation', 'Choose the closest reason.', [
            { text: 'Fraud', onPress: () => report('fraud') },
            { text: 'Unsafe content', onPress: () => report('unsafe') },
            { text: 'Other', onPress: () => report('other') },
          ], { cancelable: true }) },
        ], { cancelable: true });
      } },
    ]);
  };
  return <SafeAreaView style={s.safe} edges={['top', 'bottom']}><KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={s.content}>
      <ScreenHeader eyebrow="YOUR CONVERSATIONS" title={title || 'Message'} onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/messages')} action={<Pressable accessibilityRole="button" accessibilityLabel={translate('Conversation controls')} onPress={safety} disabled={!peerId} style={s.more}><Ionicons name="ellipsis-horizontal" size={22} color={Colors.text} /></Pressable>} />
      <OpportunityContext conversationId={id} />
      <View style={s.connection}><View style={[s.dot, !live && { backgroundColor: Colors.warning }]} /><AppText variant="caption" tone="secondary">{live ? 'Live updates connected' : 'Checking for new messages every 20 seconds'}</AppText><Pressable accessibilityLabel={translate('Refresh messages')} onPress={() => reload.current()} style={s.refresh}><Ionicons name="refresh-outline" size={18} color={Colors.accentText} /></Pressable></View>
      {blocked ? <Notice message="You blocked this member. Unblock them to send messages." kind="info" /> : null}
      <ScrollView ref={scrollRef} style={s.messages} contentContainerStyle={s.messageContent} keyboardShouldPersistTaps="handled" scrollEventThrottle={80}
        onScroll={({ nativeEvent: event }) => { nearBottom.current = event.contentSize.height - event.layoutMeasurement.height - event.contentOffset.y < 100; }}
        onContentSizeChange={() => { if (nearBottom.current) scrollRef.current?.scrollToEnd({ animated: false }); }}>
        {loading && !items.length ? <View style={s.empty}><ActivityIndicator color={Colors.accentText} /><AppText tone="secondary">Loading conversation…</AppText></View> : null}
        {items.map((item, index) => {
          const mine = item.sender_id === userId;
          const newDay = index === 0 || new Date(items[index - 1].created_at).toDateString() !== new Date(item.created_at).toDateString();
          return <View key={item.id}>
            {newDay ? <View style={s.day}><View style={s.dayLine} /><AppText variant="caption" tone="tertiary">{new Date(item.created_at).toLocaleDateString(language === 'ar' ? 'ar-JO' : 'en-GB', { day: 'numeric', month: 'short' })}</AppText><View style={s.dayLine} /></View> : null}
            <View style={[s.bubbleWrap, mine && s.mineWrap]}><View style={[s.bubble, mine && s.mine]}>
              <AppText selectable tone={mine ? 'inverse' : 'default'}>{item.deleted_at ? 'Message removed' : item.body}</AppText>
              {!item.deleted_at && item.message_attachments?.map((attachment) => <Pressable accessibilityRole="button" key={attachment.id} onPress={() => void openAttachment(attachment.storage_path)} style={s.file}><Ionicons name="document-attach-outline" size={23} color={mine ? '#DDEAAD' : Colors.accentText} /><View style={{ flex: 1 }}><AppText variant="caption" numberOfLines={2} tone={mine ? 'inverse' : 'default'}>{attachment.file_name}</AppText><AppText variant="caption" style={{ color: mine ? '#CBDDDE' : Colors.textTertiary }}>{Math.max(1, Math.round(attachment.size_bytes / 1024))} KB</AppText></View><Ionicons name="download-outline" size={18} color={mine ? Colors.white : Colors.text} /></Pressable>)}
            </View><View style={s.messageMeta}><AppText variant="caption" tone="tertiary">{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</AppText>{mine ? <Ionicons accessibilityLabel={translate('Sent')} name="checkmark" size={13} color={Colors.accentText} /> : null}</View></View>
          </View>;
        })}
        {!loading && !items.length && !error ? <View style={s.empty}><View style={s.emptyIcon}><Ionicons name="chatbubbles-outline" size={35} color={Colors.accentText} /></View><AppText variant="h2">Every next step starts here.</AppText><AppText tone="secondary" style={{ textAlign: 'center', maxWidth: 320 }}>Introduce yourself, ask about the role, or agree on a time to talk.</AppText></View> : null}
      </ScrollView>
      {error ? <Notice message={error} onRetry={() => reload.current()} busy={loading} /> : null}
      {actionError ? <Notice message={actionError} /> : null}
      {readWarning ? <AppText variant="caption" tone="tertiary">Messages are available. Read receipts will sync later.</AppText> : null}
      {pendingFile ? <View style={s.pending}><View style={{ flex: 1 }}><AppText variant="caption">{pendingFile.delivered ? 'Message sent. Attachment still pending.' : 'Attachment waiting to send.'}</AppText><AppText variant="caption" tone="secondary" numberOfLines={1}>{pendingFile.asset.name}</AppText></View><Pressable disabled={isSending} onPress={() => void attachFile(pendingFile)} style={s.refresh}><Ionicons name="refresh" size={20} color={Colors.accentText} /></Pressable><Pressable disabled={isSending} accessibilityLabel={translate('Cancel attachment retry')} onPress={() => setPendingFile(null)} style={s.refresh}><Ionicons name="close" size={20} color={Colors.textSecondary} /></Pressable></View> : null}
      <View style={[s.composer, isRtl && s.rtl]}>
        <Pressable accessibilityRole="button" accessibilityLabel={translate('Attach a file')} disabled={blocked || isSending || Boolean(pendingFile)} onPress={() => void attachFile()} style={s.attach}><Ionicons name="add" size={26} color={Colors.accentText} /></Pressable>
        <TextInput accessibilityLabel={translate('Write a message')} value={body} onChangeText={setBody} editable={!blocked && !isSending && !pendingFile} placeholder={translate(blocked ? 'Unblock to send messages' : 'Write a message…')} placeholderTextColor={Colors.textTertiary} style={[s.input, isRtl && { textAlign: 'right' }]} multiline maxLength={4000} />
        <AppButton label={isSending ? 'Sending…' : 'Send'} icon="send-outline" onPress={() => void submit()} disabled={blocked || isSending || !body.trim() || Boolean(pendingFile)} style={s.send} />
      </View><View style={s.composerNote}><AppText variant="caption" tone="tertiary">Only conversation members can read your messages.</AppText><AppText variant="caption" tone="tertiary">{body.length}/4000</AppText></View>
    </View>
  </KeyboardAvoidingView></SafeAreaView>;
}
const useS = createThemedStyles(Colors => ({
  safe: { flex: 1, backgroundColor: Colors.canvas }, fill: { flex: 1 }, content: { flex: 1, width: '100%', maxWidth: ContentWidth, alignSelf: 'center', paddingHorizontal: 18 }, more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderRadius: 14 }, connection: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderRadius: 14 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success }, refresh: { width: 44, height: 44, marginStart: 'auto', alignItems: 'center', justifyContent: 'center' }, messages: { flex: 1 }, messageContent: { flexGrow: 1, paddingVertical: 18, gap: 13 }, day: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 }, dayLine: { flex: 1, height: 1, backgroundColor: Colors.line }, bubbleWrap: { alignSelf: 'flex-start', maxWidth: '84%', gap: 5 }, mineWrap: { alignSelf: 'flex-end', alignItems: 'flex-end' }, bubble: { paddingHorizontal: 17, paddingVertical: 12, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderRadius: 19, borderBottomStartRadius: 5, gap: 10 }, mine: { backgroundColor: Colors.ink, borderColor: Colors.ink, borderBottomStartRadius: 19, borderBottomEndRadius: 5 }, messageMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 }, file: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: 'rgba(128,160,160,0.16)', maxWidth: 310 }, empty: { flex: 1, minHeight: 260, gap: 13, padding: 28, alignItems: 'center', justifyContent: 'center' }, emptyIcon: { width: 80, height: 80, borderRadius: 25, backgroundColor: Colors.violetSoft, alignItems: 'center', justifyContent: 'center' }, composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 8, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.lineStrong, borderRadius: Radius.lg }, attach: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' }, input: { flex: 1, minWidth: 0, minHeight: 48, maxHeight: 120, fontSize: 15, color: Colors.text, paddingVertical: 14 }, send: { minHeight: 48, paddingHorizontal: 13 }, composerNote: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10 }, pending: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.warningSoft, borderRadius: 12, marginBottom: 8 }, rtl: { flexDirection: 'row-reverse' },
}));
