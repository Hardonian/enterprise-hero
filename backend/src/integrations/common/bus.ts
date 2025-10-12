import { promises as fs } from 'fs';
import { resolve } from 'path';
import { busCounter } from '../../lib/metrics';

const DIR = resolve(process.cwd(),'events');
export async function emit(provider:string, type:string, payload:any){
  await fs.mkdir(DIR,{recursive:true});
  const line = JSON.stringify({ ts:new Date().toISOString(), provider, type, payload })+'\n';
  await fs.appendFile(resolve(DIR, `${provider}.jsonl`), line);
  busCounter.inc({ provider, type });
}
