import { emit } from '../common/bus';
import { getToken } from '../../lib/tokenStore';

export async function meta_me(tenant:string){
  const token = await getToken('meta', tenant); if(!token) throw new Error('No Meta token');
  const r = await fetch('https://graph.facebook.com/v20.0/me?fields=id,name',{ headers:{ Authorization:`Bearer ${token}` } } as any);
  const j = await r.json(); await emit('meta','me', j); return j;
}
