import {db,enabled} from '../lib/db.ts';
import {deliverPush,pushKeys} from '../lib/push.ts';
import {runResearch} from '../lib/research.ts';
export const config={schedule:'*/5 * * * *'};
export default async function(){if(!enabled())return new Response('Research disabled');const client=db();const due=await client.rpc('enqueue_due');if(due.error)throw new Error('queue_due_failed');const claims=await Promise.all([client.rpc('claim_research'),client.rpc('claim_research')]);if(claims.some(c=>c.error))throw new Error('claim_failed');const jobs=claims.flatMap(c=>c.data||[]);const results=await Promise.allSettled(jobs.map(job=>runResearch(client,job)));try{await pushKeys(client,true);await deliverPush(client)}catch{console.error('push_worker_unavailable')}if(results.some(r=>r.status==='rejected'))throw new Error('research_finish_failed');return new Response('Processed '+jobs.length)}
