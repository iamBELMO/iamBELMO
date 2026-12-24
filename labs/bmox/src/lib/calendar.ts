export function interviewICS(item: { id: string; title: string; starts_at: string; duration_minutes: number; location_text: string | null }) {
 const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
 const date = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
 const start = new Date(item.starts_at); if (!Number.isFinite(start.getTime())) throw new Error('Invalid interview time');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BMOX//Interview//EN','BEGIN:VEVENT',`UID:${escape(item.id)}@bmox.expo.app`,`DTSTAMP:${date(new Date())}`,`DTSTART:${date(start)}`,`DTEND:${date(new Date(start.getTime() + item.duration_minutes * 60000))}`,`SUMMARY:${escape(item.title)}`,`LOCATION:${escape(item.location_text ?? '')}`,'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Interview reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
