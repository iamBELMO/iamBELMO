import { useState } from 'react';
import { View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { OptionChip } from '@/components/PlatformUi';
import { MarketCard, MarketField, MarketNotice, MarketPreview, MarketShell, MarketStatus, useMarketStyles, useMarketText } from '@/components/market/MarketUi';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { CAREER_FIELDS } from '@/data/platform';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { portfolioShareId } from '@/lib/portfolioLink';
import { marketError, marketId, marketRpc, uploadMarketFile } from '@/lib/market/api';
import { blankProject, MARKET_KINDS, parseAmount, projectInput, safeMarketUrl } from '@/lib/market/domain';
import type { MarketProject,ProjectInput } from '@/lib/market/types';
export default function EditProject(){const params=useLocalSearchParams();const id=portfolioShareId(params.id);const {user}=useAuth();const {language}=usePreferences();const t=useMarketText();const q=useMarketQuery<MarketProject|null>('market_get_project',{p_id:id},Boolean(id));
 return <MarketShell title={t('Make your work stand out','خلّي شغلك يحكي عنك')}><MarketNotice loading={Boolean(id)&&q.loading} error={q.error?marketError(q.error,language==='ar'):null} onRetry={q.refresh}/>{params.id&&!id?<AppText>{t('Invalid project link.','رابط المشروع غير صالح.')}</AppText>:!id?<ProjectEditor key={user?.id} initial={null}/>:q.data?.owner_id===user?.id?<ProjectEditor key={`${user?.id}:${q.data?.revision}`} initial={q.data}/>:!q.loading&&!q.error?<AppText>{t('This project is unavailable for editing.','هذا المشروع غير متاح للتعديل.')}</AppText>:null}</MarketShell>;
}
function ProjectEditor({initial}:{initial:MarketProject|null}){
  const ms = useMarketStyles();

 const {user}=useAuth();const {language}=usePreferences();const ar=language==='ar';const t=useMarketText();const router=useRouter();
 const [id]=useState(initial?.id??marketId);const [project,setProject]=useState(initial);const [form,setForm]=useState<ProjectInput>(initial?projectInput(initial):blankProject());
 const [price,setPrice]=useState(String(form.price));const [hours,setHours]=useState(String(form.hours));const [tools,setTools]=useState(form.tools.join(', '));
 const [dirty,setDirty]=useState(!initial);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [success,setSuccess]=useState('');const [email,setEmail]=useState('');const [role,setRole]=useState('');
 const change=<K extends keyof ProjectInput>(k:K,v:ProjectInput[K])=>{setForm(f=>({...f,[k]:v}));setDirty(true);setSuccess('');};
 async function save(action='save'){
  setError('');setBusy(true);setSuccess('');try{
   const amount=parseAmount(price),effort=parseAmount(hours,100000);
   if(amount===null||effort===null)throw new Error(t('Use valid positive numbers for price and hours.','أدخل أرقامًا صحيحة للسعر وعدد الساعات.'));
   if(!form.field_slug||form.title.trim().length<4)throw new Error(t('Choose a discipline and write a title (at least 4 characters).','اختار التخصص واكتب عنوانًا من ٤ أحرف على الأقل.'));
   if([form.demo_url,form.video_url].some(v=>v&&!safeMarketUrl(v)))throw new Error(t('Demo and video links must use HTTPS, without login details.','روابط التجربة والفيديو لازم تكون HTTPS وبدون بيانات دخول.'));
   const data={...form,price:amount,hours:effort,tools:tools.split(/[,،]/).map(s=>s.trim()).filter(Boolean).slice(0,15)};
   const saved=await marketRpc<MarketProject>('market_save_project',{p_id:id,p_expected:project?.revision??0,p_data:data,p_action:action});
   setProject(saved);setForm(projectInput(saved));setDirty(false);setSuccess(t('Saved.','تم الحفظ.'));
   if(!initial)router.replace({pathname:'/market/edit',params:{id:saved.id}});
  }catch(e){setError(marketError(e,ar));}finally{setBusy(false);}
 }
 async function addImage(){if(!user)return;setBusy(true);setError('');try{
  const picked=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png','image/webp'],copyToCacheDirectory:true});if(picked.canceled)return;
  const asset=await uploadMarketFile('preview',user.id,id,picked.assets[0]);change('preview_paths',[...form.preview_paths,asset.path]);
 }catch(e){setError(marketError(e,ar));}finally{setBusy(false);}}
 async function team(action:string,member?:string){setBusy(true);setError('');try{
  await marketRpc('market_team_action',{p_project:id,p_expected:project?.revision,p_action:action,p_email:email,p_contribution:role,p_user:member??null});
  const fresh=await marketRpc<MarketProject>('market_get_project',{p_id:id});setProject(fresh);setEmail('');setRole('');
 }catch(e){setError(marketError(e,ar));}finally{setBusy(false);}}
 const editable=project?.status!=='hidden';
 return <>
 <MarketNotice error={error} loading={busy}/>{success&&<AppText accessibilityLiveRegion="polite">{success}</AppText>}
 {project&&<MarketCard><View style={ms.between}><MarketStatus value={project.status}/><AppButton label={t('Preview project','معاينة المشروع')} variant="outline" onPress={()=>router.push({pathname:'/market/project',params:{id}})}/></View>{project.review_note&&<AppText>{project.review_note}</AppText>}<AppText tone="secondary">{t('Saving changes removes the public listing until it is reviewed again. Contributors must approve the revised content.','حفظ التعديلات يخفي الإعلان لحد مراجعته من جديد، وبحتاج موافقة المشاركين على المحتوى المعدّل.')}</AppText></MarketCard>}
 {editable&&<><MarketCard><AppText variant="eyebrow">01 / {t('THE IDEA','الفكرة')}</AppText><MarketField label={t('Project title','اسم المشروع')} value={form.title} onChange={v=>change('title',v)}/><MarketField label={t('Short introduction · up to 240 characters','نبذة قصيرة · لغاية ٢٤٠ حرف')} value={form.summary} onChange={v=>change('summary',v)}/><AppText variant="bodyStrong">{t('Discipline','التخصص')}</AppText><View style={ms.row}>{CAREER_FIELDS.map(f=><OptionChip key={f.slug} label={ar?f.nameAr:f.name} selected={form.field_slug===f.slug} onPress={()=>change('field_slug',f.slug)}/>)}</View><View style={ms.row}>{MARKET_KINDS.map(([k,en,a])=><OptionChip key={k} label={t(en,a)} selected={form.kind===k} onPress={()=>change('kind',k)}/>)}</View><MarketField label={t('Problem, features, intended users and limitations','المشكلة والميزات والفئة المستهدفة وحدود المشروع')} value={form.description} onChange={v=>change('description',v)} multiline/><MarketField label={t('Tools & materials · comma separated','الأدوات والمواد · افصل بفاصلة')} value={tools} onChange={v=>{setTools(v);setDirty(true);}}/></MarketCard>
 <MarketCard><AppText variant="eyebrow">02 / {t('PRICE & DELIVERY','السعر والتسليم')}</AppText><View style={ms.row}><View style={{flex:1,minWidth:180}}><MarketField label={t('Asking price · JOD','السعر المطلوب · دينار')} value={price} onChange={v=>{setPrice(v);setDirty(true);}} number/></View><View style={{flex:1,minWidth:180}}><MarketField label={t('Hours spent building','عدد ساعات العمل')} value={hours} onChange={v=>{setHours(v);setDirty(true);}} number/></View></View><MarketField label={t('Exactly what is included','شو رح يستلم المشتري بالضبط؟')} value={form.deliverables} onChange={v=>change('deliverables',v)} multiline/><MarketField label={t('Requirements & extra costs','متطلبات التشغيل والتكاليف الإضافية')} value={form.requirements} onChange={v=>change('requirements',v)} multiline/><MarketField label={t('Support and limitations','الدعم المشمول وحدوده')} value={form.support} onChange={v=>change('support',v)} multiline/><View style={ms.row}><OptionChip label={t('Personal learning use','استخدام شخصي للتعلّم')} selected={form.license==='personal'} onPress={()=>change('license','personal')}/><OptionChip label={t('Commercial use · non-exclusive','استخدام تجاري غير حصري')} selected={form.license==='commercial'} onPress={()=>change('license','commercial')}/></View><AppText tone="secondary">{t('You retain authorship. Buyers cannot claim your academic work as their own. No exclusive ownership transfer or revenue splitting is processed here.','حقوق نسبة العمل إلك. ما بصير تقديم عملك الأكاديمي باسم شخص آخر. البيع الحصري وتقسيم العوائد مش متاحين في هذه النسخة.')}</AppText></MarketCard>
 <MarketCard><AppText variant="eyebrow">03 / {t('SHOW THE WORK','اعرض شغلك')}</AppText><MarketField label={t('Live demo · HTTPS (optional)','رابط تجربة · HTTPS (اختياري)')} value={form.demo_url} onChange={v=>change('demo_url',v)}/><MarketField label={t('Video link · HTTPS (optional)','رابط فيديو · HTTPS (اختياري)')} value={form.video_url} onChange={v=>change('video_url',v)}/><View style={ms.grid}>{form.preview_paths.map((path,i)=><View key={path} style={{width:220,gap:8}}><MarketPreview path={path} title={`${form.title} ${i+1}`}/><AppButton label={t('Remove preview','إزالة الصورة')} variant="outline" disabled={busy} onPress={()=>change('preview_paths',form.preview_paths.filter(p=>p!==path))}/></View>)}</View><AppButton label={t('Add preview image · up to 6','أضف صورة معاينة · لغاية ٦')} icon="image-outline" variant="outline" disabled={busy||!project||!['draft','returned'].includes(project.status)||form.preview_paths.length>=6} onPress={()=>void addImage()}/><AppText variant="caption" tone="secondary">{t('Save a draft before uploading. JPG, PNG or WebP, up to 5 MB each. Save again to attach your images.','احفظ مسودة قبل رفع الصور. JPG أو PNG أو WebP، لغاية ٥ ميغابايت للصورة. احفظ بعدها لتثبيت الصور.')}</AppText></MarketCard>
 <MarketCard><OptionChip label={t('I own the work or have permission to list and license it','أملك العمل أو عندي إذن بعرضه وترخيصه')} selected={form.rights_confirmed} onPress={()=>change('rights_confirmed',!form.rights_confirmed)}/><View style={ms.row}><AppButton label={t('Save draft','حفظ المسودة')} disabled={busy} onPress={()=>void save()}/><AppButton label={t('Submit for review','إرسال للمراجعة')} disabled={busy||dirty||!project||!['draft','returned'].includes(project.status)} variant="outline" onPress={()=>void save('submit')}/>{project&&<AppButton label={t('Archive listing','أرشفة الإعلان')} variant="outline" disabled={busy} onPress={()=>void save('archive')}/>}</View>{dirty&&<AppText variant="caption">{t('Unsaved changes. Save before leaving or submitting.','عندك تغييرات غير محفوظة. احفظ قبل المغادرة أو الإرسال.')}</AppText>}</MarketCard>
 {project&&<MarketCard><AppText variant="h3">{t('Project team','فريق المشروع')}</AppText><AppText tone="secondary">{t('You are the seller responsible for delivery. Invite contributors using their confirmed BMOX email. Agree on revenue sharing directly before publishing.','إنت البائع المسؤول عن التسليم. أضف المشاركين بإيميل حسابهم المؤكد في BMOX، واتفقوا على توزيع العائد قبل النشر.')}</AppText>{project.team.map(m=><View key={m.user_id} style={ms.row}><View style={{flex:1}}><AppText variant="bodyStrong">{m.name}</AppText><AppText>{m.contribution} · {m.consent==='accepted'?t('Approved','موافق'):m.consent==='declined'?t('Declined','غير موافق'):t('Awaiting approval','بانتظار الموافقة')}</AppText></View><AppButton label={t('Remove','إزالة')} variant="outline" disabled={busy||dirty||!['draft','returned'].includes(project.status)} onPress={()=>void team('remove',m.user_id)}/></View>)}<MarketField label={t('Contributor email','إيميل المشارك')} value={email} onChange={setEmail}/><MarketField label={t('Their contribution','مساهمته في المشروع')} value={role} onChange={setRole}/><AppButton label={t('Send team invitation','إرسال دعوة مشاركة')} disabled={busy||dirty||!['draft','returned'].includes(project.status)} onPress={()=>void team('invite')}/></MarketCard>}
 </>}
 </>;
}
