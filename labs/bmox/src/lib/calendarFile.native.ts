import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export async function saveCalendar(content: string) {
 if (!await Sharing.isAvailableAsync()) throw new Error('Calendar file sharing is not available on this device.');
 const file = new File(Paths.cache, `bmox-interview-${Date.now()}.ics`);
 try { file.create(); file.write(content); await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', UTI: 'public.calendar-event' }); }
 finally { if (file.exists) file.delete(); }
}
