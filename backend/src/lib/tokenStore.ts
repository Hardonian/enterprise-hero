import { promises as fs } from 'fs';
import { resolve } from 'path';
import crypto from 'crypto';

const STORE = resolve(process.cwd(), 'data', 'tokens.enc');
const KEY = crypto.createHash('sha256').update(process.env.SESSION_COOKIE_SECRET || 'insecure').digest();

async function readRaw(){ try{ return await fs.readFile(STORE);}catch{ return null; } }
async function writeRaw(buf:Buffer){ await fs.mkdir(resolve(process.cwd(),'data'),{recursive:true}); await fs.writeFile(STORE,buf); }

export async function getAll(): Promise<Record<string,Record<string,string>>> {
  const raw = await readRaw(); if(!raw) return {};
  const iv=raw.subarray(0,12),tag=raw.subarray(12,28),enc=raw.subarray(28);
  const d=crypto.createDecipheriv('aes-256-gcm',KEY,iv); d.setAuthTag(tag);
  try{ return JSON.parse(Buffer.concat([d.update(enc),d.final()]).toString('utf8')); }catch{ return {}; }
}
export async function saveAll(map: Record<string,Record<string,string>>){
  const iv=crypto.randomBytes(12);
  const c=crypto.createCipheriv('aes-256-gcm',KEY,iv);
  const enc=Buffer.concat([c.update(JSON.stringify(map)),c.final()]);
  const tag=c.getAuthTag();
  await writeRaw(Buffer.concat([iv,tag,enc]));
}
export async function getToken(provider:string, tenant:string):Promise<string|null>{
  const map=await getAll(); return map[provider]?.[tenant] || null;
}
export async function putToken(provider:string, tenant:string, token:string){
  const map=await getAll(); map[provider]=map[provider]||{}; map[provider]![tenant]=token; await saveAll(map);
}
