import { supabase } from '@/lib/supabase';

export type PlatformRole = 'platform_owner' | 'platform_admin' | 'moderator' | 'verification_reviewer' | 'support';
export type AdminSection = 'users' | 'companies' | 'jobs' | 'reports' | 'deletions' | 'audit' | 'errors';
export type JobStatus = 'draft' | 'active' | 'paused' | 'closed' | 'archived';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type AdminUser = { id: string; email: string; full_name: string; account_type: string; city: string | null; created_at: string; confirmed: boolean; staff_role: PlatformRole | null };
export type AdminCompany = { id: string; name: string; city: string | null; website_url: string | null; verification_status: string; created_at: string; request_status: string | null; registration_reference: string | null; official_website: string | null; review_note: string | null; submitted_at: string | null };
export type AdminJob = { id: string; title: string; city: string | null; status: JobStatus; admin_hidden: boolean; company_name: string; applications: number; created_at: string };
export type AdminReport = { id: string; kind: 'user' | 'opportunity'; status: ReportStatus; category: string; details: string | null; review_note: string | null; created_at: string; subject: string; reporter: string; subject_id: string };
export type AdminDeletion = { id: string; full_name: string; email: string; status: string; created_at: string; review_note: string | null };
export type AdminAudit = { id: string; actor_id: string; actor_email: string | null; action: string; target_type: string; target_id: string; reason: string; before_state: Record<string, unknown>; after_state: Record<string, unknown>; created_at: string };
export type AdminError = { id: string; route: string | null; message: string; created_at: string };
export type AdminRows = { users: AdminUser; companies: AdminCompany; jobs: AdminJob; reports: AdminReport; deletions: AdminDeletion; audit: AdminAudit; errors: AdminError };
export type AdminPage<T> = { items: T[]; total: number };
export type AdminOverview = { users: number; companies: number; active_jobs: number; open_reports: number; pending_verification: number; pending_deletions: number; errors_last_day: number };
export const ADMIN_PAGE_SIZE = 20;

export async function getPlatformRole(): Promise<PlatformRole | null> {
  const { data, error } = await supabase.rpc('current_platform_role');
  if (error) throw error;
  return ['platform_owner', 'platform_admin', 'moderator', 'verification_reviewer', 'support'].includes(data) ? data as PlatformRole : null;
}
export async function getAdminOverview(): Promise<AdminOverview> {
  const { data, error } = await supabase.rpc('platform_overview');
  if (error) throw error;
  return data as AdminOverview;
}
export async function listAdminRows<S extends AdminSection>(section: S, query: string, page: number): Promise<AdminPage<AdminRows[S]>> {
  const { data, error } = await supabase.rpc('platform_list', {
    p_section: section, p_query: query.trim().slice(0, 160), p_offset: page * ADMIN_PAGE_SIZE, p_limit: ADMIN_PAGE_SIZE,
  });
  if (error) throw error;
  return data as AdminPage<AdminRows[S]>;
}

// Actions carry the state the administrator reviewed. A stale page cannot silently
// override a later decision, and failed HTTP mutations are never automatically replayed.
export type AdminAction =
  | { kind: 'staff'; user: AdminUser; grant: boolean }
  | { kind: 'job'; job: AdminJob; hidden: boolean }
  | { kind: 'company'; company: AdminCompany; approved: boolean }
  | { kind: 'report'; report: AdminReport; status: ReportStatus }
  | { kind: 'deletion'; request: AdminDeletion; status: 'processing' | 'cancelled' };

export async function performAdminAction(action: AdminAction, reason: string): Promise<void> {
  const p_reason = reason.trim();
  if (p_reason.length < 5 || p_reason.length > 1000) throw new Error('A reason of 5 to 1000 characters is required.');
  let name: string;
  let args: Record<string, unknown>;
  switch (action.kind) {
    case 'staff':
      name = 'platform_set_staff'; args = { p_user_id: action.user.id, p_grant: action.grant, p_expected_role: action.user.staff_role ?? 'none', p_reason }; break;
    case 'job':
      name = 'platform_moderate_job'; args = { p_job_id: action.job.id, p_hidden: action.hidden, p_expected_hidden: action.job.admin_hidden, p_expected_status: action.job.status, p_reason }; break;
    case 'company':
      name = 'platform_review_company'; args = { p_company_id: action.company.id, p_approved: action.approved, p_expected_status: action.company.request_status, p_reason }; break;
    case 'report':
      name = 'platform_review_report'; args = { p_kind: action.report.kind, p_id: action.report.id, p_status: action.status, p_expected_status: action.report.status, p_reason }; break;
    case 'deletion':
      name = 'platform_review_deletion'; args = { p_user_id: action.request.id, p_status: action.status, p_expected_status: action.request.status, p_reason }; break;
  }
  const { error } = await supabase.rpc(name, args);
  if (error) throw error;
}

export function adminError(error: unknown, ar: boolean): string {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (code === 'PT403') return ar ? 'تحقق برمز المصادقة في قسم أمان الإدارة أولًا.' : 'Verify your authenticator code in Administrator security first.';
  if (code === '42501') return ar ? 'ما عندك صلاحية لهذه العملية. حدّث صلاحيات حسابك.' : 'This action requires administrator permission. Refresh your access.';
  if (code === 'PT409') return ar ? 'البيانات تغيّرت منذ فتح الصفحة. حدّث القائمة وراجع القرار.' : 'The record changed. Refresh the list and review your decision.';
  if (code === 'PGRST202' || code === '42883') return ar ? 'لوحة الإدارة تحتاج تطبيق تحديث قاعدة البيانات أولًا.' : 'Apply the admin database migration before using this console.';
  return '';
}
