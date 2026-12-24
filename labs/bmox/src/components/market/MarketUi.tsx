import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { GalleryTile, ProjectImage } from '@/design/gallery/ProjectGallery';
import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Input } from '@/design/Primitives';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/Typography';
import { AppButton, IconButton } from '@/components/Buttons';

import { usePreferences } from '@/providers/PreferencesProvider';
import { STATUS_LABELS } from '@/lib/market/domain';
import type { MarketProject } from '@/lib/market/types';
export function useMarketText(){const {language}=usePreferences();return (en:string,ar:string)=>language==='ar'?ar:en;}
export function MarketShell({title,children,tab=false,footer}:{title:string;children:ReactNode;tab?:boolean;footer?:ReactNode}) {
  const { isRtl: directionRtl } = useDirectionTheme();

  const ms = useMarketStyles();const insets=useSafeAreaInsets();

 const router=useRouter();const t=useMarketText();const {isRtl}=usePreferences();const [collapsed,setCollapsed]=useState(false);
 return <SafeAreaView style={ms.safe} edges={['top']}>{tab&&<GalleryHeader title={title} collapsed={collapsed}/>}<ScrollView scrollEventThrottle={32} onScroll={e=>setCollapsed(e.nativeEvent.contentOffset.y>100)} keyboardShouldPersistTaps="handled" contentContainerStyle={ms.scroll}><View style={ms.container}>
 <View style={[ms.top,isRtl&&{flexDirection:'row-reverse'}]}><View style={{flex:1,gap:4}}><AppText variant="h1">{title}</AppText></View>{!tab&&<IconButton label={t('Back','رجوع')} icon={directionRtl ? 'arrow-forward' : 'arrow-back'} onPress={()=>router.canGoBack()?router.back():router.replace('/marketplace')}/>}</View>
 <View style={[ms.row,isRtl&&{flexDirection:'row-reverse'}]}><AppButton label={t('Explore','تصفّح')} variant="ghost" onPress={()=>router.push('/marketplace')}/><AppButton label={t('My studio','استوديو مشاريعي')} variant="ghost" onPress={()=>router.push('/market/studio')}/><AppButton label={t('Requests','الطلبات')} variant="ghost" onPress={()=>router.push('/market/requests')}/></View>
 {children}
 </View></ScrollView>{footer&&<View style={[ms.footer,{paddingBottom:Math.max(insets.bottom,16)}]}>{footer}</View>}</SafeAreaView>;
}
export function MarketCard({children}:{children:ReactNode}){
  const ms = useMarketStyles();
return <View style={ms.card}>{children}</View>;}
export function MarketField({label,value,onChange,multiline=false,number=false,helper}:{label:string;value:string;onChange:(v:string)=>void;multiline?:boolean;number?:boolean;helper?:string}) {
 return <Input label={label} value={value} onChangeText={onChange} multiline={multiline} keyboardType={number ? 'decimal-pad' : 'default'} helper={helper} />;
}
export function MarketNotice({error,loading,onRetry}:{error?:string|null;loading?:boolean;onRetry?:()=>void}){
  const ms = useMarketStyles();
  const { colors: Colors } = useDesignTheme();
const t=useMarketText();return <>{loading&&<ActivityIndicator color={Colors.accentText} accessibilityLabel={t('Loading','جارٍ التحميل')}/>}{error&&<View accessibilityRole="alert" style={ms.error}><AppText style={{color:Colors.danger}}>{error}</AppText>{onRetry&&<AppButton label={t('Refresh','تحديث')} variant="outline" onPress={onRetry}/>}</View>}</>;}
export function MarketStatus({value}:{value:string}){
  const ms = useMarketStyles();
const t=useMarketText();const pair=STATUS_LABELS[value];return <View style={ms.pill}><AppText variant="caption">{pair?t(...pair):value}</AppText></View>;}
export function MarketPreview({path,title,large=false}:{path?:string;title:string;large?:boolean}) {
 return <ProjectImage path={path} title={title} ratio={large?1.5:1.25} edge={large}/>;
}
export function MarketGrid({items}:{items:MarketProject[]}) {
 const {width,fontScale}=useWindowDimensions();const router=useRouter();const {row}=useDesignTheme();
 const columns=fontScale>1.4?1:width>=1200?4:width>=700?3:2;
 return <View style={{flexDirection:row,gap:16,alignItems:'flex-start'}}>{Array.from({length:columns},(_,column)=><View key={column} style={{flex:1,minWidth:0,gap:32}}>{items.filter((_,i)=>i%columns===column).map((p,i)=><GalleryTile key={p.id} project={p} ratio={[.8,1,1.5][(column+i)%3]} onOpen={()=>router.push({pathname:'/market/project',params:{id:p.id}})}/>)}</View>)}</View>;
}
export function MarketPager({page,hasNext,onChange}:{page:number;hasNext:boolean;onChange:(p:number)=>void}){
  const ms = useMarketStyles();
const t=useMarketText();return <View style={ms.row}><AppButton label={t('Previous','السابق')} disabled={page===0} variant="outline" onPress={()=>onChange(page-1)}/><AppText>{page+1}</AppText><AppButton label={t('Next','التالي')} disabled={!hasNext} variant="outline" onPress={()=>onChange(page+1)}/></View>;}
export const useMarketStyles = createThemedStyles(Colors => ({footer:{padding:20,borderTopWidth:1,borderColor:Colors.line,backgroundColor:Colors.canvas},safe:{flex:1,backgroundColor:Colors.canvas},scroll:{padding:20,paddingBottom:60},container:{width:'100%',maxWidth:1280,alignSelf:'center',gap:24},top:{flexDirection:'row',gap:18,alignItems:'center',paddingVertical:16,borderBottomWidth:1,borderColor:Colors.line},row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:10},between:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:10},card:{paddingVertical:24,gap:18,backgroundColor:Colors.canvas,borderRadius:0,borderTopWidth:1,borderColor:Colors.line},input:{minHeight:50,padding:14,borderWidth:1,borderColor:Colors.lineStrong,borderRadius:10,color:Colors.text,backgroundColor:Colors.canvas},hero:{backgroundColor:'#20321E',padding:30,borderRadius:24,gap:18,overflow:'hidden'},copper:{color:Colors.accentText},grid:{flexDirection:'row',flexWrap:'wrap',gap:20},tile:{overflow:'hidden',borderWidth:1,borderColor:Colors.line,borderRadius:18,backgroundColor:Colors.surface},preview:{width:'100%',aspectRatio:16/10,backgroundColor:'#30482B',alignItems:'center',justifyContent:'center',gap:16},pill:{borderRadius:30,backgroundColor:Colors.surfaceMuted,paddingHorizontal:12,paddingVertical:6},rule:{borderTopWidth:1,borderColor:Colors.line,paddingTop:14},error:{borderWidth:1,borderColor:Colors.danger,borderRadius:14,padding:18,gap:12},split:{flexDirection:'row',flexWrap:'wrap',gap:24},muted:{color:Colors.textSecondary}}));
