import {test} from 'node:test';
import assert from 'node:assert/strict';
import Weather from '../web/weather.js';

const now = Date.parse('2026-12-29T10:58:00+08:00');
const min = 60000;
function report(weather='陰有雨',date=now-18*min,temperature='16.7'){
  const row={
    StationId:'466920',
    ObsTime:{DateTime:new Date(date).toISOString()},
    WeatherElement:{Weather:weather,Now:{Precipitation:'5.0'},AirTemperature:temperature}
  };
  return {cwaopendata:{dataset:{Station:[{...row,StationId:'466940',WeatherElement:{Weather:'晴'}},row]}}};
}
test('uses the Taipei station and the actual weather description, never the accumulated precipitation',()=>{
  assert.deepEqual(Weather.read(report(),now),{kind:'rain',text:'陰有雨',at:now-18*min,temp:16.7});
  for(const [text,kind] of Object.entries({
    '晴':'clear','陰':'overcast','多雲':'cloudy','陰有霧':'fog','晴有霾':'fog','陰有靄':'fog',
    '陰有陣雨':'rain','陰有雷雨':'storm','多雲有雷聲':'cloudy','多雲有閃電':'cloudy',
    '陰有雷':'overcast','陰有細雨':'drizzle','陰有大雨':'downpour','陰大雷雨':'downpour'
  })) assert.equal(Weather.read(report(text),now).kind,kind,text);
  const noTotal=report('多雲有雨');
  noTotal.cwaopendata.dataset.Station[1].WeatherElement.Now.Precipitation='0.0';
  assert.equal(Weather.read(noTotal,now).kind,'rain');
});

test('rejects unknown, stale, future or missing observations and suppresses invalid temperatures',()=>{
  for(const bad of [null,{},report('X'),report('-99'),report('晴',now-36*min),report('陰',now+4*min),
    report('晴<img>'),report({trim:'晴'}),report('')]) assert.equal(Weather.read(bad,now),null);
  for (const t of [null,'','X','-99','-98','999']) assert.equal(Weather.read(report('陰',now,t),now).temp,null);
  const missing=report();
  missing.cwaopendata.dataset.Station.pop();
  assert.equal(Weather.read(missing,now),null);
  const undated=report();
  undated.cwaopendata.dataset.Station[1].ObsTime.DateTime='2026-12-29T10:40:00';
  assert.equal(Weather.read(undated,now),null);
});

test('one fresh summary is shared by pages, hidden tabs stay idle, old rain expires and live updates resume',async t=>{
  let clock=now, weather='陰有雨', current, failed, requests=0;
  const storage=new Map();
  t.mock.method(Date,'now',()=>clock);
  const saved = ['document','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  t.after(()=>{for(const [key,old] of saved) if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]});
  Object.defineProperties(globalThis,{
    document:{configurable:true,value:{hidden:false}},
    localStorage:{configurable:true,value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}},
    fetch:{configurable:true,value:async (url,opts)=>{
      assert.equal(new URL(url).pathname,'/Observation/O-A0003-001.json');
      assert.equal(opts.credentials,'omit');
      assert.equal(opts.referrerPolicy,'no-referrer');
      requests++;
      if(!weather)throw Error('offline');
      return {ok:true,json:async()=>report(weather,clock-18*min)};
    }}
  });
  const show=(s,f)=>{current=s;failed=f};
  await Weather.monitor(show)();
  assert.equal(current.kind,'rain');
  assert.equal(storage.size,1);
  assert.ok(!JSON.stringify([...storage.values()]).includes('Station'));
  const run=Weather.monitor(show);
  await run();
  assert.equal(requests,1);
  clock+=11*min;
  document.hidden=true;
  await run();
  assert.equal(requests,1);
  document.hidden=false;
  weather=null;
  await run();
  assert.equal(requests,2);
  assert.equal(current.kind,'rain');
  assert.equal(failed,true);
  clock+=min;
  await run();
  assert.equal(requests,2);
  clock+=6*min;
  await run();
  assert.equal(current,null);
  clock+=3*min;
  weather='多雲';
  await Promise.all([run(),run()]);
  assert.equal(requests,4);
  assert.equal(current.kind,'cloudy');
  assert.equal(failed,false);
});
