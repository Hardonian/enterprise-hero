import jsforce from 'jsforce';
import { getToken } from '../../lib/tokenStore';
import { emit } from '../common/bus';

export async function sf_listAccounts(instanceUrl:string, tenant:string){
  const accessToken = await getToken('salesforce', tenant);
  if(!accessToken) throw new Error('No Salesforce token');
  const conn = new jsforce.Connection({ instanceUrl, accessToken });
  const recs = await conn.query('SELECT Id, Name FROM Account LIMIT 50');
  for(const r of recs.records) await emit('salesforce','account', r);
  return recs.records;
}
