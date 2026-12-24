import { createThemedStyles, useDesignTheme } from '@/design/useDesignTheme';
import { AppButton } from '@/components/Buttons';
import { SearchField } from '@/components/Experience';
import { OptionChip } from '@/components/PlatformUi';
import { AppText } from '@/components/Typography';
import { Radius } from '@/constants/theme';
import { CAREER_FIELDS, specializationBySlug } from '@/data/platform';
import { findSpecializations } from '@/lib/academic';
import { usePreferences } from '@/providers/PreferencesProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

type Props = {
  selected: string[];
  onToggle: (slug: string) => void;
  field?: string;
  onFieldChange?: (slug: string) => void;
};

/** No preselected technology track. Search spans both languages and every field. */
export function SpecializationPicker({ selected, onToggle, field: controlledField, onFieldChange }: Props) {
  const s = useS();
  const { colors: Colors } = useDesignTheme();

  const { language, isRtl } = usePreferences();
  const [localField, setLocalField] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(30);
  const field = controlledField ?? localField;
  const matches = useMemo(() => findSpecializations(query, field), [query, field]);
  const chooseField = (slug: string) => {
    setLocalField(slug); onFieldChange?.(slug); setQuery(''); setLimit(30);
  };
  return <View style={s.container}>
    {selected.length > 0 && <View style={[s.selected, isRtl && s.rtl]}>
      {selected.map((slug) => {
        const item = specializationBySlug(slug);
        return <OptionChip key={slug} label={`${language === 'ar' ? item?.nameAr ?? slug : item?.name ?? slug} ×`} selected onPress={() => onToggle(slug)} />;
      })}
    </View>}
    <SearchField value={query} placeholder={language === 'ar' ? 'ابحث عن تخصص بالعربي أو الإنجليزي' : 'Search a discipline in Arabic or English'} onChange={(value) => { setQuery(value); setLimit(30); }} />
    <View style={[s.fields, isRtl && s.rtl]}>
      <OptionChip label="All disciplines" selected={!field} onPress={() => chooseField('')} />
      {CAREER_FIELDS.map((item) => <OptionChip key={item.slug} label={language === 'ar' ? item.nameAr : item.name} selected={field === item.slug} onPress={() => chooseField(item.slug)} />)}
    </View>
    {!field && !query.trim() ? <AppText variant="caption" tone="secondary">Choose a field above, or search by specialization. No field is selected automatically.</AppText> : <>
      <View style={s.results}>
        {matches.slice(0, limit).map((item) => {
          const checked = selected.includes(item.slug);
          return <Pressable key={item.slug} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={language === 'ar' ? item.nameAr : item.name} onPress={() => onToggle(item.slug)} style={[s.row, isRtl && s.rtl, checked && s.checked]}>
            <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={Colors.accentText} />
            <View style={s.copy}><AppText variant="bodyStrong">{language === 'ar' ? item.nameAr : item.name}</AppText><AppText variant="caption" tone="secondary">{language === 'ar' ? item.name : item.nameAr}</AppText><AppText variant="caption" tone="tertiary">{language === 'ar' ? item.fieldNameAr : item.fieldName}</AppText></View>
          </Pressable>;
        })}
      </View>
      {matches.length === 0 && <AppText variant="caption" tone="secondary">No matching discipline. Clear your search or choose another field.</AppText>}
      {matches.length > limit && <AppButton variant="outline" label="Show more disciplines" onPress={() => setLimit((value) => value + 30)} />}
    </>}
    <AppText variant="caption" tone="secondary">Different degree name? Choose the closest field and its Other option. Write the exact degree name in your education profile or the role requirements.</AppText>
  </View>;
}
const useS = createThemedStyles(Colors => ({
  container: { gap: 14 }, fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selected: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, results: { gap: 6 },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: Colors.line, borderRadius: Radius.md, backgroundColor: Colors.surface },
  checked: { borderColor: Colors.accentText, backgroundColor: Colors.violetSoft }, copy: { flex: 1, gap: 2 }, rtl: { flexDirection: 'row-reverse' },
}));
