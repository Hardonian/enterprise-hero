import { emit } from '../common/bus';
import { getToken } from '../../lib/tokenStore';

export async function jira_listProjects(tenant:string){
  const accessToken = await getToken('atlassian', tenant);
  if(!accessToken) throw new Error('No Atlassian token');
  const r = await fetch('https://api.atlassian.com/ex/jira/cloud/rest/api/3/project/search',{ headers:{ Authorization:`Bearer ${accessToken}` } } as any);
  const j = await r.json();
  const projects = j.values || j || [];
  for(const p of projects) await emit('atlassian','project', p);
  return projects;
}
