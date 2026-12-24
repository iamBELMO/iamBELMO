import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/Buttons';
import { PlatformField } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { CareerCard } from '@/components/CareerUi';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { errorMessage } from '@/lib/production';

export function AdminSecurity() {
  const { user } = useAuth();
  const { language } = usePreferences();
  const ar = language === 'ar';
  const [factor, setFactor] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    setSecret(''); setCode(''); setFactor(''); setVerified(false);
    void Promise.all([supabase.auth.mfa.listFactors(), supabase.auth.mfa.getAuthenticatorAssuranceLevel()]).then(([f, a]) => {
      if (!active) return;
      if (f.error || a.error) { setError(errorMessage(f.error || a.error)); return; }
      setFactor(f.data.totp.find(item => item.status === 'verified')?.id ?? '');
      setVerified(a.data.currentLevel === 'aal2');
    });
    return () => { active = false; };
  }, [user?.id]);
  async function submit() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      if (!factor) {
        const { data, error: caught } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'BMOX', friendlyName: `BMOX ${Date.now()}` });
        if (caught) throw caught;
        setFactor(data.id); setSecret(data.totp.secret);
      } else {
        const { error: caught } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code: code.trim() });
        if (caught) throw caught;
        setVerified(true); setSecret(''); setCode('');
      }
    } catch (caught) { setError(errorMessage(caught)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <CareerCard title={ar ? 'أمان الإدارة' : 'Administrator security'}>
    <AppText selectable>{user?.email}</AppText>
    <AppText tone="secondary">{verified ? (ar ? 'تم التحقق بخطوتين لهذه الجلسة.' : 'Two-step verification is active for this session.') : (ar ? 'القرارات الإدارية تحتاج رمزًا من تطبيق المصادقة. الخادم يتحقق منه عند كل عملية.' : 'Administrative decisions require an authenticator code, enforced by the server.')}</AppText>
    {!verified ? <View style={{ gap: 12 }}>
      {secret ? <><AppText>{ar ? 'أضف المفتاح التالي في تطبيق المصادقة كحساب TOTP، ثم أدخل الرمز. لا تشارك المفتاح.' : 'Add this setup key to your authenticator as a TOTP account, then enter its code. Keep the key private.'}</AppText><AppText selectable>{secret}</AppText></> : null}
      {factor ? <PlatformField label={ar ? 'رمز المصادقة' : 'Authenticator code'} placeholder="000000" value={code} onChangeText={value => setCode(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" /> : null}
      <AppButton label={factor ? (ar ? 'تحقق' : 'Verify code') : (ar ? 'إعداد المصادقة' : 'Set up authenticator')} disabled={busy || (!!factor && code.length !== 6)} onPress={() => void submit()} />
    </View> : null}
    {error ? <AppText>{error}</AppText> : null}
  </CareerCard>;
}
