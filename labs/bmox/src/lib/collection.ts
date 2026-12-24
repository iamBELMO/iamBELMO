/** Store IDs only; project access and visibility are always resolved by the server. */
export const collectionKey = (userId: string) => `bmox:gallery-collection:v1:${userId}`;
export function decodeCollection(raw: string | null): string[] {
  try { const value: unknown = JSON.parse(raw || '[]'); return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))].slice(0, 100) : []; } catch { return []; }
}
export function toggleCollection(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter(item => item !== id);
  return [id, ...ids].slice(0, 100);
}
