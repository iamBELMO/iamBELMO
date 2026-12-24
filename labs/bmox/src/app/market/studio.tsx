import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { MarketCard, MarketGrid, MarketNotice, MarketPager, MarketShell, useMarketStyles, useMarketText } from '@/components/market/MarketUi';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { usePreferences } from '@/providers/PreferencesProvider';
import { marketError, marketRpc } from '@/lib/market/api';
import type { MarketProject,TeamInvitation } from '@/lib/market/types';
export default function MarketStudio(){
  const ms = useMarketStyles();
const t=useMarketText();const {language}=usePreferences();const router=useRouter();const [page,setPage]=useState(0);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const q=useMarketQuery<{projects:MarketProject[];invitations:TeamInvitation[]}>('market_workspace',{p_page:page});
 const respond=async(i:TeamInvitation,action:string)=>{setBusy(true);setError('');try{await marketRpc('market_team_action',{p_project:i.project_id,p_expected:i.revision,p_action:action});q.refresh();}catch(e){setError(marketError(e,language==='ar'));}finally{setBusy(false);}};
 return <MarketShell title={t('Your project studio','استوديو مشاريعي')}><AppButton label={t('New project','مشروع جديد')} icon="add" onPress={()=>router.push('/market/edit')}/><MarketNotice error={error||(q.error?marketError(q.error,language==='ar'):null)} loading={q.loading} onRetry={q.refresh}/>
 {q.data?.invitations.map(i=><MarketCard key={i.project_id}><AppText variant="eyebrow">{t('TEAM INVITATION','دعوة فريق')}</AppText><AppText variant="h3">{i.title}</AppText><AppText>{i.contribution}</AppText><AppText tone="secondary">{t('Approval confirms your contribution and permission to list this version. Review the project and agree on revenue sharing with the seller first.','الموافقة تؤكد مساهمتك والسماح بعرض هذه النسخة. راجع المشروع واتفق مع البائع على توزيع العائد أولًا.')}</AppText><View style={ms.row}><AppButton label={t('Review project','مراجعة المشروع')} variant="outline" onPress={()=>router.push({pathname:'/market/project',params:{id:i.project_id}})}/><AppButton label={t('Approve contribution','أوافق على عرض مساهمتي')} disabled={busy||i.consent==='accepted'} onPress={()=>void respond(i,'accept')}/><AppButton label={t('Withdraw permission','لا أوافق / سحب الموافقة')} variant="outline" disabled={busy} onPress={()=>void respond(i,'decline')}/></View></MarketCard>)}
 {q.data&&<><MarketGrid items={q.data.projects}/>{!q.data.projects.length&&<MarketCard><AppText>{t('Your drafts, published work and review feedback will appear here.','مسوداتك ومشاريعك المنشورة وملاحظات المراجعة بتظهر هون.')}</AppText></MarketCard>}<MarketPager page={page} hasNext={q.data.projects.length===24} onChange={setPage}/></>}
 </MarketShell>;
}
