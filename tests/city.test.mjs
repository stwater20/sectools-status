import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

// Validate the deployed document, including artwork generated only at build time.
test('the Taipei panorama is local, accessible, and retains script integrity', () => {
  execFileSync('python3', ['scripts/build.py']);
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
  assert.deepEqual(scripts.map(m=>m[2]),['catalog.js','logic.js','app.js','city.js']);
  for (const [,pin,name,version] of scripts) {
    const digest = createHash('sha256').update(readFileSync('_site/'+name)).digest();
    assert.equal(pin,'sha256-'+digest.toString('base64'));
    assert.equal(version,digest.toString('hex').slice(0,12));
    assert.ok(html.includes("'"+pin+"'"));
  }
});
