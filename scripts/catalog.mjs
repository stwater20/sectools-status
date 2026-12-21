import {readFileSync,writeFileSync} from 'node:fs';
const services=[], categories=[];
let group;
for (const line of readFileSync('catalog.tsv','utf8').trim().split('\n')){
  const [id,...title]=line.split(' ');
  if(!title.length){group=id;categories.push(group);continue}
  if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)||services.some(x=>x.id===id)||!group)throw Error('Invalid service '+id);
  services.push({id,name:title.join(' '),group});
}
if(services.length>180)throw Error('Review cron batch sizes');
writeFileSync('web/catalog.js','window.catalog = '+JSON.stringify({services,categories},null,1)+';\n');
const p='monitor/worker.mjs';
const source=readFileSync(p,'utf8').replace(/^const SITES = .*;$/m,"const SITES = '"+services.map(x=>x.id).join(' ')+"'.split(' ');");
writeFileSync(p,source);
