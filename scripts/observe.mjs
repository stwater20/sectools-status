// Optional, explicit baseline observation. Never called from the public website.
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {sample} from '../monitor/worker.mjs';
const path='web/observation.json';
const cached=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{batches:[]};
const data={schema:1,batches:[]};
for(let i=0;i<5;i++){
  const t=await sample(i,cached.batches.find(b=>b.part===i),Math.floor(Date.now()/1000));
  if(process.argv.includes('--before-dns'))delete t.sites.status;
  data.batches.push(t);
  console.log('Checked',Object.keys(t.sites).length,'unavailable',Object.keys(t.sites).filter(id=>t.sites[id].state!=='up'),t.pipeline?.sources?.length||0);
}
if(data.batches.some(x=>x.pipeline&&!x.pipeline.reachable)||data.batches.flatMap(b=>Object.values(b.sites)).filter(s=>s.state==='up').length<70)throw Error('Observation incomplete');
writeFileSync(path,JSON.stringify(data)+'\n');
