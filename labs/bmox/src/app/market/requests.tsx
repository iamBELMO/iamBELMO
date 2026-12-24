import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/Typography';
import { MarketCard, MarketNotice, MarketPager, MarketShell, MarketStatus, useMarketStyles, useMarketText } from '@/components/market/MarketUi';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { marketError } from '@/lib/market/api';
import { money } from '@/lib/market/domain';
import type { OrderSummary } from '@/lib/market/types';
export default function MarketRequests(){
  const ms = useMarketStyles();
const t=useMarketText();const {language}=usePreferences();const {user}=useAuth();const router=useRouter();const [page,setPage]=useState(0);const q=useMarketQuery<OrderSummary[]>('market_orders_list',{p_page:page});
 return <MarketShell title={t('Keep every agreement in one place','كل اتفاق بمكان واحد')}><AppText tone="secondary">{t('Requests, offers, delivery and feedback. Payment collection is not enabled.','طلبات وعروض وتسليم وتقييمات. تحصيل المدفوعات غير مفعّل.')}</AppText><MarketNotice loading={q.loading} error={q.error?marketError(q.error,language==='ar'):null} onRetry={q.refresh}/>{q.data?.map(o=><Pressable key={o.id} accessibilityRole="button" onPress={()=>router.push({pathname:'/market/order',params:{id:o.id}})}><MarketCard><View style={ms.between}><AppText variant="eyebrow">{o.seller_id===user?.id?t('SELLING','طلبات واردة'):t('BUYING','طلباتي')}</AppText><MarketStatus value={o.status}/></View><AppText variant="h3">{o.title}</AppText><View style={ms.between}><AppText tone="secondary">{new Date(o.updated_at).toLocaleString(language)}</AppText>{o.price!==null&&<AppText variant="bodyStrong">{money(o.price,language==='ar')}</AppText>}</View></MarketCard></Pressable>)}{q.data?.length===0&&<MarketCard><AppText>{t('Your project requests will appear here. Explore a project to start a conversation.','طلبات مشاريعك بتظهر هون. افتح مشروعًا وابعث طلبك لتبدأ التواصل.')}</AppText></MarketCard>}{q.data&&<MarketPager page={page} hasNext={q.data.length===24} onChange={setPage}/>}</MarketShell>;
}
