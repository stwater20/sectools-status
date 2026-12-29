'use strict';
// Fixed station only. The feed's Now.Precipitation is a daily total, not
// evidence that rain is falling at the observation time.
const TaipeiWeather = (() => {
  const url = 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-A0003-001.json';
  const minute = 60000;
  const interval = 10 * minute;
  const storeKey = 'status-taipei-466920-v1';

  function sky(text) {
    if (typeof text !== 'string' || !/^[\u4e00-\u9fff]{1,12}$/.test(text)) return null;
    if (/大雷雨|大雨|豪雨|暴雨/.test(text)) return 'downpour';
    if (/雷.*雨/.test(text)) return 'storm';
    if (/小雨|細雨|毛毛雨/.test(text)) return 'drizzle';
    if (/雨/.test(text)) return 'rain';
    if (/霾|霧|靄/.test(text)) return 'fog';
    if (/陰|雪|雹|冰珠/.test(text)) return 'overcast';
    if (/多雲/.test(text)) return 'cloudy';
    if (/晴/.test(text)) return 'clear';
    return null;
  }

  function validate(sample, now) {
    const kind = sky(sample?.text);
    if (!kind || !Number.isFinite(sample.at) || sample.at < now - 35 * minute ||
        sample.at > now + 2 * minute) return null;
    const t = sample.temp;
    return {kind, at:sample.at, text:sample.text,
      temp:Number.isFinite(t) && t >= -20 && t <= 55 ? Math.round(t * 10) / 10 : null};
  }

  function read(payload, now = Date.now()) {
    const stations = payload?.cwaopendata?.dataset?.Station;
    if (!Array.isArray(stations)) return null;
    const station = stations.find(row => row?.StationId === '466920');
    const time = station?.ObsTime?.DateTime;
    if (typeof time !== 'string' || !/(Z|[+-]\d\d:\d\d)$/.test(time)) return null;
    const obs = station.WeatherElement;
    const value = String(obs?.AirTemperature ?? '').trim();
    return validate({at:Date.parse(time),text:typeof obs?.Weather === 'string' ? obs.Weather.trim() : null,temp:value ? Number(value) : null},now);
  }

  // Four separate pages share one tiny, time-bounded snapshot. Re-check on
  // focus and clock ticks, and suppress background work on hidden tabs.
  function monitor(render) {
    let sample, loading = false, next = 0, failed = false;
    function restore(now) {
      try {
        const saved = JSON.parse(localStorage.getItem(storeKey));
        const recent = validate(saved?.sample,now);
        if (recent && Number.isFinite(saved.savedAt) && saved.savedAt <= now &&
            (!sample || recent.at >= sample.at)) {
          sample = recent;
          next = Math.max(next, saved.savedAt + interval);
          if (saved.savedAt + interval > now) failed = false;
        }
      } catch { /* Storage is optional. */ }
    }
    return async function refresh() {
      if (document.hidden) return;
      const now = Date.now();
      sample = validate(sample,now);
      if (next - now > interval) next = 0;
      restore(now);
      const due = now >= next && !loading;
      render(sample, failed, due || loading);
      if (!due) return;
      loading = true;
      const request = new AbortController();
      const abort = setTimeout(() => request.abort(), 9500);
      try {
        const response = await fetch(url,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer',
          redirect:'error',cache:'no-cache',priority:'low'});
        if (!response.ok) throw Error('weather unavailable');
        const fresh = read(await response.json());
        if (!fresh || (sample && fresh.at < sample.at)) throw Error('invalid observation');
        sample = fresh;
        failed = false;
        const savedAt = Date.now();
        next = savedAt + interval;
        try { localStorage.setItem(storeKey,JSON.stringify({sample,savedAt})); } catch {}
      } catch {
        failed = true;
        next = Date.now() + 3 * minute;
      } finally {
        clearTimeout(abort);
        loading = false;
        sample = validate(sample,Date.now());
        render(sample, failed, false);
      }
    };
  }
  return {sky,read,monitor};
})();
if (typeof module !== 'undefined') module.exports = TaipeiWeather;
