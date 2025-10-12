import crypto from 'crypto';
import { URLSearchParams } from 'url';
import { putToken } from '../../lib/tokenStore';

export function pkce(){
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}
export async function exchangeAuthCode(opts:{
  tokenUrl:string, clientId:string, clientSecret?:string, code:string, redirectUri:string, codeVerifier?:string
}): Promise<any> {
  const params = new URLSearchParams({
    grant_type:'authorization_code',
    client_id:opts.clientId,
    code:opts.code,
    redirect_uri:opts.redirectUri
  });
  if (opts.clientSecret) params.set('client_secret', opts.clientSecret);
  if (opts.codeVerifier) params.set('code_verifier', opts.codeVerifier);
  const r = await fetch(opts.tokenUrl,{ method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:params as any } as any);
  return await r.json();
}
export async function exchangeClientCreds(opts:{ tokenUrl:string, clientId:string, clientSecret:string, scope?:string }){
  const params = new URLSearchParams({ grant_type:'client_credentials', client_id:opts.clientId, client_secret:opts.clientSecret });
  if (opts.scope) params.set('scope', opts.scope);
  const r = await fetch(opts.tokenUrl,{ method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:params as any } as any);
  return await r.json();
}
export async function storeAccessToken(provider:string, tenant:string, tokenResponse:any){
  const token = tokenResponse.access_token || tokenResponse.accessToken;
  if (token) await putToken(provider, tenant, token);
  return Boolean(token);
}
