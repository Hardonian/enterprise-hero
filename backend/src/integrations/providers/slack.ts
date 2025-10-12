import { WebClient } from '@slack/web-api';
import { emit } from '../common/bus';

export async function slack_listChannels(botToken:string){
  const client = new WebClient(botToken);
  const res = await client.conversations.list({ limit: 50 });
  const chans = (res.channels || []);
  for(const c of chans) await emit('slack','channel', c);
  return chans;
}
