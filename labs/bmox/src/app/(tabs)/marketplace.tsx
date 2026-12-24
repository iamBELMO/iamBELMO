import { DirectionRail } from '@/design/gallery/DirectionRail';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { OptionChip } from '@/components/PlatformUi';
import { SearchField } from '@/components/Experience';
import { MarketCard, MarketField, MarketGrid, MarketNotice, MarketPager, MarketShell, useMarketStyles, useMarketText } from '@/components/market/MarketUi';
import { CAREER_FIELDS } from '@/data/platform';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { marketError } from '@/lib/market/api';
import { MARKET_KINDS, parseAmount } from '@/lib/market/domain';
import type { MarketProject } from '@/lib/market/types';
import { useDesignTheme } from '@/design/useDesignTheme';
export default function Marketplace(){
 const ms=useMarketStyles();const t=useMarketText();const {isRtl:ar}=useDesignTheme();const router=useRouter();const params=useLocalSearchParams<{query?:string}>();
 const [query,setQuery]=useState(params.query||'');const [field,setField]=useState('');const [kind,setKind]=useState('');const [max,setMax]=useState('');const [sort,setSort]=useState('newest');const [page,setPage]=useState(0);const [filtersOpen,setFiltersOpen]=useState(false);
 const [search,setSearch]=useState({p_query:params.query||'',p_field:'',p_kind:'',p_max:50000,p_sort:'newest'});const [validation,setValidation]=useState('');
 useEffect(()=>{if(typeof params.query==='string')setQuery(params.query);},[params.query]);
 useEffect(()=>{const timer=setTimeout(()=>{const amount=max.trim()?parseAmount(max):50000;if(amount===null){setValidation(ar?'أدخل مبلغًا صحيحًا لغاية ٥٠ ألف دينار.':'Enter a valid amount up to 50,000 JOD.');return;}setValidation('');setPage(0);setSearch({p_query:query.trim(),p_field:field,p_kind:kind,p_max:amount,p_sort:sort});},300);return()=>clearTimeout(timer);},[query,field,kind,max,sort,ar]);
 const result=useMarketQuery<{items:MarketProject[];total:number}>('market_catalog',{...search,p_page:page});
 return <MarketShell title={t('Projects worth seeing','مشاريع تستحق المشاهدة')} tab>
 <View style={ms.between}><AppText tone="secondary" style={{flex:1,minWidth:180}}>{t('Original work, and the people behind it.','أعمال أصلية، وأشخاص يستحقون أن تعرفهم.')}</AppText><AppButton label={t('List your project','اعرض مشروعك')} icon="add" onPress={()=>router.push('/market/edit')}/></View>
 <SearchField value={query} onChange={setQuery} placeholder={t('Search projects, people or tools','ابحث عن مشروع أو اسم أو أداة')}/>
 <DirectionRail><OptionChip label={t('Every discipline','كل التخصصات')} selected={!field} onPress={()=>setField('')}/>{CAREER_FIELDS.map(f=><OptionChip key={f.slug} label={ar?f.nameAr:f.name} selected={field===f.slug} onPress={()=>setField(f.slug)}/>)}</DirectionRail>
 <View style={ms.between}><AppText variant="caption" accessibilityLiveRegion="polite" tone="secondary">{result.loading?t('Finding projects…','جارٍ البحث…'):result.data?`${result.data.total} ${t('projects','مشروع')}`:''}</AppText><AppButton label={t('Price & format','السعر ونوع المشروع')} variant="ghost" icon="options-outline" onPress={()=>setFiltersOpen(v=>!v)}/></View>
 {filtersOpen&&<MarketCard><View style={ms.row}><OptionChip label={t('All formats','كل الأنواع')} selected={!kind} onPress={()=>setKind('')}/>{MARKET_KINDS.map(([k,en,arabic])=><OptionChip key={k} label={t(en,arabic)} selected={kind===k} onPress={()=>setKind(k)}/>)}</View><MarketField label={t('Maximum price · JOD (optional)','أعلى سعر · دينار (اختياري)')} value={max} onChange={setMax} number/><View style={ms.row}><OptionChip label={t('Newest first','الأحدث')} selected={sort==='newest'} onPress={()=>setSort('newest')}/><OptionChip label={t('Lowest price','الأقل سعرًا')} selected={sort==='price'} onPress={()=>setSort('price')}/><AppButton label={t('Clear filters','مسح الفلاتر')} variant="ghost" onPress={()=>{setField('');setKind('');setMax('');setSort('newest');setQuery('');}}/></View></MarketCard>}
 <MarketNotice error={validation||(result.error?marketError(result.error,ar):null)} loading={result.loading} onRetry={result.refresh}/>
 {result.data&&<>{result.data.items.length?<MarketGrid items={result.data.items}/>:<MarketCard><AppText variant="h3">{t('No projects match yet.','لا توجد مشاريع مطابقة حاليًا.')}</AppText><AppText tone="secondary">{t('Try another discipline or share your own work.','جرّب تخصصًا آخر أو شارك أعمالك.')}</AppText></MarketCard>}<MarketPager page={page} hasNext={(page+1)*24<result.data.total} onChange={setPage}/></>}
 </MarketShell>;
}
