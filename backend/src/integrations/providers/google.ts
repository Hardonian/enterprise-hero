import { google } from 'googleapis';
import { getToken } from '../../lib/tokenStore';
import { emit } from '../common/bus';

export async function gdrive_listFiles(tenant:string, clientId:string, clientSecret:string, redirectUri:string){
  const tokens = await getToken('google', tenant);
  if(!tokens) throw new Error('No Google token');
  const oAuth2Client = new google.auth.OAuth2({ clientId, clientSecret, redirectUri });
  oAuth2Client.setCredentials({ access_token: tokens });
  const drive = google.drive({ version: 'v3', auth: oAuth2Client as any });
  const res = await drive.files.list({ pageSize: 20, fields: 'files(id,name,owners,modifiedTime)' });
  const files = res.data.files || [];
  for(const f of files) await emit('google','drive_file', f);
  return files;
}
