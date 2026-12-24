import { PlatformField } from '@/components/PlatformUi';
export function DateTimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
 return <PlatformField label={label} value={value} onChangeText={onChange} placeholder="2026-10-20T14:00" autoCapitalize="none" />;
}
