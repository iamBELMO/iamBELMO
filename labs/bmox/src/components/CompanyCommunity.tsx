import { useEffect, useState } from 'react';
import { CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';

export function CompanyCommunity({ id, manager }: { id: string; manager: boolean }) {
  const { user } = useAuth(); const { language } = usePreferences(); const ar = language === 'ar';
  const [following, setFollowing] = useState(false); const [ready, setReady] = useState(false);
  const [culture, setCulture] = useState({ about_team: '', working_style: '', benefits: '' });
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { let active = true; setReady(false); setFollowing(false);
    if (!user) return;
    void Promise.all([supabase.from('company_follows').select('company_id').eq('company_id', id).eq('user_id', user.id).maybeSingle(), supabase.from('company_culture').select('about_team,working_style,benefits').eq('company_id', id).maybeSingle()]).then(([f, c]) => {
      if (!active) return;
      if (f.error || c.error) { setError(errorMessage(f.error || c.error)); return; }
      setFollowing(!!f.data); setCulture(c.data ?? { about_team: '', working_style: '', benefits: '' }); setReady(true);
    }); return () => { active = false; };
  }, [id, user]);
  async function changeFollow() {
    if (!user || busy) return; setBusy(true); setError('');
    const result = following ? await supabase.from('company_follows').delete().eq('user_id', user.id).eq('company_id', id) : await supabase.from('company_follows').upsert({ user_id: user.id, company_id: id }, { onConflict: 'user_id,company_id', ignoreDuplicates: true });
    if (result.error) setError(errorMessage(result.error)); else setFollowing(!following); setBusy(false);
  }
  async function save() { setBusy(true); setError('');
    const { error: caught } = await supabase.from('company_culture').upsert({ company_id: id, ...culture });
    setError(caught ? errorMessage(caught) : ar ? 'تم الحفظ.' : 'Saved.'); setBusy(false);
  }
  return <CareerCard title={ar ? 'داخل الشركة' : 'Inside the company'}>
    <AppButton label={following ? (ar ? 'إلغاء المتابعة' : 'Unfollow company') : (ar ? 'متابعة الشركة' : 'Follow company')} disabled={!ready || busy} variant="outline" onPress={() => void changeFollow()} />
    <AppText tone="secondary">{ar ? 'فرص الشركة الجديدة تظهر ضمن تنبيهاتك، حسب إعدادات الإشعارات والبريد.' : 'New opportunities appear in your notifications, respecting your notification and email preferences.'}</AppText>
    {(['about_team', 'working_style', 'benefits'] as const).map((key, i) => {
      const title = ar ? ['الفريق', 'أسلوب العمل', 'المزايا'][i] : ['The team', 'How we work', 'Benefits'][i];
      return manager ? <PlatformField key={key} label={title} placeholder="" value={culture[key]} multiline onChangeText={v => setCulture({ ...culture, [key]: v.slice(0, key === 'benefits' ? 2000 : 3000) })} /> : culture[key] ? <CareerCard key={key} title={title}><AppText>{culture[key]}</AppText></CareerCard> : null;
    })}
    {manager ? <AppButton label={ar ? 'حفظ صفحة الشركة' : 'Save company profile'} disabled={busy || !ready} onPress={() => void save()} /> : null}
    {error ? <AppText accessibilityRole="alert">{error}</AppText> : null}
  </CareerCard>;
}
