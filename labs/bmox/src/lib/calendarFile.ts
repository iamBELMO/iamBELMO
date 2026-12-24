import { Share } from 'react-native';
export async function saveCalendar(content: string) { await Share.share({ message: content, title: 'BMOX interview calendar' }); }
