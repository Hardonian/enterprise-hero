import { exchangeClientCreds, storeAccessToken } from '../common/oauth';
import { emit } from '../common/bus';

export async function oracle_auth_clientCreds(tokenUrl:string, clientId:string, clientSecret:string, scope?:string){
  const t = await exchangeClientCreds({ tokenUrl, clientId, clientSecret, scope });
  await storeAccessToken('oracle','default', t);
  return true;
}
export async function oracle_get(path:string, baseUrl:string, token:string){
  const r = await fetch(`${baseUrl.replace(/\/$/,'')}${path}`,{ headers:{ Authorization:`Bearer ${token}` } } as any);
  const j = await r.json(); await emit('oracle','response', { path, j }); return j;
}
