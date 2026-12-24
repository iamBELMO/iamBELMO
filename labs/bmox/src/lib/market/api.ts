import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/production';
import { adminError } from '@/lib/platformAdmin';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import type { MarketFile } from './types';
export async function marketRpc<T>(name:string,args:Record<string,unknown>={}):Promise<T> {
 const {data,error}=await supabase.rpc(name,args);if(error)throw error;return data as T;
}
export function marketError(error: unknown, ar: boolean) {
 const code=error&&typeof error==='object'&&'code' in error?String(error.code):'';
 if(code==='PT409')return ar?'البيانات تغيّرت. حدّث الصفحة وراجعها قبل المحاولة.':'This record changed. Refresh and review it before trying again.';
 if(code==='23505')return ar?'هذا الطلب موجود بالفعل. افتح طلبات المشاريع قبل إعادة الإرسال.':'This item already exists. Check your project requests before submitting again.';
 if(code==='PT423')return ar?'نشاط الحساب مقيّد مؤقتًا. افتح مراجعة الحساب في الإعدادات.':'Account activity is restricted. Open Account review in Settings.';
 if(['23514','23502','23503','22P02','22003'].includes(code))return ar?'راجع الحقول المطلوبة وطول النصوص والأرقام، ثم احفظ من جديد.':'Check required fields, text lengths and numeric values before saving.';
 if(code==='P0001'&&error&&typeof error==='object'&&'message' in error)return String(error.message);
 return adminError(error,ar)||errorMessage(error);
}
export function marketId() {
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 const bytes=new Uint8Array(16);
 if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);
 else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export async function uploadMarketFile(kind:'preview'|'delivery',userId:string,parentId:string,asset:DocumentPickerAsset):Promise<MarketFile> {
 const native=Platform.OS==='web'?null:new File(asset.uri);
 const size=asset.size??asset.file?.size??native?.size??0;
 const type=asset.mimeType??asset.file?.type??'';
 const extension:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/zip':'zip','application/x-zip-compressed':'zip','application/pdf':'pdf','text/plain':'txt'};
 if(!extension[type]||(kind==='preview'&&!type.startsWith('image/')))throw new Error('Choose JPG, PNG or WebP for previews. Delivery also supports ZIP, PDF and TXT.');
 if(size<=0||size>(kind==='preview'?5:25)*1024*1024)throw new Error(kind==='preview'?'Preview limit: 5 MB.':'Delivery file limit: 25 MB.');
 const bytes=asset.file?await asset.file.arrayBuffer():await native!.arrayBuffer();
 const path=`${userId}/${parentId}/${marketId()}.${extension[type]}`;
 const {error}=await supabase.storage.from(kind==='preview'?'market-previews':'market-deliveries').upload(path,bytes,{contentType:type,upsert:false});if(error)throw error;
 return {path,name:asset.name.slice(0,180)};
}
export async function marketFileUrl(bucket:'market-previews'|'market-deliveries',path:string,download?:string) {
 const {data,error}=await supabase.storage.from(bucket).createSignedUrl(path,120,download?{download}:undefined);if(error)throw error;return data.signedUrl;
}
