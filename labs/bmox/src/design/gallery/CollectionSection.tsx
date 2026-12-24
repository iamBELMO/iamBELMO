import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useCollection } from '@/providers/CollectionProvider';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { CollectButton } from './ProjectGallery';
import type { MarketProject } from '@/lib/market/types';
import { PressFeedback } from '@/design/Motion';
function CollectedRow({id}:{id:string}) {
 const {data,error,loading,refresh}=useMarketQuery<MarketProject|null>('market_get_project',{p_id:id});const router=useRouter();const {colors:c,row,isRtl}=useDesignTheme();
 return <View style={{flexDirection:row,alignItems:'center',gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:c.line}}><View style={{flex:1,minWidth:0}}>{data?<PressFeedback accessibilityRole="button" onPress={()=>router.push({pathname:'/market/project',params:{id}})} style={{minHeight:44,justifyContent:'center'}}><AppText variant="bodyStrong">{data.title}</AppText><AppText variant="caption" tone="secondary">{data.seller_name}</AppText></PressFeedback>:<AppText variant="caption" tone="secondary">{loading?(isRtl?'جارٍ التحميل…':'Loading…'):error?(isRtl?'تعذّر تحميل المشروع':'Could not load project'):(isRtl?'المشروع لم يعد متاحًا':'Project is no longer available')}</AppText>}{!!error&&<AppButton variant="ghost" label={isRtl?'إعادة المحاولة':'Retry'} onPress={refresh}/>}</View><CollectButton id={id}/></View>;
}
export function CollectionSection(){
 const {ids}=useCollection();const {isRtl}=useDesignTheme();const [limit,setLimit]=useState(8);
 return <View style={{gap:8,marginVertical:24}}><AppText variant="h2">{isRtl?'مجموعتي':'Collection'} · {ids.length}</AppText><AppText variant="caption" tone="secondary">{isRtl?'محفوظة لهذا الحساب على هذا الجهاز.':'Saved for this account on this device.'}</AppText>{ids.slice(0,limit).map(id=><CollectedRow key={id} id={id}/>)}{!ids.length&&<AppText tone="secondary">{isRtl?'اضغط علامة الحفظ على أي مشروع لتجده هنا.':'Collect a project to find it here.'}</AppText>}{ids.length>limit&&<AppButton variant="ghost" label={isRtl?'عرض المزيد':'Show more'} onPress={()=>setLimit(v=>v+8)}/>}</View>;
}
