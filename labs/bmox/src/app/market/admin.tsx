import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppButton } from '@/components/Buttons';
import { AppText } from '@/components/Typography';
import { OptionChip } from '@/components/PlatformUi';
import { AdminSecurity } from '@/components/AdminSecurity';
import { MarketCard, MarketField, MarketNotice, MarketPager, MarketShell, useMarketStyles, useMarketText } from '@/components/market/MarketUi';
import { usePlatformRole } from '@/hooks/usePlatformRole';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { usePreferences } from '@/providers/PreferencesProvider';
import { marketError,marketRpc } from '@/lib/market/api';
import type { AdminMarketItem } from '@/lib/market/types';
export default function MarketAdmin(){
  const ms = useMarketStyles();
const t=useMarketText();const {language}=usePreferences();const access=usePlatformRole();const allowed=['platform_owner','platform_admin','moderator'].includes(access.role??'');const router=useRouter();
 const [section,setSection]=useState('pending');const [page,setPage]=useState(0);const q=useMarketQuery<AdminMarketItem[]>('market_admin_queue',{p_section:section,p_page:page},allowed);
 const metrics=useMarketQuery<Record<string,number>>('market_admin_metrics',{},allowed);
 const [review,setReview]=useState<{item:AdminMarketItem;action:string}|null>(null);const [reason,setReason]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 async function decide(){if(!review)return;setBusy(true);setError('');try{await marketRpc('market_admin_action',{p_id:review.item.id,p_expected:review.item.revision,p_action:review.action,p_reason:reason});setReview(null);setReason('');q.refresh();metrics.refresh();}catch(e){setError(marketError(e,language==='ar'));}finally{setBusy(false);}}
 const actions:Record<string,[string,string]>={approve:['Approve listing','الموافقة والنشر'],return:['Request changes','إرجاع للتعديل'],hide:['Place on hold','إيقاف الإعلان'],release:['Release to draft','إزالة الإيقاف وإرجاعه مسودة'],feature:['Feature project','تمييز المشروع'],unfeature:['Remove feature','إزالة التمييز'],resolve_report:['Resolve report','إغلاق البلاغ'],resolve_complete:['Resolve as completed','حسم النزاع باكتمال التسليم'],resolve_cancel:['Close request','حسم النزاع بإغلاق الطلب']};
 return <MarketShell title={t('Market administration','إدارة سوق المشاريع')}><MarketNotice loading={access.loading} error={access.error?marketError(access.error,language==='ar'):null} onRetry={access.refresh}/>{!access.loading&&!allowed?<MarketCard><AppText>{t('Your staff role does not include marketplace moderation.','دورك الحالي لا يتضمن إدارة سوق المشاريع.')}</AppText></MarketCard>:allowed&&<>
 <AdminSecurity/>{metrics.data&&<View style={ms.row}>{([['published','Published projects','مشاريع منشورة'],['pending','Awaiting review','بانتظار المراجعة'],['requests_7d','Requests · 7 days','طلبات خلال ٧ أيام'],['completed','Completed requests','طلبات مكتملة'],['disputes','Open disputes','نزاعات مفتوحة']] as const).map(([k,en,ar])=><View key={k} style={{flex:1,minWidth:150}}><MarketCard><AppText variant="h2">{metrics.data![k]}</AppText><AppText variant="caption">{t(en,ar)}</AppText></MarketCard></View>)}</View>}<AppText tone="secondary">{t('Review actual work and ownership evidence before publishing. Moderation is not a technical quality certification. Dispute decisions do not transfer or refund money.','راجع العمل وإثبات ملكيته قبل النشر. المراجعة لا تمنح شهادة جودة تقنية، وقرارات النزاع لا تحوّل ولا تسترجع أموالًا.')}</AppText>
 <View style={ms.row}>{([['pending','Pending','بانتظار المراجعة'],['published','Published','منشور'],['hidden','On hold','موقوف'],['returned','Returned','معاد للتعديل'],['reports','Reports','البلاغات'],['disputes','Disputes','النزاعات']] as const).map(([s,en,ar])=><OptionChip key={s} label={t(en,ar)} selected={s===section} onPress={()=>{setSection(s);setPage(0);setReview(null);}}/>)}</View>
 <MarketNotice loading={q.loading||busy} error={error||(q.error?marketError(q.error,language==='ar'):null)} onRetry={q.refresh}/>
 {review&&<MarketCard><AppText variant="h3">{t(...actions[review.action])}</AppText><AppText>{review.item.title}</AppText><MarketField label={t('Reason & review notes','السبب وملاحظات المراجعة')} value={reason} onChange={setReason} multiline/><View style={ms.row}><AppButton label={t('Confirm decision','تأكيد القرار')} disabled={busy||reason.trim().length<5} onPress={()=>void decide()}/><AppButton label={t('Cancel','إلغاء')} variant="outline" disabled={busy} onPress={()=>setReview(null)}/></View></MarketCard>}
 {q.data?.map(item=><MarketCard key={item.id}><AppText variant="h3">{item.title}</AppText>{item.summary&&<AppText>{item.summary}</AppText>}{item.reason&&<AppText>{item.reason}</AppText>}<View style={ms.row}><AppButton label={section==='disputes'?t('Read dispute & delivery','قراءة النزاع والتسليم'):t('Inspect project','فحص المشروع')} variant="outline" onPress={()=>router.push(section==='disputes'?{pathname:'/market/order',params:{id:item.id}}:{pathname:'/market/project',params:{id:item.project_id??item.id}})}/>{(section==='pending'?['approve','return']:section==='hidden'?['release']:section==='reports'?['resolve_report']:section==='disputes'?['resolve_complete','resolve_cancel']:section==='published'?['feature','unfeature','hide']:['hide']).map(action=><AppButton key={action} label={t(...actions[action])} variant="outline" disabled={busy} onPress={()=>{setReview({item,action});setReason('');}}/>)}</View></MarketCard>)}
 {q.data?.length===0&&<MarketCard><AppText>{t('Nothing waiting in this queue.','لا يوجد عناصر في هذه القائمة.')}</AppText></MarketCard>}{q.data&&<MarketPager page={page} hasNext={q.data.length===24} onChange={setPage}/>}</>}
 </MarketShell>;
}
