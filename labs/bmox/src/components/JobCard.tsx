import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppText } from '@/components/Typography';
import { errorMessage } from '@/lib/production';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { useSavedJobs } from '@/providers/SavedJobsProvider';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

export function JobCard({ job, featured = false, compact = false }: { job: Job; featured?: boolean; compact?: boolean }) {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { isRtl, language, translate } = usePreferences(); const { profile } = useAuth();
  const { ids, toggle } = useSavedJobs(); const saved = ids.has(job.id);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const toggleSaved = async () => { if (busy) return; setBusy(true); setError(null); try { await toggle(job.id); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } };
  return <View style={[s.card, featured && s.featured]}>
    <View style={[s.top, isRtl && s.rtl]}><Pressable accessibilityRole="button" accessibilityLabel={`${translate('View opportunity')}: ${job.title}`} onPress={() => router.push({pathname:'/job/[id]',params:{id:job.id}})} style={{flex:1,minWidth:0,minHeight:48,gap:8}}>
      <AppText variant="bodyStrong" numberOfLines={compact?2:3} style={{fontSize:compact?16:20}}>{language==='ar'&&job.titleAr?job.titleAr:job.title}</AppText>
      <View style={[s.companyLine,isRtl&&s.rtl]}><AppText variant="caption" tone="secondary" style={{flexShrink:1}}>{job.company} · {job.location}</AppText>{job.verified&&<Ionicons name="checkmark-circle" size={16} color={Colors.success}/>}</View>
    </Pressable>
    {profile?.account_type==='candidate'&&job.source==='database'&&<Pressable accessibilityRole="button" accessibilityLabel={translate(saved?'Remove saved job':'Save job')} accessibilityState={{selected:saved,disabled:busy}} disabled={busy} onPress={()=>void toggleSaved()} style={s.save}>{busy?<ActivityIndicator color={Colors.accentText}/>:<Ionicons name={saved?'bookmark':'bookmark-outline'} size={24} color={saved?Colors.accent:Colors.textSecondary}/>}</Pressable>}
    </View>
    <View style={[s.footer,isRtl&&s.rtl]}><AppText variant="caption" tone="secondary" style={{flex:1}}>{job.type} · {job.workMode}</AppText>{!compact&&<AppText variant="caption" style={{fontVariant:['tabular-nums']}}>{job.salary}</AppText>}</View>
    {!compact&&!!job.skills.length&&<AppText variant="caption" tone="secondary">{job.skills.slice(0,3).join(' · ')}</AppText>}
    {!compact&&<AppText variant="caption" tone="tertiary">{job.posted}</AppText>}
    {error&&<AppText accessibilityLiveRegion="polite" variant="caption" style={{color:Colors.danger}}>{error}</AppText>}
  </View>;
}
const useS = createThemedStyles(Colors => ({
 card:{paddingVertical:24,borderBottomWidth:1,borderColor:Colors.line,gap:8},featured:{borderColor:Colors.lineStrong},top:{flexDirection:'row',gap:8,alignItems:'flex-start'},companyLine:{flexDirection:'row',alignItems:'center',gap:4},save:{width:44,height:44,alignItems:'center',justifyContent:'center'},footer:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},rtl:{flexDirection:'row-reverse'},
}));
