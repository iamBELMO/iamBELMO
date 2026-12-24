import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AdminSecurity } from '@/components/AdminSecurity';
import { AdminAccountTools } from '@/components/AdminAccountTools';
import { PublicationQueue } from '@/components/PublicationQueue';
import { AdminAppeals } from '@/components/AdminAppeals';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppButton } from '@/components/Buttons';
import { Notice, SearchField } from '@/components/Experience';
import { PlatformField, ScreenHeader } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { ContentWidth, Radius } from '@/constants/theme';
import { usePlatformRole } from '@/hooks/usePlatformRole';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { errorMessage } from '@/lib/production';
import {
  ADMIN_PAGE_SIZE, adminError, getAdminOverview, listAdminRows, performAdminAction,
  type AdminAction, type AdminAudit, type AdminCompany, type AdminDeletion, type AdminError, type AdminJob,
  type AdminOverview, type AdminPage, type AdminReport, type AdminRows, type AdminSection, type AdminUser, type PlatformRole,
} from '@/lib/platformAdmin';

const SECTIONS: { id: AdminSection; en: string; ar: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'users', en: 'People', ar: 'المستخدمون', icon: 'people-outline' },
  { id: 'companies', en: 'Companies', ar: 'الشركات', icon: 'business-outline' },
  { id: 'jobs', en: 'Opportunities', ar: 'الفرص', icon: 'briefcase-outline' },
  { id: 'reports', en: 'Reports', ar: 'البلاغات', icon: 'flag-outline' },
  { id: 'deletions', en: 'Deletion requests', ar: 'طلبات الحذف', icon: 'trash-outline' },
  { id: 'audit', en: 'Activity log', ar: 'سجل الإدارة', icon: 'receipt-outline' },
  { id: 'errors', en: 'Error reports', ar: 'تقارير الأخطاء', icon: 'pulse-outline' },
];
const STATUS: Record<string, [string, string]> = {
  candidate: ['Job seeker', 'باحث عن عمل'], company: ['Company', 'شركة'], admin: ['Legacy profile', 'ملف سابق'],
  platform_owner: ['Platform owner', 'مالك المنصة'], platform_admin: ['Administrator', 'أدمن'],
  moderator: ['Moderator', 'مشرف المحتوى'], verification_reviewer: ['Verification reviewer', 'مسؤول التوثيق'], support: ['Support', 'الدعم'],
  pending: ['Pending', 'بانتظار المراجعة'], verified: ['Verified', 'موثّقة'], rejected: ['Rejected', 'مرفوضة'], unverified: ['Unverified', 'غير موثّقة'],
  active: ['Published', 'منشورة'], paused: ['Paused', 'متوقفة'], draft: ['Draft', 'مسودة'], closed: ['Closed', 'مغلقة'], archived: ['Archived', 'مؤرشفة'],
  open: ['Open', 'مفتوح'], reviewing: ['Reviewing', 'قيد المراجعة'], resolved: ['Resolved', 'تمت المعالجة'], dismissed: ['Dismissed', 'مغلق دون إجراء'],
  requested: ['Requested', 'طلب جديد'], processing: ['Processing', 'قيد المعالجة'], cancelled: ['Cancelled', 'ملغى'], completed: ['Completed', 'مكتمل'],
  spam: ['Spam', 'رسائل مزعجة'], harassment: ['Harassment', 'إساءة'], fraud: ['Fraud', 'احتيال'], unsafe: ['Unsafe content', 'محتوى غير آمن'], other: ['Other', 'أخرى'], opportunity: ['Opportunity report', 'بلاغ عن فرصة'],
  owner_bootstrap: ['Owner account activated', 'تفعيل حساب المالك'], grant_admin: ['Admin granted', 'منح صلاحية أدمن'], revoke_admin: ['Admin revoked', 'سحب صلاحية أدمن'],
  hide_job: ['Opportunity hidden', 'إيقاف فرصة'], release_job: ['Opportunity released', 'رفع إيقاف فرصة'], review_company: ['Verification reviewed', 'مراجعة توثيق شركة'], review_report: ['Report reviewed', 'مراجعة بلاغ'], review_deletion: ['Deletion reviewed', 'مراجعة طلب حذف'],
};
const EMPTY: AdminPage<AdminRows[AdminSection]> = { items: [], total: 0 };

function AdminFrame({ children }: { children: ReactNode }) {
  const s = useS();

  const router = useRouter();
  const { language } = usePreferences();
  return <SafeAreaView style={s.screen}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>
    <View style={s.content}><ScreenHeader title={language === 'ar' ? 'إدارة BMOX' : 'BMOX administration'} eyebrow="BMOX / CONTROL ROOM"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')} />{children}</View>
  </ScrollView></SafeAreaView>;
}
function Loading() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();
 return <View style={s.loading}><ActivityIndicator color={Colors.accentText} /><AppText tone="secondary">Loading…</AppText></View>; }

export default function AdminScreen() {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { role, loading, error, refresh } = usePlatformRole();
  const { user } = useAuth();
  const { language } = usePreferences();
  const ar = language === 'ar';
  if (loading) return <AdminFrame><Loading /></AdminFrame>;
  if (error) return <AdminFrame><Notice message={adminError(error, ar) || errorMessage(error)} onRetry={refresh} /></AdminFrame>;
  if (!role || !user) return <AdminFrame><View style={s.card}><Ionicons name="lock-closed-outline" size={32} color={Colors.accentText} />
    <AppText variant="h2">{ar ? 'هذه اللوحة لحسابات الإدارة فقط.' : 'This console is for platform administrators.'}</AppText>
    <AppText tone="secondary">{ar ? 'صلاحيات الإدارة يحددها الخادم لحسابك الحالي.' : 'Administrator access is checked by the server for your current account.'}</AppText>
    <AppButton label={ar ? 'تحديث الصلاحيات' : 'Refresh access'} variant="outline" onPress={refresh} /></View></AdminFrame>;
  return <AdminConsole key={`${user.id}:${role}`} userId={user.id} role={role} refreshAccess={refresh} />;
}

function AdminConsole({ userId, role, refreshAccess }: { userId: string; role: PlatformRole; refreshAccess: () => void }) {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter();
  const canView = (section: AdminSection) => role === 'platform_owner' || role === 'platform_admin' || (role === 'moderator' && ['reports', 'jobs'].includes(section)) || (role === 'verification_reviewer' && section === 'companies') || (role === 'support' && section === 'errors');
  const { language, isRtl } = usePreferences();
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const label = (value: string) => STATUS[value]?.[ar ? 1 : 0] ?? value;
  const owner = role === 'platform_owner';
  const [section, setSection] = useState<AdminSection>(role === 'moderator' ? 'reports' : role === 'verification_reviewer' ? 'companies' : role === 'support' ? 'errors' : 'users');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [rows, setRows] = useState(EMPTY);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [action, setAction] = useState<AdminAction | null>(null);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState('');
  const submitGuard = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim().slice(0, 160)); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    let active = true;
    setRows(EMPTY); setLoading(true); setError('');
    void Promise.all([listAdminRows(section, search, page), getAdminOverview()]).then(
      ([result, stats]) => { if (active) {
        setRows(result); setOverview(stats); setLoading(false);
        if (page > 0 && page * ADMIN_PAGE_SIZE >= result.total) setPage(Math.max(0, Math.ceil(result.total / ADMIN_PAGE_SIZE) - 1));
      } },
      caught => {
        if (!active) return;
        setError(adminError(caught, ar) || errorMessage(caught)); setLoading(false);
        if (caught?.code === '42501') refreshAccess();
      },
    );
    return () => { active = false; };
  }, [section, search, page, attempt, ar, refreshAccess]);

  const chooseSection = (next: AdminSection) => { setSection(next); setQuery(''); setSearch(''); setPage(0); setNotice(''); };
  const chooseAction = (next: AdminAction) => { setAction(next); setReason(''); setActionError(''); };
  const actionTitle = (a: AdminAction) => {
    switch (a.kind) {
      case 'staff': return `${a.grant ? t('Grant administrator access', 'منح صلاحية أدمن') : t('Revoke administrator access', 'سحب صلاحية أدمن')} · ${a.user.email}`;
      case 'job': return `${a.hidden ? t('Hide opportunity', 'إيقاف الفرصة') : t('Release opportunity', 'رفع إيقاف الفرصة')} · ${a.job.title}`;
      case 'company': return `${a.approved ? t('Approve verification', 'اعتماد التوثيق') : t('Reject verification', 'رفض التوثيق')} · ${a.company.name}`;
      case 'report': return `${label(a.status)} · ${a.report.subject}`;
      case 'deletion': return `${label(a.status)} · ${a.request.email}`;
    }
  };
  const confirmAction = async () => {
    if (!action || submitGuard.current || reason.trim().length < 5 || reason.trim().length > 1000) return;
    submitGuard.current = true; setWorking(true); setActionError(''); setNotice('');
    try {
      await performAdminAction(action, reason);
      if (mounted.current) { setAction(null); setNotice(t('Decision saved in the activity log.', 'تم حفظ القرار في سجل الإدارة.')); setAttempt(value => value + 1); }
    } catch (caught) {
      if (mounted.current) {
        setActionError(adminError(caught, ar) || `${errorMessage(caught)} ${t('Refresh the list to check whether the action was saved before trying again.', 'حدّث القائمة وتأكد إن كانت العملية حُفظت قبل إعادة المحاولة.')}`);
        if (caught && typeof caught === 'object' && 'code' in caught && caught.code === '42501') refreshAccess();
      }
    } finally { submitGuard.current = false; if (mounted.current) setWorking(false); }
  };
  const stamp = (value: string) => new Date(value).toLocaleString(ar ? 'ar-JO' : 'en-GB');
  const button = (text: string, onPress: () => void, danger = false) => <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [s.actionButton, danger && s.dangerButton, pressed && { opacity: 0.7 }]}>
    <AppText variant="caption" style={{ color: danger ? Colors.danger : Colors.accentText }}>{text}</AppText></Pressable>;
  const badge = (value: string, warning = false) => <View style={[s.badge, warning && { backgroundColor: Colors.warningSoft }]}>
    <AppText variant="caption" style={{ color: warning ? Colors.warning : Colors.accentText }}>{value}</AppText></View>;

  function renderRow(row: AdminRows[AdminSection]): ReactNode {
    switch (section) {
      case 'users': {
        const u = row as AdminUser;
        return <><AppText variant="h3">{u.full_name || t('Unnamed account', 'حساب بلا اسم')}</AppText><AppText selectable>{u.email}</AppText>
          <View style={[s.row, isRtl && s.rtl]}>{badge(label(u.account_type))}{badge(u.confirmed ? t('Email confirmed', 'البريد مؤكد') : t('Email unconfirmed', 'البريد غير مؤكد'), !u.confirmed)}{u.staff_role ? badge(label(u.staff_role)) : null}</View>
          <AppText selectable variant="caption" tone="tertiary">{u.id}</AppText>
          {u.id !== userId && u.staff_role !== 'platform_owner' ? <AdminAccountTools user={u} owner={owner} onChange={() => setAttempt(v => v + 1)} /> : null}
          {owner && u.id !== userId && u.staff_role !== 'platform_owner' && (u.confirmed || u.staff_role === 'platform_admin') ?
            <View style={s.row}>{button(u.staff_role ? t('Revoke admin', 'سحب صلاحية أدمن') : t('Make administrator', 'تعيين أدمن'),
              () => chooseAction({ kind: 'staff', user: u, grant: !u.staff_role }), Boolean(u.staff_role))}</View> : null}</>;
      }
      case 'companies': {
        const c = row as AdminCompany;
        return <><AppText variant="h3">{c.name}</AppText><View style={s.row}>{badge(label(c.verification_status))}<AppText tone="secondary">{c.city ?? ''}</AppText></View>
          {c.request_status ? <><AppText variant="bodyStrong">{t('Verification request', 'طلب التوثيق')} · {label(c.request_status)}</AppText>
            <AppText selectable>{c.registration_reference}</AppText><AppText selectable tone="secondary">{c.official_website}</AppText>
            <AppText variant="caption" tone="secondary">{t('Review the registration evidence and official website before granting the badge.', 'راجع معلومات التسجيل والموقع الرسمي قبل اعتماد شارة التوثيق.')}</AppText>
            {c.review_note ? <AppText>{c.review_note}</AppText> : null}
            <View style={s.row}>{button(t('Approve', 'اعتماد'), () => chooseAction({ kind: 'company', company: c, approved: true }))}
              {button(t('Reject / revoke badge', 'رفض / سحب الشارة'), () => chooseAction({ kind: 'company', company: c, approved: false }), true)}</View></>
            : <AppText tone="secondary">{t('No verification request submitted.', 'لم تُقدّم الشركة طلب توثيق.')}</AppText>}</>;
      }
      case 'jobs': {
        const j = row as AdminJob;
        return <><AppText variant="h3">{j.title}</AppText><AppText tone="secondary">{j.company_name} · {j.city ?? ''}</AppText>
          <View style={s.row}>{badge(j.admin_hidden ? t('Hidden by administration', 'موقوفة من الإدارة') : label(j.status), j.admin_hidden)}<AppText variant="caption">{j.applications} {t('applications', 'طلبات')}</AppText></View>
          <View style={s.row}>{button(j.admin_hidden ? t('Release hold', 'رفع الإيقاف') : t('Hide opportunity', 'إيقاف الفرصة'),
            () => chooseAction({ kind: 'job', job: j, hidden: !j.admin_hidden }), !j.admin_hidden)}</View></>;
      }
      case 'reports': {
        const r = row as AdminReport;
        return <><AppText variant="h3">{r.subject}</AppText><View style={s.row}>{badge(label(r.status), r.status === 'open')}{badge(label(r.category))}</View>
          <AppText tone="secondary">{t('Reported by', 'مقدّم البلاغ')}: {r.reporter}</AppText><AppText selectable>{r.details ?? ''}</AppText>
          <AppText selectable variant="caption" tone="tertiary">{t('Subject ID', 'معرّف الحساب أو الفرصة')}: {r.subject_id}</AppText>
          {r.review_note ? <AppText tone="secondary">{r.review_note}</AppText> : null}
          <View style={s.row}>{(['reviewing', 'resolved', 'dismissed', 'open'] as const).filter(value => value !== r.status).map(status =>
            <View key={status}>{button(label(status), () => chooseAction({ kind: 'report', report: r, status }))}</View>)}</View></>;
      }
      case 'deletions': {
        const d = row as AdminDeletion;
        return <><AppText variant="h3">{d.full_name}</AppText><AppText selectable>{d.email}</AppText>{badge(label(d.status))}
          {d.review_note ? <AppText tone="secondary">{d.review_note}</AppText> : null}
          <AppText variant="caption" tone="secondary">{t('This queue tracks review. Account deletion is completed through the trusted Supabase account workflow.', 'هذه القائمة لمتابعة الطلب. حذف الحساب فعليًا يتم من إدارة الحسابات في Supabase بعد المراجعة.')}</AppText>
          {owner && d.status !== 'completed' ? <View style={s.row}>
            {d.status !== 'processing' ? button(t('Start review', 'بدء المراجعة'), () => chooseAction({ kind: 'deletion', request: d, status: 'processing' })) : null}
            {d.status !== 'cancelled' ? button(t('Cancel request', 'إلغاء الطلب'), () => chooseAction({ kind: 'deletion', request: d, status: 'cancelled' }), true) : null}</View> : null}</>;
      }
      case 'audit': {
        const a = row as AdminAudit;
        return <><AppText variant="h3">{label(a.action)}</AppText><AppText selectable tone="secondary">{a.actor_email ?? a.actor_id}</AppText>
          <AppText selectable>{a.reason}</AppText><AppText selectable variant="caption" tone="secondary">{a.target_type} · {a.target_id}</AppText>
          <AppText selectable variant="caption">{t('Before', 'قبل')}: {JSON.stringify(a.before_state)}</AppText><AppText selectable variant="caption">{t('After', 'بعد')}: {JSON.stringify(a.after_state)}</AppText></>;
      }
      case 'errors': {
        const e = row as AdminError;
        return <><AppText variant="h3">{e.route ?? t('Unknown page', 'صفحة غير محددة')}</AppText><AppText selectable>{e.message}</AppText></>;
      }
    }
  }

  const stats: { key: keyof AdminOverview; title: string; tab: AdminSection }[] = [
    { key: 'users', title: t('People', 'المستخدمون'), tab: 'users' }, { key: 'companies', title: t('Companies', 'الشركات'), tab: 'companies' },
    { key: 'active_jobs', title: t('Published opportunities', 'الفرص المنشورة'), tab: 'jobs' }, { key: 'open_reports', title: t('Reports to review', 'بلاغات للمراجعة'), tab: 'reports' },
    { key: 'pending_verification', title: t('Verification requests', 'طلبات توثيق'), tab: 'companies' }, { key: 'pending_deletions', title: t('Deletion requests', 'طلبات حذف'), tab: 'deletions' },
    { key: 'errors_last_day', title: t('Errors · last 24h', 'أخطاء · آخر 24 ساعة'), tab: 'errors' },
  ];
  return <AdminFrame>
    <AdminSecurity />
    {['platform_owner', 'platform_admin', 'moderator'].includes(role ?? '') && <AppButton label={t('Project marketplace administration', 'إدارة سوق المشاريع')} icon="storefront-outline" onPress={() => router.push('/market/admin')} />}
    {['platform_owner','platform_admin','support'].includes(role) ? <AdminAppeals /> : null}
    {canView('jobs') ? <PublicationQueue /> : null}
    {role === 'platform_owner' || role === 'platform_admin' ? <AppButton label={t('Operations, analytics & publishing', 'العمليات والإحصائيات والنشر')} onPress={() => router.push('/control-center')} /> : null}
    <View style={s.hero}><View style={[s.row, isRtl && s.rtl]}><Ionicons name="shield-checkmark-outline" size={28} color="#DDEAAD" /><AppText variant="eyebrow" style={s.heroAccent}>{label(role)}</AppText></View>
      <AppText variant="h1" tone="inverse">{t('A clear view. A deliberate decision.', 'رؤية واضحة. وقرارات بيدك.')}</AppText>
      <AppText style={s.heroMuted}>{t('Manage BMOX with a recorded reason for every decision.', 'أدِر BMOX، مع سبب موثّق لكل قرار تتخذه.')}</AppText>
      <AppButton label={t('Refresh access', 'تحديث الصلاحيات')} variant="outlineInverse" icon="refresh" onPress={refreshAccess} /></View>
    <View style={[s.stats, isRtl && s.rtl]}>{stats.filter(stat => canView(stat.tab)).map(stat => <Pressable key={stat.key} accessibilityRole="button" onPress={() => chooseSection(stat.tab)} style={s.stat}>
      <AppText variant="h2">{overview ? String(overview[stat.key]) : '—'}</AppText><AppText variant="caption" tone="secondary">{stat.title}</AppText></Pressable>)}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.tabs, isRtl && s.rtl]}>{SECTIONS.filter(tab => canView(tab.id)).map(tab =>
      <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: section === tab.id }} onPress={() => chooseSection(tab.id)}
        style={[s.tab, section === tab.id && s.activeTab, isRtl && s.rtl]}><Ionicons name={tab.icon} size={18} color={section === tab.id ? Colors.white : Colors.accentText} />
        <AppText variant="caption" style={{ color: section === tab.id ? Colors.white : Colors.text }}>{ar ? tab.ar : tab.en}</AppText></Pressable>)}</ScrollView>
    <SearchField value={query} onChange={value => setQuery(value.slice(0, 160))} placeholder={t('Search this section…', 'ابحث في هذا القسم…')} />
    {notice ? <Notice message={notice} kind="success" /> : null}
    {error ? <Notice message={error} onRetry={() => setAttempt(value => value + 1)} /> : null}
    {loading ? <Loading /> : !error && !rows.items.length ? <View style={s.card}><AppText tone="secondary">{t('No records match this search.', 'لا توجد سجلات تطابق هذا البحث.')}</AppText></View>
      : rows.items.map(row => <View key={`${section}:${'kind' in row ? row.kind : ''}:${row.id}`} style={s.card}>{renderRow(row)}<AppText variant="caption" tone="tertiary">{stamp(row.created_at)}</AppText></View>)}
    {!loading && !error ? <View style={[s.pagination, isRtl && s.rtl]}>
      <AppButton label={t('Previous', 'السابق')} variant="outline" disabled={!page} onPress={() => setPage(value => value - 1)} />
      <AppText variant="caption">{rows.total ? page * ADMIN_PAGE_SIZE + 1 : 0}–{Math.min((page + 1) * ADMIN_PAGE_SIZE, rows.total)} / {rows.total}</AppText>
      <AppButton label={t('Next', 'التالي')} variant="outline" disabled={(page + 1) * ADMIN_PAGE_SIZE >= rows.total} onPress={() => setPage(value => value + 1)} /></View> : null}
    <Modal visible={Boolean(action)} transparent animationType="fade" onRequestClose={() => { if (!working) setAction(null); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.scrim}>
        <View style={s.dialog}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.dialogContent}>
          <AppText variant="eyebrow" tone="accent">{t('Review decision', 'مراجعة القرار')}</AppText>
          <AppText variant="h2">{action ? actionTitle(action) : ''}</AppText>
          {action?.kind === 'staff' && action.grant ? <Notice kind="info" message={t('This account will be able to review companies, moderate opportunities and reports, and view administration records.', 'هذا الحساب سيقدر يراجع الشركات ويوقف الفرص ويعالج البلاغات ويطّلع على سجلات الإدارة.')} /> : null}
          <PlatformField label={t('Reason / review evidence', 'سبب القرار / نتيجة المراجعة')} placeholder={t('Describe why you are taking this action…', 'اكتب سبب القرار…')}
            value={reason} onChangeText={value => { if (!working) setReason(value.slice(0, 1000)); }} multiline helper={t('5–1000 characters. Saved with your account and the time of the decision.', 'من 5 إلى 1000 حرف. يُحفظ مع حسابك ووقت القرار.')} />
          {actionError ? <Notice message={actionError} /> : null}
          <AppButton label={working ? t('Saving…', 'جارٍ الحفظ…') : t('Confirm decision', 'تأكيد القرار')} disabled={working || reason.trim().length < 5}
            onPress={() => void confirmAction()} icon="checkmark" />
          <AppButton label={actionError ? t('Close and refresh list', 'إغلاق وتحديث القائمة') : t('Cancel', 'إلغاء')} variant="outline" disabled={working}
            onPress={() => { setAction(null); if (actionError) setAttempt(value => value + 1); }} />
        </ScrollView></View>
      </KeyboardAvoidingView>
    </Modal>
  </AdminFrame>;
}

const useS = createThemedStyles(Colors => ({
  screen: { flex: 1, backgroundColor: Colors.canvas }, scroll: { padding: 20, paddingBottom: 70 }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center', gap: 18 },
  hero: { gap: 16, padding: 28, backgroundColor: Colors.ink, borderRadius: Radius.xl }, heroAccent: { color: '#DDEAAD' }, heroMuted: { color: '#B9CDCD' },
  card: { padding: 22, gap: 12, backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.line },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }, rtl: { flexDirection: 'row-reverse' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, stat: { flex: 1, minWidth: 135, padding: 18, gap: 8, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.md },
  tabs: { flexDirection: 'row', gap: 8, paddingVertical: 5 }, tab: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: Radius.pill, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line }, activeTab: { backgroundColor: Colors.violet, borderColor: Colors.violet },
  badge: { alignSelf: 'flex-start', borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.violetSoft },
  actionButton: { minHeight: 44, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1, borderColor: Colors.lineStrong, borderRadius: Radius.sm }, dangerButton: { borderColor: Colors.danger, backgroundColor: Colors.dangerSoft },
  loading: { padding: 30, alignItems: 'center', gap: 12 }, pagination: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  scrim: { flex: 1, padding: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.scrim }, dialog: { width: '100%', maxWidth: 580, maxHeight: '90%', borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.surface }, dialogContent: { padding: 24, gap: 18 },
}));
