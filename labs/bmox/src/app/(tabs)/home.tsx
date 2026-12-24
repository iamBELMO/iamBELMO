import { FounderServicesCard } from '@/components/FounderServices';
import { SiteContent } from '@/components/SiteContent';
import { AdminEntry } from '@/components/AdminEntry';
import { NextMove } from '@/components/NextMove';
import { AppButton } from '@/components/Buttons';
import { Notice, SearchField } from '@/components/Experience';
import { JobCard } from '@/components/JobCard';
import { JobListSkeleton } from '@/components/LoadingSkeleton';
import { AppText } from '@/components/Typography';
import { getMyCandidateSkillSlugs } from '@/lib/candidateProfile';
import { EMPTY_CAREER_PREFERENCES, getCareerPreferences, loadDatabaseJobs, rankJobsForPreferences } from '@/lib/careerPlatform';
import { errorMessage } from '@/lib/production';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useDesignTheme } from '@/design/useDesignTheme';
import { PressFeedback } from '@/design/Motion';
import { Empty, ListRow } from '@/design/Primitives';
import { GalleryHeader } from '@/design/gallery/GalleryHeader';
import { FeaturedShowing, GalleryTile } from '@/design/gallery/ProjectGallery';
import { useMarketQuery } from '@/hooks/useMarketQuery';
import { marketError } from '@/lib/market/api';
import type { MarketProject } from '@/lib/market/types';
import type { Job } from '@/types';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter(); const { width } = useWindowDimensions(); const wide = width >= 1100;
  const { colors: c, isRtl, language, row } = useDesignTheme(); const { candidateProfile, profile, user } = useAuth();
  const t = (en: string, ar: string) => isRtl ? ar : en;
  const [query, setQuery] = useState(''); const [collapsed, setCollapsed] = useState(false);
  const catalogue = useMarketQuery<{items:MarketProject[];total:number}>('market_catalog',{p_query:'',p_field:'',p_kind:'',p_max:50000,p_sort:'newest',p_page:0});
  const projects = catalogue.data?.items ?? [];
  const featured = [...projects.filter(p=>p.featured),...projects.filter(p=>!p.featured)].slice(0,5);
  const open = (p:MarketProject) => router.push({pathname:'/market/project',params:{id:p.id}});
  const [skillCount, setSkillCount] = useState<number | null>(null); const [projectCount, setProjectCount] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<Job[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  const reload = useRef<() => void>(() => undefined);
  useFocusEffect(useCallback(() => {
    if (!user?.id) return;
    let active = true; let running = false;
    const load = async () => {
      if (running) return; running = true; setLoading(true);
      const preferences = getCareerPreferences().catch(() => EMPTY_CAREER_PREFERENCES);
      const jobs = loadDatabaseJobs();
      const counts = Promise.allSettled([
        getMyCandidateSkillSlugs(),
        supabase.from('projects').select('id', { count: 'exact', head: true }).eq('owner_id', user.id),
      ]).then(([skills, projects]) => {
        if (!active) return;
        if (skills.status === 'fulfilled') setSkillCount(skills.value.length);
        if (projects.status === 'fulfilled' && !projects.value.error) setProjectCount(projects.value.count ?? 0);
      });
      try { const [allJobs, prefs] = await Promise.all([jobs, preferences]); if (active) { setRecommendations(rankJobsForPreferences(allJobs, prefs).slice(0, 4)); setError(null); } }
      catch (caught) { if (active) setError(errorMessage(caught)); }
      finally { running = false; if (active) setLoading(false); }
      await counts;
    };
    reload.current = () => void load(); void load();
    return () => { active = false; reload.current = () => undefined; };
  }, [user?.id]));
  const completion = Math.min(100, Math.max(0, Number(candidateProfile?.profile_completion ?? 0)));
  const firstName = profile?.full_name?.split(/\s+/)[0] || (language === 'ar' ? 'صديقنا' : 'there');

  const opportunities = <View style={{gap:16}}><View style={{flexDirection:row,alignItems:'center',justifyContent:'space-between',gap:8}}><AppText variant="h2" style={{flex:1}}>{t('Opportunities for your field','فرص تناسب تخصصك')}</AppText><AppButton variant="ghost" label={t('View all','عرض الكل')} onPress={()=>router.push('/(tabs)/discover')} style={{paddingHorizontal:0}}/></View>
    {error && <Notice message={error} onRetry={()=>reload.current()} busy={loading}/>}
    {loading&&!recommendations.length?<JobListSkeleton/>:recommendations.map(job=><JobCard key={job.id} job={job} compact/>)}
    {!loading&&!error&&!recommendations.length&&<Empty title={t('Your next opportunity belongs here.','هنا مساحة لفرصتك القادمة.')} description={t('Opportunities will appear as employers publish them.','تظهر الفرص عند نشرها من أصحاب العمل.')} icon="compass-outline"/>}
  </View>;
  const resume = <PressFeedback accessibilityRole="button" onPress={()=>router.push('/(tabs)/profile')} style={{gap:8,paddingVertical:24,borderTopWidth:1,borderColor:c.line}}><AppText variant="h3">{t('Continue where you left off','أكمل من حيث توقفت')}</AppText><AppText variant="caption" tone="secondary">{t('Your professional profile','ملفك المهني')} · {projectCount??'—'} {t('projects','مشاريع')} · {skillCount??'—'} {t('skills','مهارات')}</AppText><View accessibilityRole="progressbar" accessibilityLabel={t('Profile completion','اكتمال الملف')} accessibilityValue={{min:0,max:100,now:completion}} style={{height:2,backgroundColor:c.line,alignItems:isRtl?'flex-end':'flex-start'}}><View style={{height:2,width:`${completion}%`,backgroundColor:c.textSecondary}}/></View><AppText variant="caption">{t('Continue →','متابعة ←')}</AppText></PressFeedback>;
  return <SafeAreaView style={{flex:1,backgroundColor:c.canvas}} edges={['top']}>
    <GalleryHeader title={t('Good work deserves to be seen.','شغلك يستحق أن يُرى.')} collapsed={collapsed}/>
    <ScrollView scrollEventThrottle={32} onScroll={e=>setCollapsed(e.nativeEvent.contentOffset.y>100)} contentContainerStyle={{paddingBottom:40}}><View style={{width:'100%',maxWidth:1280,alignSelf:'center',gap:24,paddingHorizontal:wide?32:0}}>
      <View style={{paddingHorizontal:wide?0:20,paddingTop:24,gap:16}}><AppText variant="caption" tone="secondary">{t(`Welcome back, ${firstName}`,`أهلاً ${firstName}`)}</AppText><AppText variant="h1">{t('Good work deserves to be seen.','شغلك يستحق أن يُرى.')}</AppText><SearchField value={query} onChange={setQuery} placeholder={t('Search projects or opportunities','ابحث عن مشروع أو فرصة')}/>{!!query.trim()&&<View style={{flexDirection:row,flexWrap:'wrap',gap:8}}><AppButton label={t('Search projects','ابحث في المشاريع')} variant="outline" onPress={()=>router.push({pathname:'/marketplace',params:{query:query.trim()}})}/><AppButton label={t('Search opportunities','ابحث في الفرص')} variant="outline" onPress={()=>router.push({pathname:'/(tabs)/discover',params:{query:query.trim()}})}/></View>}</View>
      <View style={{flexDirection:wide?row:'column',gap:32}}><View style={{flex:wide?2:undefined,minWidth:0,gap:24}}>
        {catalogue.error?<View style={{paddingHorizontal:20}}><Notice message={marketError(catalogue.error,isRtl)} onRetry={catalogue.refresh}/></View>:featured.length?<FeaturedShowing items={featured} onOpen={open}/>:catalogue.loading?<View style={{padding:20}}><JobListSkeleton/></View>:<View style={{padding:20}}><Empty icon="albums-outline" title={t('Make room for your work.','مساحة لأعمالك.')} description={t('Published projects will be exhibited here. Be among the first to share yours.','ستظهر المشاريع المنشورة هنا. كن من أوائل من يعرضون أعمالهم.')} action={{label:t('List your project','اعرض مشروعك'),onPress:()=>router.push('/market/edit')}}/></View>}
        {!wide&&<View style={{paddingHorizontal:20}}>{opportunities}{resume}</View>}
      </View>{wide&&<View style={{flex:1,minWidth:0,gap:24}}>{featured.slice(1,3).map(p=><GalleryTile key={p.id} project={p} ratio={1.8} onOpen={()=>open(p)}/>)}{opportunities}{resume}</View>}</View>
      <View style={{paddingHorizontal:wide?0:20,gap:24}}>
        <View style={{borderTopWidth:1,borderColor:c.line}}><ListRow icon="file-tray-outline" title={t('Your applications','طلبات التوظيف')} onPress={()=>router.push('/applications')}/><ListRow icon="calendar-outline" title={t('Interview calendar','تقويم المقابلات')} onPress={()=>router.push('/calendar')}/><ListRow icon="trophy-outline" title={t('Practice challenges','تحديات مهنية')} onPress={()=>router.push('/challenges')}/><ListRow icon="people-outline" title={t('Your professional network','شبكتك المهنية')} onPress={()=>router.push('/network')} last/></View>
        <NextMove/><SiteContent/><AdminEntry/><FounderServicesCard/>
        <View style={{borderTopWidth:1,borderColor:c.line,paddingTop:24}}><AppText variant="caption" tone="secondary">{t('Built in Jordan. Made for your next chapter.','بُني في الأردن. من أجل فصلك القادم.')}</AppText></View>
      </View>
    </View></ScrollView>
  </SafeAreaView>;
}
