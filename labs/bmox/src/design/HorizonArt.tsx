import { View } from 'react-native';
import { AppText } from '@/components/Typography';
import { useDesignTheme } from './useDesignTheme';
/** Typographic introduction, intentionally not a fictional student listing. */
export function HorizonArt({ compact = false, chapter = 0 }: { compact?: boolean; chapter?: number }) {
 const {colors:c,isRtl,row}=useDesignTheme();
 const words=isRtl?['أعمالك.','فرصك.','خطوتك القادمة.']:['Your work.','Your possibilities.','Your next chapter.'];
 return <View style={{minHeight:compact?280:420,backgroundColor:c.surfaceMuted,padding:32,justifyContent:'space-between',gap:32}}>
   <AppText variant="caption" tone="secondary">{isRtl?'من الجامعة، إلى ما بعدها.':'From university, to what comes next.'}</AppText>
   <View style={{gap:16}}>{words.map((word,i)=><View key={word} style={{borderBottomWidth:1,borderColor:c.line,paddingBottom:16,flexDirection:row,gap:12,alignItems:'center'}}><AppText variant="display" style={{fontSize:compact?28:36,lineHeight:compact?40:48,color:i===chapter?c.text:c.textSecondary,flex:1}}>{word}</AppText>{i===chapter&&<View style={{width:8,height:8,backgroundColor:c.accent}}/>}</View>)}</View>
   <AppText variant="caption" tone="secondary">{isRtl?'بُني في الأردن. من أجل فصلك القادم.':'Built in Jordan. Made for your next chapter.'}</AppText>
 </View>;
}
