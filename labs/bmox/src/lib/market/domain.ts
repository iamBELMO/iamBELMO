import type { OrderStatus, ProjectInput } from './types';
export const MARKET_KINDS = [
 ['software','Software','برمجيات'],['hardware','Hardware & robotics','هاردوير وروبوتات'],['design','Design & engineering','تصميم وهندسة'],
 ['research','Research tools','أدوات بحثية'],['education','Education','تعليم'],['other','Other work','أعمال أخرى'],
] as const;
export const STATUS_LABELS: Record<string, [string,string]> = {
 draft:['Draft','مسودة'], pending:['In review','قيد المراجعة'], published:['Published','منشور'], returned:['Changes requested','مطلوب تعديل'], hidden:['On hold','موقوف إداريًا'], archived:['Archived','مؤرشف'],
 requested:['Request sent','طلب جديد'], quoted:['Offer ready','عرض جاهز'], accepted:['In progress','قيد التنفيذ'], delivered:['Ready to review','بانتظار استلامك'], completed:['Completed','مكتمل'], disputed:['Under review','قيد حل النزاع'], cancelled:['Cancelled','ملغى'], declined:['Declined','مرفوض'],
};
export const blankProject = (): ProjectInput => ({title:'',summary:'',description:'',field_slug:'',kind:'software',tools:[],price:0,hours:0,deliverables:'',requirements:'',support:'',license:'personal',demo_url:'',video_url:'',preview_paths:[],rights_confirmed:false});
export function money(value: number | string | null, ar=false) { return new Intl.NumberFormat(ar?'ar-JO':'en-JO',{style:'currency',currency:'JOD',maximumFractionDigits:2}).format(Number(value)||0); }
export function safeMarketUrl(value:string): string | null { try { const u=new URL(value); return u.protocol==='https:' && !u.username && !u.password && !/[\s\\]/.test(value) ? u.href : null; } catch { return null; } }
export function parseAmount(value: string, max=50000) {
 const normalized=value.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace('٫','.');
 if(!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
 const amount=Number(normalized);return Number.isFinite(amount)&&amount>=0&&amount<=max?amount:null;
}
export function orderActions(status: OrderStatus, seller: boolean, revisionsLeft: number) {
 if(seller) return status==='requested'||status==='quoted'?['quote','decline']:status==='accepted'?['deliver','dispute']:status==='delivered'?['dispute']:[];
 return status==='requested'?['cancel']:status==='quoted'?['accept','cancel']:status==='accepted'?['dispute']:status==='delivered'?['complete',...(revisionsLeft>0?['revise']:[]),'dispute']:[];
}
export function projectInput(project: ProjectInput): ProjectInput {
 const {title,summary,description,field_slug,kind,tools,price,hours,deliverables,requirements,support,license,demo_url,video_url,preview_paths,rights_confirmed}=project;
 return {title,summary,description,field_slug,kind,tools,price,hours,deliverables,requirements,support,license,demo_url,video_url,preview_paths,rights_confirmed};
}
