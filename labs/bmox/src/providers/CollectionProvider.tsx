import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useAuth } from './AuthProvider';
import { usePreferences } from './PreferencesProvider';
import { collectionKey, decodeCollection, toggleCollection } from '@/lib/collection';
import { useToast } from '@/design/Overlays';
const Context = createContext<{ ids: string[]; toggle: (id: string) => void }>({ ids: [], toggle: () => undefined });
export function CollectionProvider({ children }: PropsWithChildren) {
  const { user } = useAuth(); const id = user?.id; const { language } = usePreferences(); const toast = useToast();
  const [stored, setStored] = useState<{ owner?: string; ids: string[] }>({ ids: [] });
  useEffect(() => { let ids: string[] = []; try { if (id) ids = decodeCollection(globalThis.localStorage?.getItem(collectionKey(id)) ?? null); } catch {} setStored({ owner: id, ids }); }, [id]);
  const ids = useMemo(() => stored.owner === id && id ? stored.ids : [], [stored, id]);
  const toggle = useCallback((projectId: string) => {
    if (!id) return;
    const next = toggleCollection(ids, projectId);
    try {
      if (!globalThis.localStorage) throw new Error('Storage unavailable');
      globalThis.localStorage.setItem(collectionKey(id), JSON.stringify(next));
      setStored({ owner: id, ids: next });
    } catch { toast.show(language === 'ar' ? 'تعذّر حفظ المجموعة على هذا الجهاز. تحقق من إعدادات التخزين.' : 'Could not save the collection on this device. Check storage settings.', 'error'); }
  }, [id, ids, language, toast]);
  return <Context.Provider value={{ ids, toggle }}>{children}</Context.Provider>;
}
export const useCollection = () => useContext(Context);
