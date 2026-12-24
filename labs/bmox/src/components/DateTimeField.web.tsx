import { useDesignTheme } from '@/design/useDesignTheme';

export function DateTimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { colors: Colors } = useDesignTheme();

 return <label style={{ display: 'grid', gap: 10, color: Colors.text, fontSize: 14 }}>{label}<input aria-label={label} type="datetime-local" value={value} onChange={e=>onChange(e.target.value)} style={{ minHeight: 48, minWidth: 0, width:'100%',boxSizing:'border-box',padding:12,borderRadius:12,border:`1px solid ${Colors.lineStrong}`,background:Colors.surface,color:Colors.text }} /></label>;
}
