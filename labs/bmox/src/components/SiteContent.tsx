import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { CareerCard } from '@/components/CareerUi';
import { AppText } from '@/components/Typography';
import { AppButton } from '@/components/Buttons';
import { supabase } from '@/lib/supabase';
import { safeWebUrl } from '@/lib/workspace';

export function SiteContent({ section = 'announcement' }: { section?: string }) {
  const [value, setValue] = useState<{ title?: string; body?: string; url?: string }>({});
  useEffect(() => { let active = true;
    void supabase.rpc('read_site_content').then(({ data, error }) => { if (active && !error) setValue(data?.[section] ?? {}); });
    return () => { active = false; };
  }, [section]);
  if (!value.title && !value.body) return null;
  const url = safeWebUrl(value.url ?? '');
  return <CareerCard title={value.title}><AppText>{value.body}</AppText>{url ? <AppButton label="Learn more" variant="outline" onPress={() => void Linking.openURL(url)} /> : null}</CareerCard>;
}
