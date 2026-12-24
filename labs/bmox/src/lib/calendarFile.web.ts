export async function saveCalendar(content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'bmox-interview.ics'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
