import { supabase } from '@/lib/supabase';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File } from 'expo-file-system';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadProfilePhoto(userId: string, asset: DocumentPickerAsset, previousPath?: string | null) {
  const file = asset.file ? null : new File(asset.uri);
  const size = asset.size ?? asset.file?.size ?? file?.size ?? 0;
  const mimeType = asset.mimeType ?? 'image/jpeg';
  if (!ALLOWED_TYPES.includes(mimeType)) throw new Error('Choose a JPG, PNG, or WebP image.');
  if (size <= 0) throw new Error('BMOX could not read this image.');
  if (size > 5 * 1024 * 1024) throw new Error('Profile photos must be 5 MB or smaller.');

  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const storagePath = `${userId}/profile-${Date.now()}.${extension}`;
  const bytes = asset.file ? await asset.file.arrayBuffer() : await file!.arrayBuffer();
  const { error: uploadError } = await supabase.storage.from('profile-avatars').upload(storagePath, bytes, { contentType: mimeType, upsert: false });
  if (uploadError) throw uploadError;

  const { error: profileError } = await supabase.from('profiles').update({ avatar_path: storagePath }).eq('id', userId);
  if (profileError) {
    await supabase.storage.from('profile-avatars').remove([storagePath]);
    throw profileError;
  }
  if (previousPath) await supabase.storage.from('profile-avatars').remove([previousPath]);
  return storagePath;
}

export function profilePhotoUrl(storagePath?: string | null) {
  if (!storagePath) return null;
  return supabase.storage.from('profile-avatars').getPublicUrl(storagePath).data.publicUrl;
}
