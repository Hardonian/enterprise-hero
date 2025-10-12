import { emit } from '../common/bus';
import { getToken } from '../../lib/tokenStore';

export async function tiktok_user(tenant:string){
  const token = await getToken('tiktok', tenant); if(!token) throw new Error('No TikTok token');
  const r = await fetch('https://business-api.tiktok.com/open_api/v1.3/user/info/',{ headers:{ Authorization:`Bearer ${token}` } } as any);
  const j = await r.json(); await emit('tiktok','user', j); return j;
}
