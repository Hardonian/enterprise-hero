import { emit } from '../common/bus';
import { getToken } from '../../lib/tokenStore';

export async function ms_listUsers(tenant:string){
  const accessToken = await getToken('msgraph', tenant);
  if(!accessToken) throw new Error('No Microsoft Graph token');
  const r = await fetch('https://graph.microsoft.com/v1.0/users',{ headers:{ Authorization:`Bearer ${accessToken}` } } as any);
  const j = await r.json();
  const users = j.value || [];
  for(const u of users) await emit('msgraph','user', u);
  return users;
}
