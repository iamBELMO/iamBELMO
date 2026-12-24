import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BMOX_LOGO } from '@/constants/brand';
import { AppText } from './Typography';
import { AppButton } from './Buttons';
import { useDesignTheme } from '@/design/useDesignTheme';
import { useQuietMotion } from '@/design/Motion';
/** Logo load is bounded; Skip is always available and auth keeps running beneath it. */
export function BrandIntro({onFinish}:{onFinish:()=>void}) {
 const {colors:c,isRtl}=useDesignTheme();const quiet=useQuietMotion();const [ready,setReady]=useState(false);const opacity=useRef(new Animated.Value(1)).current;const entrance=useRef(new Animated.Value(0)).current;const finished=useRef(false);
 const finish=useCallback(()=>{if(!finished.current){finished.current=true;onFinish();}},[onFinish]);
 useEffect(()=>{const deadline=setTimeout(finish,3000);return()=>clearTimeout(deadline);},[finish]);
 useEffect(()=>{if(!ready)return;const animation=Animated.sequence([Animated.timing(entrance,{toValue:1,duration:quiet?0:200,useNativeDriver:true}),Animated.delay(quiet?100:400),Animated.timing(opacity,{toValue:0,duration:quiet?0:200,useNativeDriver:true})]);animation.start(({finished})=>{if(finished)finish();});return()=>animation.stop();},[ready,quiet,entrance,opacity,finish]);
 return <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill,{backgroundColor:c.canvas,zIndex:10000,elevation:100,opacity}]}><SafeAreaView style={{flex:1,padding:20}}><View style={{alignItems:isRtl?'flex-start':'flex-end'}}><AppButton label={isRtl?'تخطّي':'Skip'} variant="ghost" onPress={finish}/></View><View style={{flex:1,alignItems:'center',justifyContent:'center',gap:24}}><Animated.View style={{opacity:entrance,transform:[{translateY:entrance.interpolate({inputRange:[0,1],outputRange:[quiet?0:8,0]})}]}}><Image source={BMOX_LOGO} resizeMode="contain" style={{width:180,height:180}} accessibilityLabel="BMOX" onLoad={()=>setReady(true)} onError={finish}/></Animated.View><AppText variant="h2" style={{textAlign:'center'}}>{isRtl?'مساحة لخطوتك القادمة.':'Make room for what’s next.'}</AppText></View><AppText variant="caption" tone="secondary" style={{textAlign:'center'}}>{isRtl?'بُني في الأردن. من أجل فصلك القادم.':'Built in Jordan. Made for your next chapter.'}</AppText></SafeAreaView></Animated.View>;
}
