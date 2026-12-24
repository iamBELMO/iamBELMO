import { useDesignTheme as useDirectionTheme , createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { Notice } from '@/components/Experience';
import { errorMessage } from '@/lib/production';
import { normalizeSearch } from '@/lib/search';
import { AppButton } from '@/components/Buttons';
import { JobCard } from '@/components/JobCard';
import { AppText } from '@/components/Typography';
import { ScreenHeader } from '@/components/PlatformUi';
import { ContentWidth, Radius, Space } from '@/constants/theme';
import { askCareerConcierge } from '@/lib/assistant';
import { loadDatabaseJobs } from '@/lib/careerPlatform';
import { usePreferences } from '@/providers/PreferencesProvider';
import type { Job } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EXAMPLES = ['Nursing in Irbid', 'Accounting internship in Amman', 'معلم لغة عربية', 'هندسة مدنية', 'فرصة في السياحة'];

function localSearch(message: string, jobs: Job[]) {
  const query = normalizeSearch(message);
  const terms = query.split(/\s+/).filter((item) => item.length > 1 && !['in', 'the', 'for', 'role', 'job', 'في', 'عن', 'عمل', 'وظيفة', 'وظيفه'].includes(item));
  return jobs.map((job) => ({ job, score: terms.filter((term) => `${job.title} ${job.company} ${job.location} ${job.skills.join(' ')} ${job.titleAr ?? ''}`.normalize('NFKD').replace(/[\u064B-\u065F]/g, '').replace(/[أإآ]/g, 'ا').toLowerCase().includes(term)).length + (/remote|عن بعد/.test(query) && job.workMode === 'Remote' ? 3 : 0) + (/amman|عمان/.test(query) && /amman/i.test(job.location) ? 3 : 0) + (/irbid|إربد|اربد/.test(query) && /irbid/i.test(job.location) ? 3 : 0) })).sort((a, b) => b.score - a.score).filter((item) => item.score > 0).slice(0, 6).map((item) => item.job);
}

export default function AssistantScreen() {
  const { isRtl: directionRtl } = useDirectionTheme();

  const styles = useStyles();
  const { colors: Colors } = useDesignTheme();

  const router = useRouter(); const { language, isRtl } = usePreferences();
  const [message, setMessage] = useState(''); const [answer, setAnswer] = useState<string | null>(null); const [results, setResults] = useState<Job[]>([]); const [isThinking, setIsThinking] = useState(false); const [usedFallback, setUsedFallback] = useState(false);
  const intro = useMemo(() => language === 'ar' ? 'اكتب نوع الوظيفة، المدينة، نمط العمل أو المهارات التي تريدها. سأبحث وأفلتر النتائج المناسبة.' : 'Describe the role, city, work mode, or skills you want. I will search and filter the strongest opportunities.', [language]);
  const busy = useRef(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const ask = async (prompt = message) => {
    const clean = prompt.trim(); if (!clean || busy.current) return;
    busy.current = true; setMessage(clean); setIsThinking(true); setUsedFallback(false); setSearchError(null); setAnswer(null); setResults([]);
    try {
      const [catalogue, concierge] = await Promise.allSettled([loadDatabaseJobs(), askCareerConcierge(clean, language)]);
      if (catalogue.status === 'rejected') throw catalogue.reason;
      if (concierge.status === 'fulfilled') {
        const ids = new Set(concierge.value.jobs.map((job) => job.id));
        setResults(catalogue.value.filter((job) => ids.has(job.id)));
        setAnswer(concierge.value.answer);
      } else {
        const matches = localSearch(clean, catalogue.value);
        setResults(matches); setUsedFallback(true);
        setAnswer(language === 'ar'
          ? matches.length ? `وجدت ${matches.length} فرص بكلمات البحث. المساعد غير متاح مؤقتًا، وهذه نتائج من الوظائف المنشورة.` : 'لم أجد فرصًا بهذه الكلمات. جرّب مهارة أو مدينة أخرى.'
          : matches.length ? `Found ${matches.length} opportunities by keyword. The concierge is temporarily unavailable; these results come from published roles.` : 'No roles matched these keywords. Try a different skill or city.');
      }
    } catch (caught) { setSearchError(errorMessage(caught)); }
    finally { setIsThinking(false); busy.current = false; }
  };
  return <SafeAreaView style={styles.safeArea} edges={['top']}><KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><View style={styles.content}><ScreenHeader eyebrow="BMOX CAREER INTELLIGENCE" title={language === 'ar' ? 'المساعد المهني' : 'Career concierge'} onBack={() => router.back()} />
    <View style={styles.hero}><View style={styles.orb}><Ionicons name="compass-outline" size={28} color={Colors.white} /></View><AppText variant="h1" tone="inverse">{language === 'ar' ? 'صف الوظيفة التي تريدها.' : 'Describe the job you want.'}</AppText><AppText variant="body" style={[styles.heroBody, isRtl && styles.rtl]}>{intro}</AppText><View style={styles.capabilities}><View style={styles.capability}><Ionicons name="location-outline" size={14} color="#AFC2FF" /><AppText variant="caption" style={styles.capabilityText}>Location</AppText></View><View style={styles.capability}><Ionicons name="options-outline" size={14} color="#AFC2FF" /><AppText variant="caption" style={styles.capabilityText}>Filters</AppText></View><View style={styles.capability}><Ionicons name="language-outline" size={14} color="#AFC2FF" /><AppText variant="caption" style={styles.capabilityText}>Arabic / English</AppText></View></View></View>
    <View style={styles.askCard}><TextInput value={message} onChangeText={setMessage} placeholder={language === 'ar' ? 'مثال: وظيفة تمريض في إربد أو تدريب محاسبة في عمان…' : 'Example: nursing in Irbid or an accounting internship in Amman…'} placeholderTextColor={Colors.textTertiary} style={[styles.input, isRtl && styles.rtl]} multiline textAlignVertical="top" /><AppButton label={isThinking ? 'Searching…' : language === 'ar' ? 'ابحث عن فرص' : 'Find opportunities'} icon={directionRtl ? 'arrow-back' : 'arrow-forward'} disabled={isThinking || !message.trim()} onPress={() => ask()} /></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.examples}>{EXAMPLES.map((example) => <Pressable key={example} onPress={() => { setMessage(example); void ask(example); }} style={styles.example}><AppText variant="caption" tone="secondary">{example}</AppText></Pressable>)}</ScrollView>
    {searchError ? <Notice message={searchError} onRetry={() => void ask()} busy={isThinking} /> : null}
    {answer ? <View style={styles.answer}><View style={styles.answerTop}><Ionicons name="compass-outline" size={18} color={Colors.accentText} /><AppText variant="bodyStrong">BMOX</AppText>{usedFallback ? <View style={styles.localBadge}><AppText variant="caption" tone="secondary">Keyword search</AppText></View> : null}</View><AppText variant="body" tone="secondary" style={isRtl && styles.rtl}>{answer}</AppText></View> : null}
    {results.length ? <View style={styles.results}><AppText variant="h3">{language === 'ar' ? 'أفضل النتائج' : 'Best results'}</AppText>{results.map((job) => <JobCard key={job.id} job={job} />)}</View> : null}
    <View style={styles.disclaimer}><Ionicons name="shield-outline" size={17} color={Colors.textTertiary} /><AppText variant="caption" tone="tertiary" style={styles.disclaimerCopy}>AI assists search and translation. It does not make hiring decisions; candidates remain in control.</AppText></View>
  </View></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

const useStyles = createThemedStyles(Colors => ({ safeArea: { flex: 1, backgroundColor: Colors.canvas }, keyboard: { flex: 1 }, scrollContent: { paddingHorizontal: Space.xl, paddingBottom: Space.huge }, content: { width: '100%', maxWidth: ContentWidth, alignSelf: 'center' }, hero: { marginTop: Space.xl, padding: Space.xxl, borderRadius: Radius.xl, backgroundColor: Colors.ink, gap: Space.md }, orb: { width: 58, height: 58, borderRadius: 29, backgroundColor: Colors.violet, alignItems: 'center', justifyContent: 'center' }, heroBody: { color: '#B8C2CF' }, capabilities: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm }, capability: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radius.pill, backgroundColor: 'rgba(255,255,255,0.08)', flexDirection: 'row', alignItems: 'center', gap: 5 }, capabilityText: { color: '#D7DFEA' }, askCard: { marginTop: Space.lg, padding: Space.lg, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, gap: Space.md }, input: { minHeight: 100, borderRadius: Radius.md, padding: Space.lg, backgroundColor: Colors.surfaceMuted, color: Colors.text, fontSize: 15 }, rtl: { textAlign: 'right', writingDirection: 'rtl' }, examples: { paddingVertical: Space.md, gap: Space.sm }, example: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.line, backgroundColor: Colors.surface }, answer: { padding: Space.xl, borderRadius: Radius.lg, backgroundColor: Colors.violetSoft, gap: Space.sm }, answerTop: { flexDirection: 'row', alignItems: 'center', gap: 6 }, localBadge: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: Colors.surface }, results: { marginTop: Space.xxl, gap: Space.md }, disclaimer: { marginTop: Space.xl, flexDirection: 'row', gap: Space.sm }, disclaimerCopy: { flex: 1 } }));
