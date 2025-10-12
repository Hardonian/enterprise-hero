import { exchangeClientCreds, storeAccessToken } from '../common/oauth';
import { emit } from '../common/bus';

export async function sap_auth_clientCreds(tokenUrl:string, clientId:string, clientSecret:string, scope?:string){
  const t = await exchangeClientCreds({ tokenUrl, clientId, clientSecret, scope });
  await storeAccessToken('sap','default', t);
  return true;
}
export async function sap_get(path:string, baseUrl:string, token:string){
  const r = await fetch(`${baseUrl.replace(/\/$/,'')}${path}`,{ headers:{ Authorization:`Bearer ${token}` } } as any);
  const j = await r.json(); await emit('sap','response', { path, j }); return j;
}
