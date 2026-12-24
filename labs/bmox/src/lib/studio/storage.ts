import { supabase } from "@/lib/supabase";
import { parseDocument, type StudioDocument } from "./content";
export type Workspace = {
  id: string;
  scope: string;
  version: number;
  document: StudioDocument;
  updated_at: string;
};
export async function loadWorkspace(
  userId: string,
  scope: string,
): Promise<Workspace | null> {
  const { data, error } = await supabase
    .from("preparation_workspaces")
    .select("id,scope,version,document,updated_at")
    .eq("user_id", userId)
    .eq("scope", scope)
    .maybeSingle();
  if (error) throw error;
  return data ? { ...data, document: parseDocument(data.document) } : null;
}
export async function saveWorkspace(
  scope: string,
  document: StudioDocument,
  version: number,
): Promise<Workspace> {
  const { data, error } = await supabase.rpc("save_preparation", {
    p_scope: scope,
    p_document: document,
    p_version: version,
  });
  if (error) throw error;
  return { ...data, document: parseDocument(data.document) };
}
export const draftKey = (user: string, scope: string) =>
  `bmox:studio:v1:${user}:${scope}`;
export function writeDraft(
  user: string,
  scope: string,
  document: StudioDocument,
  version: number,
) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(
      draftKey(user, scope),
      JSON.stringify({ document, version }),
    );
    return true;
  } catch {
    return false;
  }
}
export function readDraft(
  user: string,
  scope: string,
): { document: StudioDocument; version: number } | null {
  try {
    const text = globalThis.localStorage?.getItem(draftKey(user, scope));
    if (!text) return null;
    const value = JSON.parse(text);
    return Number.isInteger(value.version) && value.version >= 0
      ? { document: parseDocument(value.document), version: value.version }
      : null;
  } catch {
    return null;
  }
}
export function clearDraft(user: string, scope: string) {
  try {
    globalThis.localStorage?.removeItem(draftKey(user, scope));
  } catch {}
}
