import {readFileSync,writeFileSync} from 'node:fs';
const services=[], categories=[], parts=[];
let group;
for(const line of readFileSync('catalog.tsv','utf8').trim().split('\n')){
  if(!line.includes('\t')){
    if(!line||categories.includes(line))throw Error('Missing or duplicated category');
    group=line;categories.push(group);continue;
  }
  const [id,part,name,extra]=line.split('\t');
  if(!/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)||services.some(x=>x.id===id)||!group||!name||extra!==undefined||!/^[0-4]$/.test(part))throw Error('Invalid service '+id);
  parts.push(part);
  services.push({id,name,group});
}
for(let n=0;n<5;n++){
  const count=parts.filter(part=>Number(part)===n).length;
  if(!count||count>36)throw Error('Review cron batch size '+n);
}
writeFileSync('web/catalog.js','window.catalog = '+JSON.stringify({services,categories},null,1)+';\n');
const p='monitor/worker.mjs';
const source=readFileSync(p,'utf8')
  .replace(/^const SITES = .*;$/m,"const SITES = '"+services.map(x=>x.id).join(' ')+"'.split(' ');")
  .replace(/^const PARTS = .*;$/m,"const PARTS = '"+parts.join('')+"';");
writeFileSync(p,source);
