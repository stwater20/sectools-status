import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

import Monitor from '../web/logic.js';
execFileSync('python3', ['scripts/build.py']);

// Validate the deployed document, including artwork generated only at build time.
test('the Taipei panorama is local, accessible, and retains script integrity', () => {

  const html = readFileSync('_site/index.html','utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(ids.length,new Set(ids).size,'SVG IDs must be unique across the page');
  const scene = html.match(/<svg class="skyline"[\s\S]*?<\/svg>/)?.[0];
  assert.ok(scene);
  assert.doesNotMatch(scene,/<script|<image|<foreignObject|(?:src|href)="(?!#)|url\((?!#)/i);
  for (const [,id] of scene.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) assert.ok(ids.includes(id),id);
  assert.match(html,/class="postcard still"/);
  assert.match(html,/aria-controls="city"/);
  assert.match(html,/id="city" aria-labelledby="cityName"/);
  const scripts = [...html.matchAll(/<script [^>]*integrity="(sha256-[^"]+)" src="\.\/([\w.]+)\?v=([a-f\d]+)"/g)];
  assert.deepEqual(scripts.map(m=>m[2]),['catalog.js','logic.js','incident.js','app.js','weather.js','city.js']);
  for (const [,pin,name,version] of scripts) {
    const digest = createHash('sha256').update(readFileSync('_site/'+name)).digest();
    assert.equal(pin,'sha256-'+digest.toString('base64'));
    assert.equal(version,digest.toString('hex').slice(0,12));
    assert.ok(html.includes("'"+pin+"'"));
  }
});

test('every sitemap entry is a distinct static document with working navigation and schema',()=>{
  const paths=['/','/feeds/','/incidents/','/guide/'];
  const origin='https://status.sectools.tw';
  const sitemap=readFileSync('_site/sitemap.xml','utf8');
  const urls=Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m=>m[1]);
  assert.deepEqual(urls,paths.map(path=>origin+path));
  const titles=new Set(), descriptions=new Set();
  for(const path of paths){
    const html=readFileSync('_site'+path+'index.html','utf8');
    assert.equal(html.match(/<h1\b/g).length,1);
    const title=html.match(/<title>([^<]+)<\/title>/)[1];
    const description=html.match(/name="description" content="([^"]+)"/)[1];
    titles.add(title);descriptions.add(description);
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'));
    assert.ok(html.includes('property="og:url" content="'+origin+path+'"'));
    assert.ok(html.includes('property="og:image" content="'+origin+'/taipei.png"'));
    const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph'];
    assert.equal(graph[1].url,origin+path);
    assert.equal(graph[1].name,title);
    assert.equal(graph[1].description,description);
    if(path!=='/')assert.equal(graph[2].itemListElement[1].item,origin+path);
    for(const href of paths)assert.ok(html.includes('href="'+href+'" '+(href===path?'aria-current="page" ':'')+'data-nav'));
    for(const [,href] of html.matchAll(/(?:src|href)="([.\/][^"]+?\.(?:js|css|svg))[^"]*"/g)){
      const url=new URL(href,origin+path);
      assert.ok(readFileSync('_site'+url.pathname).length);
    }
    assert.doesNotMatch(html,/<!-- (?:view|heading|description|content|metadata) -->/);
    if(path==='/guide/'){
      const names=JSON.parse(readFileSync('web/catalog.js','utf8').split(' = ')[1].trim().slice(0,-1)).services;
      for(const site of names)assert.ok(html.includes('href="/#site/'+site.id+'"'));
    }
  }
  assert.equal(titles.size,4);assert.equal(descriptions.size,4);
  const png=readFileSync('_site/taipei.png');
  assert.equal(png.readUInt32BE(16),1200);
  assert.equal(png.readUInt32BE(20),630);
});
test('service search matches URLs by hostname, text by terms and Taiwanese variants',()=>{
  const sites=[{id:'root',name:'SecTools 主站',group:'網站'},{id:'train',name:'台鐵',group:'交通'},{id:'tools',name:'工具箱',group:'服務'}];
  for(const term of ['TRAIN.sectools.tw/a#local','https://train.sectools.tw:443/?q=ignore','臺鐵 交通']){
    assert.deepEqual(Monitor.matchSites(sites,term),[sites[1]]);
  }
  assert.deepEqual(Monitor.matchSites(sites,'https://sectools.tw/'),[sites[0]]);
  assert.deepEqual(Monitor.matchSites(sites,'https://train.sectools.tw.example.com/'),[]);
  assert.deepEqual(Monitor.matchSites(sites,'https://'),[]);
  assert.deepEqual(Monitor.matchSites(sites,''),sites);
});

test('each landmark has an SVG target, an accessible control and a matching illustration',()=>{
  const html=readFileSync('_site/index.html','utf8');
  for (const key of ['tower','wheel','bridge','ferry']) {
    assert.ok(html.includes('data-spot="'+key+'"'));
    assert.ok(html.includes('<button type="button" data-place="'+key+'"'));
    assert.ok(html.includes('class="gift gift-'+key+'"'));
  }
  for(const key of ['live','clear','cloudy','overcast','fog','drizzle','rain','downpour','storm']){
    assert.ok(html.includes('<option value="'+key+'"'));
  }
  assert.ok(html.includes('class="polar"'));
  assert.ok(html.includes('https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0003-001.json;'));
  assert.ok(!html.includes('https://*.amazonaws.com'));
});
