import type { TextStyle } from 'react-native';
import { Input, Chip, ListRow, Empty, Header } from '@/design/Primitives';
export const ScreenHeader = Header;
export const OptionChip = Chip;
export function PlatformField(props: React.ComponentProps<typeof Input> & { style?: TextStyle }) { return <Input {...props} />; }
export function NavigationRow({ subtitle, ...props }: Omit<React.ComponentProps<typeof ListRow>, 'description'> & { subtitle?: string }) { return <ListRow {...props} description={subtitle} last />; }
export const EmptyState = Empty;
