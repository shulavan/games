/* 江戸川双六 ver1.8.2：js/edo-sampo.js（tools/split.py で sugoroku.html から作りました） */
/* ==== edogawa-v213 ==== */
try{

(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const esc = (window.EdoU && EdoU.esc) || function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); };

  // 【ver1.7.0】イベントの iCal は data リポジトリ（https://shulavan.github.io/data/events/）に引っ越しました
  const ICS_URL = '../data/events/edogawa_events.ics';
  const LAT = 35.7066, LON = 139.8683;            // 江戸川区役所
  const JMA_URL = 'https://www.jma.go.jp/bosai/warning/data/warning/130000.json';
  const JMA_AREA = '1312300';                      // 江戸川区
  const ROTATE_MS = 5000, PAUSE_MS = 10000;

  // ---------- 日付（日本時間） ----------
  const H9 = 9 * 3600000;
  function jstParts(ms){ const d = new Date(ms + H9); return { y:d.getUTCFullYear(), m:d.getUTCMonth() + 1, d:d.getUTCDate(), w:d.getUTCDay(), hh:d.getUTCHours(), mi:d.getUTCMinutes() }; }
  function key(y, m, d){ return y * 10000 + m * 100 + d; }
  function keyOfMs(ms){ const p = jstParts(ms); return key(p.y, p.m, p.d); }
  function msOfKey(k){ return Date.UTC(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100) - H9; }   // その日の0:00（日本時間）
  function addDays(k, n){ return keyOfMs(msOfKey(k) + n * 86400000 + 3600000); }

  // ---------- 祝日（祝日法の規則で計算） ----------
  const HOLI_CACHE = {};
  function nthMonday(y, m, n){ const w = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + ((8 - w) % 7) + (n - 1) * 7; }
  function holidays(y){
    if(HOLI_CACHE[y]) return HOLI_CACHE[y];
    const h = {};
    const put = (m, d, n) => { h[key(y, m, d)] = n; };
    const f = (y - 1980), shun = Math.floor(20.8431 + 0.242194 * f - Math.floor(f / 4)), shu = Math.floor(23.2488 + 0.242194 * f - Math.floor(f / 4));
    put(1, 1, '元日'); put(1, nthMonday(y, 1, 2), '成人の日'); put(2, 11, '建国記念の日'); put(2, 23, '天皇誕生日');
    put(3, shun, '春分の日'); put(4, 29, '昭和の日'); put(5, 3, '憲法記念日'); put(5, 4, 'みどりの日'); put(5, 5, 'こどもの日');
    put(7, nthMonday(y, 7, 3), '海の日'); put(8, 11, '山の日'); put(9, nthMonday(y, 9, 3), '敬老の日'); put(9, shu, '秋分の日');
    put(10, nthMonday(y, 10, 2), 'スポーツの日'); put(11, 3, '文化の日'); put(11, 23, '勤労感謝の日');
    const base = Object.keys(h).map(Number).sort((a, b) => a - b);
    // 振替休日：日曜の祝日のあと、最初の祝日でない日
    base.forEach(k => { if(new Date(msOfKey(k) + H9).getUTCDay() === 0){ let n = addDays(k, 1); while(h[n]) n = addDays(n, 1); h[n] = '振替休日'; } });
    // 国民の休日：祝日にはさまれた平日
    base.forEach(k => { const n = addDays(k, 1), n2 = addDays(k, 2); if(!h[n] && h[n2] && h[k] !== '振替休日' && new Date(msOfKey(n) + H9).getUTCDay() !== 0) h[n] = '国民の休日'; });
    return (HOLI_CACHE[y] = h);
  }
  function holidayName(k){ return holidays(Math.floor(k / 10000))[k] || ''; }

  // ---------- 六曜（旧暦の月初め表：YYYYMMDD + 月2桁 + 閏1桁） ----------
  const QREKI = '20250129010,20250228020,20250329030,20250428040,20250527050,20250625060,20250725061,20250823070,20250922080,20251021090,20251120100,20251220110,20260119120,20260217010,20260319020,20260417030,20260517040,20260615050,20260714060,20260813070,20260911080,20261011090,20261109100,20261209110,20270108120,20270207010,20270308020,20270407030,20270506040,20270605050,20270704060,20270802070,20270901080,20270930090,20271029100,20271128110,20271228120,20280127010,20280225020,20280326030,20280425040,20280524050,20280623051,20280722060,20280820070,20280919080,20281018090,20281116100,20281216110,20290115120,20290213010,20290315020,20290414030,20290513040,20290612050,20290712060,20290810070,20290908080,20291008090,20291106100,20291205110,20300104120,20300203010,20300304020,20300403030,20300502040,20300601050,20300701060,20300730070,20300829080,20300927090,20301027100,20301125110,20301225120,20310123010,20310222020,20310323030,20310422031,20310521040,20310620050,20310719060,20310818070,20310917080,20311016090,20311115100,20311214110,20320113120,20320211010,20320312020,20320410030,20320509040,20320608050,20320707060,20320806070,20320905080,20321004090,20321103100,20321203110'.split(',').map(s => ({ k:Number(s.slice(0, 8)), m:Number(s.slice(8, 10)) }));
  const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'];
  function rokuyo(k){
    let b = null; for(const q of QREKI){ if(q.k <= k) b = q; else break; }
    if(!b) return '';
    const day = Math.round((msOfKey(k) - msOfKey(b.k)) / 86400000) + 1;
    return ROKUYO[(b.m + day) % 6];
  }

  // ---------- iCal ----------
  function unesc(s){ return String(s || '').replace(/\\([\\,;nN])/g, (m, c) => (c === 'n' || c === 'N') ? '\n' : c); }
  function parseDT(v, params){
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(v || '').trim()); if(!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if(!m[4] || /VALUE=DATE(?!-)/i.test(params || '')) return { allDay:true, k:key(y, mo, d) };
    const utc = Date.UTC(y, mo - 1, d, +m[4], +m[5], +(m[6] || 0));
    return { allDay:false, ms: m[7] ? utc : utc - H9 };   // Z が無いときは日本時間とみなします
  }
  function parseICS(text){
    const lines = String(text || '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
    const out = []; let cur = null;
    for(const ln of lines){
      if(ln === 'BEGIN:VEVENT'){ cur = { raw:[] }; continue; }
      if(ln === 'END:VEVENT'){ if(cur) out.push(cur); cur = null; continue; }
      if(!cur) continue;
      cur.raw.push(ln);
      const i = ln.indexOf(':'); if(i < 0) continue;
      const head = ln.slice(0, i), val = ln.slice(i + 1), sc = head.indexOf(';');
      const name = (sc < 0 ? head : head.slice(0, sc)).toUpperCase(), params = sc < 0 ? '' : head.slice(sc + 1);
      if(name === 'DTSTART') cur.start = parseDT(val, params);
      else if(name === 'DTEND') cur.end = parseDT(val, params);
      else if(name === 'SUMMARY') cur.summary = unesc(val);
      else if(name === 'LOCATION') cur.location = unesc(val);
      else if(name === 'DESCRIPTION') cur.desc = unesc(val);
      else if(name === 'URL') cur.url = val.trim();
      else if(name === 'UID') cur.uid = val.trim();
      else if(name === 'IMAGE') cur.image = val.trim();
      else if(name === 'X-EDOGAWA-PLACE-ID') cur.placeId = val.trim();   // 【ver1.7.0】共通の場所マスタ（data/edogawa-places.json）の場所ID
      else if(name === 'GEO'){ const g = val.split(/[;,]/).map(Number); if(g.length === 2 && isFinite(g[0]) && isFinite(g[1])) cur.geo = { lat:g[0], lng:g[1] }; }
    }
    return out.filter(e => e.start && e.summary);
  }
  // その日（日本時間）に開催中か。終日の DTEND は「その日を含まない」
  function onDay(e, k){
    const s = e.start, en = e.end;
    if(s.allDay){ const endK = en && en.allDay ? en.k : (en ? keyOfMs(en.ms) : addDays(s.k, 1)); return s.k <= k && k < Math.max(endK, addDays(s.k, 1)); }
    const sk = keyOfMs(s.ms), ek = en && !en.allDay ? keyOfMs(Math.max(s.ms, en.ms - 1)) : (en && en.allDay ? addDays(en.k, -1) : sk);
    return sk <= k && k <= ek;
  }
  function timeLabel(e){ if(e.start.allDay) return ''; const p = jstParts(e.start.ms); return p.hh + ':' + String(p.mi).padStart(2, '0'); }
  function timeSort(e){ if(e.start.allDay) return 99999; const p = jstParts(e.start.ms); return p.hh * 60 + p.mi; }
  function eventsOn(list, k){
    return list.filter(e => onDay(e, k)).sort((a, b) => (timeSort(a) - timeSort(b)) || String(a.summary).localeCompare(String(b.summary), 'ja'));
  }

  // ---------- 天気（Open-Meteo） ----------
  // 晴れ→曇り→雨→雪→雷 の順に「強い」方を、午前・午後それぞれで選びます
  function wIcon(c){
    c = Number(c);
    if(c === 0) return ['☀️', 0];
    if(c === 1) return ['🌤️', 1];
    if(c === 2) return ['⛅', 2];
    if(c === 45 || c === 48) return ['🌥️', 3];
    if(c === 3) return ['☁️', 4];
    if((c >= 51 && c <= 57) || (c >= 80 && c <= 82)) return ['🌦️', 5];
    if(c >= 61 && c <= 67) return ['🌧️', 6];
    if((c >= 71 && c <= 77) || c === 85 || c === 86) return ['🌨️', 7];
    if(c === 95) return ['⛈️', 8];
    if(c === 96 || c === 99) return ['🌩️', 9];
    return ['', -1];
  }
  function worst(codes){ let b = ['', -1]; codes.forEach(c => { const w = wIcon(c); if(w[1] > b[1]) b = w; }); return b[0]; }
  let WX = null, WX_AT = 0;
  // 【v1.8.1】同時に何か所から呼ばれても、読みこみは1回だけ
  let WX_P = null;
  function loadWeather(){
    if(WX && Date.now() - WX_AT < 30 * 60000) return Promise.resolve(WX);
    if(!WX_P) WX_P = loadWeather0().finally(() => { WX_P = null; });
    return WX_P;
  }
  async function loadWeather0(){
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=weather_code&timezone=Asia%2FTokyo&forecast_days=15';
    const r = await fetch(u, { cache:'no-store' }); if(!r.ok) throw new Error('weather ' + r.status);
    const j = await r.json(); const days = {};
    (j.daily && j.daily.time || []).forEach((t, i) => {
      const k = Number(String(t).replace(/-/g, ''));
      days[k] = { max:j.daily.temperature_2m_max[i], min:j.daily.temperature_2m_min[i], code:j.daily.weather_code[i], am:[], pm:[] };
    });
    (j.hourly && j.hourly.time || []).forEach((t, i) => {
      const k = Number(String(t).slice(0, 10).replace(/-/g, '')), h = Number(String(t).slice(11, 13)), d = days[k];
      if(!d) return; if(h >= 6 && h < 12) d.am.push(j.hourly.weather_code[i]); else if(h >= 12 && h < 18) d.pm.push(j.hourly.weather_code[i]);
    });
    Object.keys(days).forEach(k => { const d = days[k]; const a = worst(d.am), p = worst(d.pm), all = wIcon(d.code)[0];
      d.icon = (a && p) ? (a === p ? a : a + '/' + p) : (a || p || all); });
    WX = days; WX_AT = Date.now(); return days;
  }

  // ---------- 注意報・警報（気象庁 防災情報JSON・江戸川区） ----------
  //   コード：旧来の気象庁コード（大雨03/10/33・雷14・大雪06/12/36・波浪07/16/37・高潮08/19/38）
  //   竜巻・台風は、東京都の見出し文に「竜巻」「台風」があり、23区・東京地方が対象のときに出します
  const WARN = [
    { codes:['03','10','33'], icon:'☔', name:'大雨' },
    { codes:['14'], icon:'⚡', name:'雷' },
    { codes:['06','12','36'], icon:'❄️', name:'大雪' },
    { codes:['07','16','37'], icon:'🌊', name:'波浪' },
    { codes:['08','19','38'], icon:'🌊', name:'高潮' }
  ];
  const WARN_LV = { '03':'警報', '33':'特別警報', '10':'注意報', '14':'注意報', '06':'警報', '36':'特別警報', '12':'注意報', '07':'警報', '37':'特別警報', '16':'注意報', '08':'警報', '38':'特別警報', '19':'注意報' };
  let WN = null, WN_AT = 0;
  async function loadWarnings(){
    if(WN && Date.now() - WN_AT < 10 * 60000) return WN;
    const r = await fetch(JMA_URL, { cache:'no-store' }); if(!r.ok) throw new Error('jma ' + r.status);
    const j = await r.json(); const out = [];
    const seen = {};
    (j.areaTypes || []).forEach(at => (at.areas || []).forEach(a => {
      if(String(a.code) !== JMA_AREA) return;
      (a.warnings || []).forEach(w => {
        const st = String(w.status || ''); if(!w.code || /解除|発表警報・注意報はなし/.test(st)) return;
        const c = String(w.code).padStart(2, '0'); const def = WARN.find(x => x.codes.indexOf(c) >= 0);
        if(!def) return; const label = def.name + (WARN_LV[c] || '注意報');
        if(seen[label]) return; seen[label] = 1; out.push({ icon:def.icon, label });
      });
    }));
    const head = String(j.headlineText || '');
    if(/竜巻|台風/.test(head) && /23区|東京地方/.test(head)){ out.push({ icon:'🌪️', label: /台風/.test(head) ? '台風' : '竜巻注意' }); }
    WN = out; WN_AT = Date.now(); return out;
  }

  // ---------- イベント ----------
  let EV = null, EV_AT = 0, EV_ERR = false;
  // 【v1.8.1】同時に何か所から呼ばれても、読みこみは1回だけにします（これまでは起動時に2回読んでいました）
  let EV_P = null;
  function loadEvents(){
    if(EV && Date.now() - EV_AT < 30 * 60000) return Promise.resolve(EV);
    if(!EV_P) EV_P = loadEvents0().finally(() => { EV_P = null; });
    return EV_P;
  }
  async function loadEvents0(){
    const p = jstParts(Date.now());
    const r = await fetch(ICS_URL + '?d=' + key(p.y, p.m, p.d) + String(p.hh).padStart(2, '0'), { cache:'no-store' });
    if(!r.ok) throw new Error('ics ' + r.status);
    EV = parseICS(await r.text()); EV_AT = Date.now(); EV_ERR = false; placeFix(EV); return EV;
  }
  // 【ver1.7.0】場所IDのあるイベントは、場所マスタ（data/edogawa-places.json）の位置・名前・住所を使います
  //   （iCal の GEO が住所の代表点＝同じ建物の別の店の位置になっていることがあるため：アリオ葛西 → デニーズ葛西店 など）
  function placeFix(list){
    const P = window.__EDO_PLACES;
    if(!P || !P.byId || !list) return;
    const apply = () => {
      let n = 0;
      list.forEach(e => {
        const p = e && e.placeId ? P.byId(e.placeId) : null;
        if(!p || !isFinite(+p.lat) || !isFinite(+p.lng)) return;
        if(!e.geo || e.geo.lat !== +p.lat || e.geo.lng !== +p.lng){ e.geo = { lat:+p.lat, lng:+p.lng }; n++; }
        e.placeName = p.name || ''; e.placeAddr = p.address || '';
      });
      return n;
    };
    apply();
    P.loadIds().then(() => { if(apply()){ EV_LAYER_KEY = ''; try{ syncMapEvents(); }catch(e){} } }).catch(() => {});
  }

  // ---------- 表示 ----------
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  function dayHead(k, wx){
    const m = Math.floor(k / 100) % 100, d = k % 100, w = new Date(msOfKey(k) + H9).getUTCDay(), hol = holidayName(k);
    // 【ver1.6.3】曜日はどれも同じ大きさ。六曜は曜日の真上に小さく。天気は右端（絵文字の真下に気温）
    // 【ver1.6.3】土日祝の色は背景色（テーマ）の自動の文字色に上書きされないよう data-edo-norc を付けます
    const wd = hol ? '<span class="wd r" data-edo-norc="1">(祝)</span>' : '<span class="wd' + (w === 0 ? ' r' : w === 6 ? ' b' : '') + '"' + (w === 0 || w === 6 ? ' data-edo-norc="1"' : '') + '>(' + WD[w] + ')</span>';
    const t = wx && wx[k];
    const weather = t ? '<span class="wx"><span class="ic">' + esc(t.icon || '') + '</span><span class="tp">(' + Math.round(t.max) + '°/' + Math.round(t.min) + '°)</span></span>' : '<span class="wx"></span>';
    // 【ver1.6.3】日付の真上（左揃え）に「今日・明日・明後日・明々後日・◯日後」
    const n = Math.round((msOfKey(k) - msOfKey(keyOfMs(Date.now()))) / 86400000);
    const rel = n === 0 ? '今日' : n === 1 ? '明日' : n === 2 ? '明後日' : n === 3 ? '明々後日' : n + '日後';
    return '<div class="h1"><span class="dtw"><span class="rel">' + rel + '</span><span class="dt">' + m + '<small>月</small>' + d + '<small>日</small></span></span>' +
      '<span class="wdb"><span class="rk">' + rokuyo(k) + '</span>' + wd + '</span>' + weather + '</div>';
  }
  // 【v1.8.1】トップページと同じデザインの「◯月◯日（六曜・曜日）天気」（「今日」の文字なし）。散歩のマイページ・今日のイベント一覧で使います
  async function todayHead(){
    try{ await loadWeather(); }catch(e){}
    const k = keyOfMs(Date.now());
    return '<div class="edo-dh">' + dayHead(k, WX).replace(/<span class="rel">[^<]*<\/span>/, '') + '</div>';
  }
  // 【v1.8.1】終わったイベント（時間指定で、終わりの時刻を過ぎたもの）：一覧には出しますが、グレーにしてタップできないようにします
  const evEnded = e => !!(e && e.end && !e.end.allDay && e.end.ms < Date.now());
  const endAttr = e => evEnded(e) ? ' disabled aria-disabled="true"' : '';
  function dayList(k, evs, warns){
    const hol = holidayName(k);
    let h = '';
    if(warns && warns.length) h += '<div class="wn">' + warns.map(w => '<span>' + w.icon + ' ' + esc(w.label) + '</span>').join('') + '</div>';
    if(hol) h += '<div class="hol" data-edo-norc="1"><span>' + esc(hol) + '</span></div>';
    if(evs == null) h += '<div class="msg">' + (EV_ERR ? 'イベントを読み込めませんでした' : '読み込み中…') + '</div>';
    else if(!evs.length) h += '<div class="msg">イベントはありません</div>';
    else h += evs.map((e, i) => '<button type="button" class="ev' + (e.start.allDay && i > 0 && !evs[i - 1].start.allDay ? ' adfirst' : '') + (evEnded(e) ? ' edo-ev-ended' : '') + '" data-uid="' + esc(e.uid || e.summary) + '"' + endAttr(e) + '><span class="tm">' + esc(timeLabel(e)) + '</span><span class="nb">' + (imageOf(e) ? '<img class="th" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(imageOf(e)) + '" onload="window.__edoDropTiny&&__edoDropTiny(this)" onerror="this.remove()">' : '') + '<span class="nm">' + esc(e.summary) + '</span></span></button>').join('');
    return h;
  }
  // 【ver1.6.3】今日から14日間：1枠に2日ずつ、7枠
  const CAL_PANELS = 7;
  let CALS = [], CAL = null;
  async function renderCal(){
    if(!CALS.length) return;
    const today = keyOfMs(Date.now());
    const draw = (wx, warns) => {
      CALS.forEach((P, p) => {
        const cols = [0, 1].map(i => {
          const n = p * 2 + i, k = addDays(today, n);
          const evs = EV ? eventsOn(EV, k) : null;
          return '<div class="col" data-k="' + k + '"><div class="hd">' + dayHead(k, wx) + '</div><div class="ls">' + dayList(k, evs, n === 0 ? warns : null) + '</div></div>';
        });
        // スクロール位置を保ちます（日付が変わったときは上へ）
        const same = P.getAttribute('data-k0') === String(addDays(today, p * 2));
        const keep = same ? [].map.call(P.querySelectorAll('.ls'), el => el.scrollTop) : [];
        P.innerHTML = '<div class="cols">' + cols[0] + '<div class="sep"></div>' + cols[1] + '</div>';
        P.setAttribute('data-k0', String(addDays(today, p * 2)));
        [].forEach.call(P.querySelectorAll('.ls'), (el, i) => { if(keep[i]) el.scrollTop = keep[i]; });
      });
    };
    draw(WX, WN);
    const jobs = [
      loadEvents().catch(e => { EV_ERR = true; console.warn('[v213] events', e); }),
      loadWeather().catch(e => console.warn('[v213] weather', e)),
      loadWarnings().catch(e => console.warn('[v213] warnings', e))
    ];
    await Promise.all(jobs);
    draw(WX, WN);
  }

  // ---------- カルーセル ----------
  let WRAP = null, TRACK = null, PANEL = null, IDX = 0, PAUSE_UNTIL = 0, DRAG = null;
  function syncLook(){
    if(!PANEL || !CALS.length) return;
    const cs = getComputedStyle(PANEL), h = PANEL.offsetHeight;
    CALS.forEach(C => {
      ['backgroundColor', 'backgroundImage', 'borderRadius', 'color', 'boxShadow'].forEach(p => { try{ C.style[p] = cs[p]; }catch(e){} });
      C.style.borderStyle = cs.borderTopStyle; C.style.borderWidth = cs.borderTopWidth; C.style.borderColor = cs.borderTopColor;
      if(h > 60) C.style.height = h + 'px';
    });
  }
  function go(i, instant){
    const N = CALS.length + 1;
    IDX = ((i % N) + N) % N;
    if(!TRACK) return;
    TRACK.style.transition = instant ? 'none' : '';
    TRACK.style.transform = 'translateX(' + (-IDX * 100) + '%)';
    [].forEach.call(WRAP.querySelectorAll('.edo-car-dots i'), (d, n) => d.classList.toggle('on', n === IDX));
    if(IDX >= 1){ syncLook(); renderCal(); }
  }
  function visible(){ const ls = document.getElementById('lobby-screen'); return !!(ls && !ls.classList.contains('hidden') && WRAP && WRAP.offsetParent !== null && !document.hidden); }
  function build(){
    PANEL = document.getElementById('edogawa-account-panel');
    if(!PANEL || !PANEL.parentElement || WRAP) return !!WRAP;
    WRAP = document.createElement('div'); WRAP.id = 'edo-lobby-carousel';
    WRAP.innerHTML = '<div class="edo-car-vp"><div class="edo-car-track"></div></div><div class="edo-car-dots" aria-hidden="true"><i class="on"></i>' + '<i></i>'.repeat(CAL_PANELS) + '</div>';
    PANEL.parentElement.insertBefore(WRAP, PANEL);
    // 【v1.8.0】起動を速く：起動したときの仮の枠（#edo-boot-car）を、本物と入れかえます。高さを覚えておき、次の起動の仮の枠に使います
    // 仮の枠（からの枠）は、本物の中身（ステータス）ができて高さがそろうまで残し、そろったら同じ場所でいれかえます
    try{
      const bc = document.getElementById('edo-boot-car');
      // 仮の枠は「入れかえるまで」出したまま（ここで消すと、本物ができるまで一瞬 枠がなくなり、下の枠が上にずれていました）
      if(!bc) document.documentElement.classList.remove('edo-boot-wait'); else document.documentElement.classList.add('edo-boot-swap');
      if(bc){
        WRAP.style.cssText = 'visibility:hidden;position:absolute;left:16px;right:16px;top:0';
        let swapped = false;
        const swap = () => { if(swapped) return; swapped = true; WRAP.style.cssText = ''; try{ bc.remove(); }catch(e){} document.documentElement.classList.remove('edo-boot-wait', 'edo-boot-swap'); };
        const ready = () => PANEL.getBoundingClientRect().height > 100;
        if(ready()) swap();
        else { try{ const ro = new ResizeObserver(() => { if(ready()){ ro.disconnect(); swap(); } }); ro.observe(PANEL); }catch(e){} setTimeout(swap, 6000); }
      }
    }catch(e){}
    // 次の起動の「仮の枠」用に、本物の枠の大きさと色だけ覚えます（文字は出しません：本物と同じ場所・同じ大きさの、からの枠）
    const remember = () => { try{ const vp = WRAP.querySelector('.edo-car-vp'), r = WRAP.getBoundingClientRect(), pr = PANEL.getBoundingClientRect(); if(!r.height || !pr.height) return; const cs = getComputedStyle(PANEL), vs = getComputedStyle(vp);
      const clear = c => !c || /rgba\(0, 0, 0, 0\)|transparent/.test(c);
      let bg = ''; [PANEL, vp, PANEL.firstElementChild, WRAP].forEach(el => { if(!bg && el){ const c = getComputedStyle(el).backgroundColor; if(!clear(c)) bg = c; } });
      if(!bg){ const gp = document.getElementById('start-game-btn'); const fr = gp && gp.closest('.relative.z-10.max-w-3xl'); if(fr) bg = getComputedStyle(fr).backgroundColor; }
      localStorage.setItem('edogawa_boot_car_v1', JSON.stringify({ h:Math.round(r.height), ch:Math.round(pr.height), bg, r:vs.borderRadius || cs.borderRadius })); }catch(e){} };
    setTimeout(remember, 1500); setTimeout(remember, 6000);
    TRACK = WRAP.querySelector('.edo-car-track');
    TRACK.appendChild(PANEL);
    for(let p = 0; p < CAL_PANELS; p++){
      const C = document.createElement('div'); C.className = 'edo-cal-panel'; if(p === 0) C.id = 'edo-cal-panel';
      C.setAttribute('aria-label', p === 0 ? '本日と明日のイベント・天気' : ((p * 2) + '日後と' + (p * 2 + 1) + '日後のイベント・天気'));
      TRACK.appendChild(C); CALS.push(C);
    }
    CAL = CALS[0];
    syncLook();
    try{ new ResizeObserver(syncLook).observe(PANEL); }catch(e){}
    // タップ：イベント
    TRACK.addEventListener('click', ev => {
      if(DRAG && DRAG.moved) return;
      const b = ev.target.closest && ev.target.closest('.ev'); if(!b) return;
      const e = (EV || []).find(x => (x.uid || x.summary) === b.getAttribute('data-uid')); if(!e) return;
      // 【v1.8.1】今日のイベント：江戸川さんぽが使えて、江戸川区の中にいれば「イベントへGo！」（区の外などは、これまでどおり詳細）
      const col = b.closest('.col');
      if(col && col.getAttribute('data-k') === String(keyOfMs(Date.now())) && typeof app.__edoEventGo === 'function'){
        app.__edoEventGo(e).then(ok => { if(!ok) openEvent(e); }).catch(() => openEvent(e));
        return;
      }
      openEvent(e);
    });
    // 横スワイプ（縦はイベント一覧のスクロール）
    const vp = WRAP.querySelector('.edo-car-vp');
    const pause = () => { PAUSE_UNTIL = Date.now() + PAUSE_MS; };
    // 【ver1.6.3】スマホは touch イベントで受けます（イベント一覧が縦スクロールの箱なので、
    //   pointer イベントだと横に動かしたときにブラウザに取られて pointercancel になっていました）
    const start = (x, y, id) => { pause(); DRAG = { x, y, id, dx:0, h:null, moved:false, w:vp.clientWidth || 1 }; };
    const move = (x, y) => {
      if(!DRAG) return false;
      const dx = x - DRAG.x, dy = y - DRAG.y;
      if(DRAG.h == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) DRAG.h = Math.abs(dx) > Math.abs(dy) * 1.1;
      if(!DRAG.h) return false;
      DRAG.moved = true; DRAG.dx = dx;
      TRACK.style.transition = 'none';
      TRACK.style.transform = 'translateX(calc(' + (-IDX * 100) + '% + ' + dx + 'px))';
      return true;
    };
    const up = () => {
      if(!DRAG) return; const d = DRAG;
      if(d.h && d.moved){ const n = Math.abs(d.dx) > Math.min(50, d.w * 0.15) ? IDX + (d.dx < 0 ? 1 : -1) : IDX; go(n); }
      setTimeout(() => { if(DRAG === d) DRAG = null; }, 30);
      pause();
    };
    vp.addEventListener('touchstart', e => { const t = e.touches[0]; if(e.touches.length === 1) start(t.clientX, t.clientY, 'touch'); else DRAG = null; }, { passive:true });
    vp.addEventListener('touchmove', e => { if(!DRAG || DRAG.id !== 'touch') return; const t = e.touches[0]; if(move(t.clientX, t.clientY) && e.cancelable) e.preventDefault(); }, { passive:false });
    vp.addEventListener('touchend', () => { if(DRAG && DRAG.id === 'touch') up(); }, { passive:true });
    vp.addEventListener('touchcancel', () => { if(DRAG && DRAG.id === 'touch') up(); }, { passive:true });
    // マウス（パソコン）
    vp.addEventListener('pointerdown', e => { if(e.pointerType === 'touch') return; start(e.clientX, e.clientY, e.pointerId); }, { passive:true });
    vp.addEventListener('pointermove', e => { if(DRAG && e.pointerId === DRAG.id) move(e.clientX, e.clientY); }, { passive:true });
    vp.addEventListener('pointerup', e => { if(DRAG && e.pointerId === DRAG.id) up(); });
    vp.addEventListener('pointercancel', e => { if(DRAG && e.pointerId === DRAG.id) up(); });
    // 横に動かしたあとの「タップ」はイベントを開かない
    vp.addEventListener('click', e => { if(DRAG && DRAG.moved){ e.stopPropagation(); e.preventDefault(); } }, true);
    WRAP.addEventListener('scroll', pause, true);
    WRAP.addEventListener('wheel', pause, { passive:true });
    WRAP.querySelectorAll('.edo-car-dots i').forEach((d, n) => d.addEventListener('click', () => { pause(); go(n); }));
    setInterval(() => { if(visible() && Date.now() > PAUSE_UNTIL && !DRAG) go(IDX + 1); }, ROTATE_MS);
    setInterval(() => { if(visible()) renderCal(); }, 10 * 60000);
    renderCal();
    return true;
  }
  const bt = setInterval(() => { try{ if(build()) clearInterval(bt); }catch(e){ console.error('[v213]', e); clearInterval(bt); } }, 400);
  // 【v1.8.0】起動を速く：プロフィールの枠ができたら、すぐに（その画面を描く前に）入れかえます。仮の枠と本物が一瞬ならんで見えないように
  try{ if(!build()){ const mo = new MutationObserver(() => { try{ if(build()){ mo.disconnect(); clearInterval(bt); } }catch(e){ mo.disconnect(); } }); mo.observe(document.getElementById('lobby-screen') || document.body, { childList:true, subtree:true }); setTimeout(() => mo.disconnect(), 60000); } else clearInterval(bt); }catch(e){}

  // ---------- イベントの詳細（投稿マップの上に表示） ----------
  let EV_MARK = null, CLOSE_TOKEN = 0;
  function clearMark(){ try{ if(EV_MARK){ EV_MARK.remove(); EV_MARK = null; } }catch(e){} }
  function fmtRange(e){
    const s = e.start, en = e.end, wd = k => WD[new Date(msOfKey(k) + H9).getUTCDay()];
    const dk = k => (Math.floor(k / 100) % 100) + '月' + (k % 100) + '日(' + wd(k) + ')';
    if(s.allDay){
      const last = en && en.allDay ? addDays(en.k, -1) : s.k;
      return last > s.k ? dk(s.k) + ' 〜 ' + dk(last) + '（終日）' : dk(s.k) + '（終日）';
    }
    const sk = keyOfMs(s.ms), t = ms => { const p = jstParts(ms); return p.hh + ':' + String(p.mi).padStart(2, '0'); };
    if(!en || en.allDay) return dk(sk) + ' ' + t(s.ms) + '〜';
    const ek = keyOfMs(en.ms);
    return ek > sk ? dk(sk) + '〜' + dk(ek) + '　' + t(s.ms) + '〜' + t(en.ms) : dk(sk) + ' ' + t(s.ms) + '〜' + t(en.ms);   // 何日も続くものは「期間　毎日の時間」
  }
  // 区のサイト共通のロゴ（イベントの写真ではないもの）は出しません
  // イベントの写真ではない画像（区共通のロゴ・X／Facebook／LINE などの SNS アイコン・シェアボタン）は出しません
  function isPlaceholderImg(u){
    u = String(u || '');
    if(/\/shared\/site_rn\/images\/sns\/logo\.png(\?|$)/i.test(u)) return true;
    let p = u; try{ p = new URL(u).pathname; }catch(e){}
    p = p.toLowerCase();
    if(/(^|[\/_\-.])(twitter|tweet|facebook|fb|line|instagram|insta|youtube|tiktok|sns|share|social|bookmark|hatena)(?=[\/_\-.\d]|$)/.test(p)) return true;
    if(/(icon|ico|btn|logo|sns|bnr)[_\-]?x(?=[_\-.\d]|$)|(^|[\/_\-])x[_\-]?(logo|icon|ico|btn)(?=[_\-.\d]|$)/.test(p)) return true;
    return false;
  }
  // 読み込んだら小さすぎる画像（アイコン類：縦横とも200px未満）は出しません
  function dropTiny(im){ if(im && im.naturalWidth && im.naturalWidth < 200 && im.naturalHeight < 200) im.remove(); }
  window.__edoDropTiny = dropTiny;
  function imageOf(e){
    const c = [];
    if(e.image) c.push(e.image);
    const mm = /(?:^|\n)\s*画像\s*[:：]\s*(https?:\/\/\S+)/.exec(String(e.desc || '')); if(mm) c.push(mm[1]);
    return c.find(u => /^https?:\/\//i.test(u) && !isPlaceholderImg(u)) || '';
  }
  function sameSite(a, b){ try{ return new URL(a).host.replace(/^www\./, '') === new URL(b).host.replace(/^www\./, ''); }catch(e){ return false; } }
  // 住所・会場（説明の「住所: …」「会場: …」、見出し「住所」「場所」の次の行、LOCATION の「江戸川区…」）
  function placeOf(e, desc){
    const lines = String(desc || '').split('\n').map(l => l.trim());
    let addr = '', venue = '';
    lines.forEach((l, i) => {
      let m = /^住所\s*[:：]\s*(.+)$/.exec(l); if(m && !addr) addr = m[1].trim();
      m = /^(?:会場|場所)\s*[:：]\s*(.+)$/.exec(l); if(m && !venue) venue = m[1].trim();
      if(l === '住所' && lines[i + 1] && !addr) addr = lines[i + 1];
      if((l === '場所' || l === '会場') && lines[i + 1] && !venue) venue = lines[i + 1];
    });
    const loc = String(e.location || '').trim();
    if(!addr){ const m = /((?:東京都)?江戸川区[^\s　]+)/.exec(loc); if(m) addr = m[1]; }
    if(!venue && loc) venue = loc.replace(addr, '').trim();
    return { addr, venue };
  }
  // マップアプリを開くリンク（iPhone は「マップ」、それ以外は Google マップ）
  function mapUrl(q){
    q = String(q || '').trim(); if(/^江戸川区/.test(q)) q = '東京都' + q;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios ? 'https://maps.apple.com/?q=' + encodeURIComponent(q) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }
  function mapLink(text, q){ return '<a class="map" href="' + esc(mapUrl(q)) + '" target="_blank" rel="noopener">' + esc(text) + '</a>'; }
  function locationHtml(e, place){
    const loc = String(e.location || '').trim();
    if(place.addr){
      if(loc && loc.indexOf(place.addr) >= 0){ const i = loc.indexOf(place.addr); return esc(loc.slice(0, i)) + mapLink(place.addr, place.addr) + esc(loc.slice(i + place.addr.length)); }
      return esc(loc ? loc + ' ' : '') + mapLink(place.addr, place.addr);
    }
    const v = place.venue || loc; if(!v) return '';
    return loc && loc.indexOf(v) >= 0 ? esc(loc.slice(0, loc.indexOf(v))) + mapLink(v, '江戸川区 ' + v) + esc(loc.slice(loc.indexOf(v) + v.length)) : mapLink(v, '江戸川区 ' + v);
  }
  // 説明文：URL はリンク、住所（なければ会場）はマップアプリのリンク
  // 【ver1.6.3】説明文をすっきり見せます
  //   ・上（📍・🕘）に出している「会場」「場所」「住所」「開催日時」の重複はカット
  //   ・「更新日」とイベント名だけの行もカット
  //   ・「申し込み」「費用」「問合せ」などは「見出し：内容」の表にまとめ、電話番号はタップで電話
  const HEADS = ['開催日時', '日時', '期間', '開催期間', '時間', '申し込み', '申込み', '申込', '申し込み方法', '申込方法', '申込期間', '申し込み期間', '申込締切', '締切',
    '場所', '会場', '住所', '費用', '料金', '参加費', '対象', '定員', '内容', '持ち物', '講師', '問合せ', '問い合わせ', '問合わせ', 'お問い合わせ', '主催', '共催', '後援', '備考', '注意事項', 'その他'];
  const DROP_HEADS = ['場所', '会場', '住所'];
  const DATE_HEADS = ['開催日時', '日時', '期間', '開催期間'];
  function telify(h){ return h.replace(/(0\d{1,4}-\d{1,4}-\d{3,4})/g, t => '<a href="tel:' + t.replace(/-/g, '') + '">' + t + '</a>'); }
  function rich(s){ return telify(linkify(s)); }
  function descHtml(desc, place, e){
    const title = String((e && e.summary) || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim();
    const lines = String(desc || '').split('\n').map(l => l.trim()).filter(l => l &&
      !/^(会場|住所|場所|更新日)\s*[:：]/.test(l) && !(title && l === title));
    const intro = [], secs = []; let cur = null;
    lines.forEach(l => {
      if(HEADS.indexOf(l) >= 0){ cur = { h:l, v:[] }; secs.push(cur); return; }
      if(cur) cur.v.push(l); else intro.push(l);
    });
    let html = '';
    if(intro.length) html += '<div class="intro">' + intro.map(rich).join('<br>') + '</div>';
    const rows = [];
    secs.forEach(sc => {
      if(DROP_HEADS.indexOf(sc.h) >= 0) return;                          // 上に出しているので出しません
      let v = sc.v;
      if(DATE_HEADS.indexOf(sc.h) >= 0){
        // 日付と、上と同じ「◯時◯分から◯時◯分」は上に出しています（受付などの補足だけ残します）
        const hm = ms => { const p = jstParts(ms); return p.hh * 60 + p.mi; };
        const st = e && e.start && !e.start.allDay ? hm(e.start.ms) : -1, en = e && e.end && !e.end.allDay ? hm(e.end.ms) : -1;
        v = v.filter(l => {
          if(/\d{4}年\s*\d{1,2}月\s*\d{1,2}日/.test(l)) return false;
          const m = /(\d{1,2})時(\d{1,2})分\s*から\s*(\d{1,2})時(\d{1,2})分/.exec(l);
          if(m && (+m[1]) * 60 + (+m[2]) === st && (+m[3]) * 60 + (+m[4]) === en) return false;
          return true;
        }).map(l => l.replace(/^【時間】\s*/, ''));
        if(!v.length) return;
      }
      if(!v.length) return;
      const label = DATE_HEADS.indexOf(sc.h) >= 0 ? (v.every(l => /受付/.test(l)) ? '受付' : '時間') : sc.h;
      rows.push('<div class="kv"><span class="k">' + esc(label) + '</span><span class="v">' + v.map(rich).join('<br>') + '</span></div>');
    });
    if(rows.length) html += '<div class="kvs">' + rows.join('') + '</div>';
    return html;
  }
  function linkify(s){ return esc(s).replace(/https?:\/\/[^\s<]+/g, u => '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'); }
  function showDetail(e){
    let m = document.getElementById('edo-ev-modal');
    if(m){ m.__onOutside = null; m.classList.remove('jump'); }
    if(!m){ m = document.createElement('div'); m.id = 'edo-ev-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m){ m.classList.remove('show'); const f = m.__onOutside; m.__onOutside = null; if(f) f(); } }); /* トップで開いたときは外側タップで閉じます（投稿マップでは地図をさわれます） */ }
    const img = imageOf(e);
    let desc = String(e.desc || '').replace(/^詳細:\s*https?:\/\/\S+\s*/, '');
    // 「画像: URL」の行は、画像として出すので説明からは外します（区のロゴだけの行も外します）
    desc = desc.split('\n').filter(l => { const mm = /^\s*画像\s*[:：]\s*(https?:\/\/\S+)\s*$/.exec(l); return !(mm && (mm[1] === img || isPlaceholderImg(mm[1]))); }).join('\n').trim();
    // 【ver1.6.3】「情報元:」の行は出しません。「参照元: URL」は「くわしく見る」と同じサイトなら出しません
    desc = desc.split('\n').filter(l => {
      if(/^\s*情報元\s*[:：]/.test(l)) return false;
      const mm = /^\s*参照元\s*[:：]\s*(https?:\/\/\S+)\s*$/.exec(l);
      if(mm && e.url && sameSite(mm[1], e.url)) return false;
      return true;
    }).join('\n').trim();
    const place = placeOf(e, desc);
    // 【ver1.6.3】画像のあるイベントは、いちばん上に横幅いっぱいで表示（上の部分は説明と一緒にスクロール、下のボタンは固定）
    // 【ver1.6.3】上に「シェア」「✕」（閉じる）。下は「くわしく見る」と「カレンダーに登録」／「参加した内容を投稿」
    m.innerHTML = '<div class="bx" role="dialog" aria-modal="true"><div class="hdr"><span class="hdr-t">📅 イベント</span>' +
      '<button type="button" class="shr" aria-label="シェア" title="このイベントをシェア"><img alt="シェア" referrerpolicy="no-referrer"></button>' +
      '<button type="button" class="cl" aria-label="閉じる" title="閉じる">✕</button></div><div class="sc">' +
      (img ? '<img class="im" alt="" src="' + esc(img) + '" referrerpolicy="no-referrer" loading="eager">' : '') +
      '<div class="tl">📅 ' + esc(e.summary) + '</div>' +
      '<div class="row">🕘 ' + esc(fmtRange(e)) + '</div>' +
      (e.location || place.addr || place.venue ? '<div class="row">📍 ' + locationHtml(e, place) + '</div>' : '') +
      (desc ? (() => { const h = descHtml(desc, place, e); return h ? '<div class="ds">' + h + '</div>' : ''; })() : '') + '</div><div class="ft">' +
      // 【ver1.7.0】「くわしく見る」と「カレンダーに登録」を左右に並べたボタンに。ページ名はイベント名の末尾の [区公式] [図書館] などから
      '<div class="bt">' + (e.url ? '<a class="lk lkb" href="' + esc(e.url) + '" target="_blank" rel="noopener"><span class="l1">🔗 くわしく見る</span><span class="l2">（' + esc(srcLabel(e)) + 'のページ）</span></a>' : '') +
      '<button type="button" class="reg"><span class="r1">カレンダーに登録</span><span class="r2"></span><span class="r3"></span></button></div></div></div>';
    const im = m.querySelector('.im'); if(im){ im.onerror = () => im.remove(); im.onload = () => dropTiny(im); if(im.complete) dropTiny(im); }
    m.querySelector('.sc').scrollTop = 0;
    m.classList.add('show');
    m.querySelector('.cl').onclick = () => m.classList.remove('show');
    const si = m.querySelector('.shr img'); if(si) si.src = shareIcon(m.querySelector('.bx'));
    m.querySelector('.shr').onclick = () => shareEvent(e);
    setupAction(e, m);
  }

  // ---------- 【ver1.6.3】シェア（このイベントの詳細を開くURL：sugoroku.html?ev=…） ----------
  const SHARE_IMG = { white:'https://shulavan.github.io/img/shareWhite.png', black:'https://shulavan.github.io/img/shareBlack.png' };
  function shareIcon(bx){
    try{ const c = getComputedStyle(bx).backgroundColor.match(/\d+(\.\d+)?/g).map(Number); const lum = (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000; return lum > 150 ? SHARE_IMG.black : SHARE_IMG.white; }catch(e){ return SHARE_IMG.white; }
  }
  function evKey(e){ return String(e.uid || e.summary || '').split('@')[0].replace(/[^0-9A-Za-z_-]/g, '').slice(0, 40); }
  // 【v1.8.1】短いURL（サイトの /s/ の入口ページ → sugoroku.html?ev=…）
  function shareUrl(e){ const s = app.__edoShortBase && app.__edoShortBase(); return s ? s + '?e=' + encodeURIComponent(evKey(e)) : location.origin + location.pathname + '?ev=' + encodeURIComponent(evKey(e)); }
  function shareText(e){
    const t = String(e.summary || '').replace(/\s*\[[^\]]*\]\s*$/, '');
    return '📅 ' + t + '\n🕘 ' + fmtRange(e) + (e.location ? '\n📍 ' + e.location : '') + '\n江戸川双六でイベントを見る👇';
  }
  async function shareAny(title, text, url){
    try{ if(navigator.share){ await navigator.share({ title, text, url }); return; } }catch(err){ if(err && err.name === 'AbortError') return; }
    try{ await navigator.clipboard.writeText(text + '\n' + url); }catch(err){}
    const w = window.open('https://line.me/R/msg/text/?' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener');
    if(!w) toast('🔗 URLをコピーしました。LINEなどに貼りつけて送ってください。');
  }
  async function shareEvent(e){
    return shareAny(String(e.summary || 'イベント').replace(/\s*\[[^\]]*\]\s*$/, ''), shareText(e), shareUrl(e));
  }
  // 【ver1.6.3】ほかのモーダル（施設・投稿・緑道）のシェアでも使います
  app.__edoShare = shareAny;
  app.__edoGiftLottery = (r, b, t, k) => giftLottery(r, b, t, k);   // 【ver1.7.0】さんぽスタンプラリーでも使います
  app.__edoShareIcon = shareIcon;
  app.__edoToast = t => toast(t);
  // 【ver1.7.0】さんぽの「イベントへGo！」用：今日開催のイベント（座標のあるもの）。終わった時間指定のイベントは除きます
  //   【v1.8.1】{ withEnded:true } のときは、終わったイベントも ended:true を付けて返します（一覧でグレーにして出すため）
  app.__edoTodayEvents = async function(o){
    try{ await loadEvents(); }catch(e){ return null; }
    const k = keyOfMs(Date.now()), now = Date.now(), withEnded = !!(o && o.withEnded);
    return (EV || []).filter(e => e.geo && onDay(e, k) && (withEnded || !evEnded(e)))
      .map(e => ({ ended:evEnded(e), uid:e.uid || e.summary, title:String(e.summary || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim(), venue:venueName(e) || String(e.location || '').split(/[\s　]/)[0], time:timeLabel(e), now:!!(e.start.allDay || e.start.ms <= now), startMs:e.start.allDay ? 0 : e.start.ms, range:(() => { try{ return fmtRange(e); }catch(x){ return ''; } })(), lat:e.geo.lat, lng:e.geo.lng, placeId:e.placeId || '', ev:e }));
  };
  app.__edoOpenEvent = e => { try{ openEvent(e); }catch(x){} };
  // 【ver1.7.0】さんぽの「ここのことを日記登録」：今日の天気予報（午前/午後）
  app.__edoTodayWeather = async function(){ try{ const w = await loadWeather(); const p = jstParts(Date.now()); const d = w && w[Number(key(p.y, p.m, p.d))]; return (d && d.icon) || ''; }catch(e){ return ''; } };
  app.__edoShowEventDetail = e => { try{ showDetail(e); }catch(x){ console.warn('[v213]', x); } };   // 【ver1.7.0】さんぽ：地図は開かずに詳細だけ
  // 共有されたURL（?ev=…）で開いたら、トップページが出たところでそのイベントを表示します
  (function(){
    let key = ''; try{ key = new URLSearchParams(location.search).get('ev') || ''; }catch(e){}
    if(!key) return;
    try{ const u = new URL(location.href); u.searchParams.delete('ev'); history.replaceState(null, '', u.toString()); }catch(e){}
    const t0 = Date.now();
    const tryOpen = () => {
      const lobby = document.getElementById('lobby-screen');
      if(Date.now() - t0 > 60000) return;
      if(!lobby || lobby.classList.contains('hidden') || !EV){ setTimeout(tryOpen, 500); return; }
      const e = EV.find(x => evKey(x) === key.replace(/[^0-9A-Za-z_-]/g, ''));
      if(!e){ toast('📅 このイベントは見つかりませんでした（終了したイベントかもしれません）'); return; }
      openEvent(e);
    };
    setTimeout(tryOpen, 600);
  })();

  // ---------- 【ver1.6.3】「カレンダーに登録」／「参加した内容を投稿」と宝くじのプレゼント ----------
  //   ・イベントの場所の近くにいない／いまの時間のイベントでない → 「カレンダーに登録」：宝くじ 連番10枚・バラ10枚
  //   ・イベントの場所の近く（300m以内）で、今日のいまの時間帯のイベント → 「参加した内容を投稿」：投稿すると 連番500枚・バラ500枚
  //   ・プレゼントは、どちらもイベントごとに1回まで
  const REWARD_KEY = 'edogawa_event_reward_v1', NEAR_EVENT_M = 300;
  function rewardState(){ try{ return JSON.parse(localStorage.getItem(REWARD_KEY) || 'null') || { cal:{}, post:{} }; }catch(e){ return { cal:{}, post:{} }; } }
  function rewardSave(o){ try{ localStorage.setItem(REWARD_KEY, JSON.stringify(o)); }catch(e){} }
  function happeningNow(e){
    const now = Date.now(), k = keyOfMs(now);
    if(!onDay(e, k)) return false;
    if(e.start.allDay) return true;
    const hm = ms => { const p = jstParts(ms); return p.hh * 60 + p.mi; };
    const n = hm(now), st = hm(e.start.ms), en = e.end && !e.end.allDay ? hm(e.end.ms) : 24 * 60;
    return n >= st - 30 && n <= (en > st ? en : 24 * 60) + 30;                // 30分前から、終わって30分後まで
  }
  function srcLabel(e){ const mm = /\[([^\]]+)\]\s*$/.exec(String((e && e.summary) || '')); return mm ? mm[1].trim() : '江戸川区'; }
  function setupAction(e, m){
    const btn = m.querySelector('.reg'); if(!btn) return;
    const id = e.uid || e.summary, st = rewardState();
    const paint = mode => {
      btn.classList.toggle('post', mode === 'post');
      btn.querySelector('.r1').textContent = mode === 'post' ? '参加した内容を投稿' : 'カレンダーに登録';
      const got = mode === 'post' ? st.post[id] : st.cal[id];
      btn.querySelector('.r2').textContent = got ? '🎁プレゼントは' : '🎁宝くじプレゼント';
      btn.querySelector('.r3').textContent = got ? '受け取りずみ' : (mode === 'post' ? '（連番・バラ各500枚）' : '（連番・バラ各10枚）');
      btn.onclick = () => mode === 'post' ? postParticipation(e, m) : calendarRegister(e);
    };
    paint('cal');
    if(!e.geo || !happeningNow(e) || typeof app.visitedGetPosition !== 'function') return;
    Promise.resolve(app.visitedGetPosition()).then(pos => {
      if(!pos || !m.classList.contains('show') || m.__ev !== id) return;
      if(distM({ lat:pos.lat, lng:pos.lng }, e.geo) <= NEAR_EVENT_M + Math.min(200, Number(pos.acc) || 0)) paint('post');
    }).catch(() => {});
    m.__ev = id;
  }
  // 宝くじのプレゼント（ゲーム中なら今の自分に、そうでなければ次に遊ぶときに入ります）
  const GIFT_KEY = 'edogawa_post_gift_v1';
  function giftLottery(renban, bara, title, kind){
    const lobby = document.getElementById('lobby-screen');
    const inGame = !!(lobby && lobby.classList.contains('hidden') && (app.players || []).length);
    const p = inGame && !(app.isMultiplayer && !app.isHost) ? localPlayer() : null;
    let later = false;
    if(p && app.lotteryStore){
      const L = app.lotteryStore(p), pad5 = () => String(Math.floor(10000 + Math.random() * 89990));
      const tk = [];
      for(let i = 0; i < renban; i += 10){ const b = pad5(); for(let j = 0; j < 10 && i + j < renban; j++) tk.push({ type:'連番', number:b + j, gift:true }); }
      for(let i = 0; i < bara; i++) tk.push({ type:'バラ', number:pad5() + Math.floor(Math.random() * 10), gift:true });
      L.tickets = (L.tickets || []).concat(tk);
      L.renban = (Number(L.renban) || 0) + renban; L.bara = (Number(L.bara) || 0) + bara;
      L.giftRenban = (Number(L.giftRenban) || 0) + renban; L.giftBara = (Number(L.giftBara) || 0) + bara;
      try{ app.addLog && app.addLog('🎁 ' + p.name + '：' + kind + 'のお礼に宝くじ（連番' + renban + '枚・バラ' + bara + '枚）をもらいました。次の購入・抽選の分に入ります。'); }catch(err){}
      try{ app.saveGameState && app.saveGameState(); app.updateHUD && app.updateHUD(); }catch(err){}
    }else{
      later = true;
      try{ const g = JSON.parse(localStorage.getItem(GIFT_KEY) || 'null') || { renban:0, bara:0 }; g.renban = (g.renban | 0) + renban; g.bara = (g.bara | 0) + bara; localStorage.setItem(GIFT_KEY, JSON.stringify(g)); }catch(err){}
    }
    let el = document.getElementById('edo-post-gift');
    if(!el){ el = document.createElement('div'); el.id = 'edo-post-gift'; el.setAttribute('data-app', '1'); document.body.appendChild(el); }
    el.innerHTML = '<div class="pg-ic">🎁🎫</div><div class="pg-t">' + esc(title) + '</div><div class="pg-s">' + esc(kind) + 'のお礼に、江戸川ジャンボ宝くじ<br><b>連番' + renban + '枚・バラ' + bara + '枚</b>をプレゼント</div>' +
      '<div class="pg-n">' + (later ? '次にゲームを遊ぶときに、次の購入・抽選の分に入ります' : '次の購入・抽選の分に入ります') + '</div>';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('show'), 4500); el.onclick = () => el.classList.remove('show');
    return { renban, bara, later };
  }
  function calendarRegister(e){
    registerEvent(e);
    const id = e.uid || e.summary, st = rewardState();
    if(st.cal[id]) return;
    st.cal[id] = Date.now(); rewardSave(st);
    setTimeout(() => giftLottery(10, 10, 'カレンダーに登録しました！', '📅 イベントの予定登録'), 900);
    const m = document.getElementById('edo-ev-modal'); const r2 = m && m.querySelector('.reg .r2'), r3 = m && m.querySelector('.reg .r3'); if(r2) r2.textContent = '🎁プレゼントは'; if(r3) r3.textContent = '受け取りずみ';
  }
  async function postParticipation(e, m){
    if(typeof app.openFacilityReviewFor !== 'function'){ calendarRegister(e); return; }
    const p = placeOf(e, e.desc), name = p.venue || String(e.location || '').split(/[\s　]/)[0] || 'イベント会場';
    m.classList.remove('show');
    const ok = await app.openFacilityReviewFor({ name, lat:e.geo.lat, lng:e.geo.lng, emoji:'📅' });
    if(!ok) return;
    try{
      if(app.visitedPinDraft) app.visitedPinDraft.edoEvent = e.uid || e.summary;
      const t = String(e.summary || '').replace(/\s*\[[^\]]*\]\s*$/, '');
      const ti = document.getElementById('visited-pin-form-title'); if(ti) ti.textContent = '📅 イベントに参加した内容を投稿';
      const lo = document.getElementById('visited-pin-form-location'); if(lo) lo.textContent = t + '（' + name + '）';
      const no = document.getElementById('visited-pin-note'); if(no && !no.value) no.value = '「' + t + '」に参加しました！\n';
    }catch(err){}
  }
  // 投稿が保存されたとき：イベント参加の投稿なら、ふだんのお礼の代わりに 連番500枚・バラ500枚
  const opg = app.__edoPostGift;
  if(typeof opg === 'function'){
    app.__edoPostGift = function(...a){
      const id = app.visitedPinDraft && app.visitedPinDraft.edoEvent;
      if(id){
        const st = rewardState();
        if(!st.post[id]){ st.post[id] = Date.now(); rewardSave(st); return giftLottery(500, 500, '投稿ありがとうございます！', '📅 イベント参加の投稿'); }
      }
      return opg.apply(this, a);
    };
  }
  function openMapNow(){
    // 投稿マップ（行ったところ）の画面にします（通信を待たずに地図を出します）
    try{
      document.body.classList.add('edo-visited-only'); app._visitedOnlyMode = true;
      document.getElementById('lobby-screen')?.classList.add('hidden');
      app.initMap();
      document.getElementById('game-menu-btn')?.style.setProperty('display', 'none', 'important');
    }catch(err){ console.warn('[v213]', err); }
  }
  function openEvent(e){
    PAUSE_UNTIL = Date.now() + 60000;
    if(!e.geo){ showDetail(e); return; }
    // 本来の「行ったところ」も開きます（投稿のピン・自分の投稿メニュー用）。つながらないときの案内は出しません
    const al = window.alert;
    window.alert = function(){};
    const tok = CLOSE_TOKEN;
    Promise.resolve().then(() => app.openVisitedOnlyMode()).catch(err => console.warn('[v213]', err))
      .finally(() => {
        window.alert = al;
        // 待っている間にトップへ戻っていたら、あとから開いた地図は閉じます
        if(tok !== CLOSE_TOKEN){ if(app._visitedOnlyMode) try{ app.closeVisitedOnlyMode(); }catch(err){} return; }
        if(app._visitedOnlyMode) setTimeout(put, 50);
      });
    openMapNow();
    let tries = 0;
    function put(){
      try{
        if(!app.map || !window.L){ if(tries++ < 10) setTimeout(put, 300); return; }
        app.map.invalidateSize();
        app.map.setView([e.geo.lat, e.geo.lng], 17, { animate:false });
        // 【ver1.7.0】地図に同じイベントの📅（施設のアイコンを含む）があるときは、小さい📅のピンは出しません
        try{ syncMapEvents(); }catch(err){}
        if(onMapLayer(e)){ clearMark(); return; }
        if(!EV_MARK || EV_MARK.__uid !== (e.uid || e.summary)){
          clearMark();
          EV_MARK = L.marker([e.geo.lat, e.geo.lng], { icon:L.divIcon({ className:'', html:'<div class="edo-ev-pin">📅</div>', iconSize:[40, 40], iconAnchor:[20, 38] }), zIndexOffset:2000 }).addTo(app.map);
          EV_MARK.__uid = e.uid || e.summary; EV_MARK.__ev = e;
          EV_MARK.on('click', () => showDetail(e));
        }
      }catch(err){ console.warn('[v213]', err); }
    }
    setTimeout(() => { put(); showDetail(e); }, 200);
  }
  // 【ver1.6.3】共有URLで開いたとき：投稿マップ（行ったところ）をその場所で開き、cb() で詳細を出します
  app.__edoOpenMapAt = function(lat, lng, cb, opt){
    PAUSE_UNTIL = Date.now() + 60000;
    const al = window.alert; window.alert = function(){};
    const tok = CLOSE_TOKEN; let tries = 0;
    const put = () => {
      try{
        if(!app.map || !window.L){ if(tries++ < 20) setTimeout(put, 300); return; }
        app.map.invalidateSize(); if(isFinite(lat) && isFinite(lng)) app.map.setView([lat, lng], (opt && opt.zoom) || 17, { animate:false });
      }catch(err){ console.warn('[v213]', err); }
    };
    Promise.resolve().then(() => app.openVisitedOnlyMode()).catch(err => console.warn('[v213]', err))
      .finally(() => {
        window.alert = al;
        if(tok !== CLOSE_TOKEN){ if(app._visitedOnlyMode) try{ app.closeVisitedOnlyMode(); }catch(err){} return; }
        if(app._visitedOnlyMode){ setTimeout(put, 50); if(opt && opt.after) setTimeout(() => { try{ opt.after(); }catch(err){} }, 120); }
      });
    openMapNow();
    setTimeout(() => { put(); try{ cb && cb(); }catch(err){ console.warn('[v213]', err); } }, 200);
  };
  // 投稿マップを閉じたら（トップへ戻ったら）、イベントのピンと詳細を片づけます
  let WAS_OPEN = false;
  new MutationObserver(() => {
    const open = document.body.classList.contains('edo-visited-only');
    if(WAS_OPEN && !open){ CLOSE_TOKEN++; clearMark(); document.getElementById('edo-ev-modal')?.classList.remove('show'); }
    WAS_OPEN = open;
  }).observe(document.body, { attributes:true, attributeFilter:['class'] });

  // ---------- 予定登録（.ics を開く ＋ iCal の形でコピー） ----------
  function fold(line){
    const enc = new TextEncoder(); let out = '', cur = '', n = 0;
    for(const ch of line){ const b = enc.encode(ch).length; if(n + b > 74){ out += cur + '\r\n '; cur = ''; n = 1; } cur += ch; n += b; }
    return out + cur;
  }
  function icsOf(e){
    const body = e.raw.filter(l => !/^(IMAGE|PRIORITY|SEQUENCE|TRANSP)[;:]/i.test(l));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Edogawa Sugoroku//JP', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT'].concat(body, ['END:VEVENT', 'END:VCALENDAR']).map(fold).join('\r\n') + '\r\n';
  }
  function toast(t){ try{ if(app.showToast) return app.showToast(t); }catch(e){} let el = document.getElementById('edo-ev-toast'); if(!el){ el = document.createElement('div'); el.id = 'edo-ev-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('show'); clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('show'), 3200); }
  // 【ver1.6.3】カレンダーに登録：.ics を渡すだけだと、受け取ったあと開かずに終わることが多いので、
  //   端末ごとに「カレンダーの新しい予定の画面」を直接開きます（あとは「保存」を押すだけ）
  //     Android：端末の標準カレンダーの予定追加画面（開けないときは Google カレンダーの追加画面）
  //     iPhone ：「カレンダーに追加」の画面（.ics）
  //     パソコン：Google カレンダーの追加画面（新しいタブ）
  //   何日も続く「時間あり」のイベント（展示会など）は、今日から近い開催日の1日分を登録します
  function occurrence(e){
    const s = e.start, en = e.end;
    if(s.allDay){ const endK = en && en.allDay ? en.k : addDays(s.k, 1); return { allDay:true, startK:s.k, endK }; }
    const sk = keyOfMs(s.ms), ek = en && !en.allDay ? keyOfMs(Math.max(s.ms, en.ms - 1)) : sk;
    if(ek === sk || !en || en.allDay) return { allDay:false, st:s.ms, en:en && !en.allDay ? en.ms : s.ms + 3600000 };
    const today = keyOfMs(Date.now());
    let k = sk; for(let i = 0; i < 400; i++){ const d = addDays(today, i); if(d > ek) break; if(d >= sk){ k = d; break; } }
    const tod = ms => ms - msOfKey(keyOfMs(ms));
    let a = msOfKey(k) + tod(s.ms), b = msOfKey(k) + tod(en.ms); if(b <= a) b = a + 3600000;
    return { allDay:false, st:a, en:b };
  }
  function gTime(ms){ return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function calText(e){ return String(e.summary || '').replace(/\s*\[[^\]]*\]\s*$/, ''); }
  function calDetails(e){
    const seen = {}; const out = [];
    String(e.desc || '').replace(/^詳細:\s*https?:\/\/\S+\s*/, '').split(/\n/).forEach(l => {
      const t = l.trim();
      if(/^https?:\/\/\S+\.(png|jpe?g|gif|webp|svg)(\?\S*)?$/i.test(t)) return;                 // 画像のURLだけの行は入れません
      if(/^(情報元|参照元|画像)\s*[:：]/.test(t)) return;
      if(/^https?:\/\//.test(t)){ if(seen[t]) return; seen[t] = 1; }
      out.push(l);
    });
    let d = out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1200);
    if(e.url && !seen[e.url]) d += '\n\n' + e.url;
    return d.trim();
  }
  function googleCalUrl(e, mobile){
    const o = occurrence(e);
    const dates = o.allDay ? (o.startK + '/' + o.endK) : (gTime(o.st) + '/' + gTime(o.en));
    return (mobile ? 'https://calendar.google.com/calendar/r/eventedit?text=' : 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=') + encodeURIComponent(calText(e)) + '&dates=' + dates +
      '&details=' + encodeURIComponent(calDetails(e)) + '&location=' + encodeURIComponent(e.location || '') + '&ctz=Asia%2FTokyo';
  }
  function gcalAppIntent(e){
    const u = googleCalUrl(e);
    return 'intent://' + u.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=' + encodeURIComponent(u) + ';end';
  }
  function androidIntent(e){
    const o = occurrence(e);
    const b = o.allDay ? Date.UTC(Math.floor(o.startK / 10000), Math.floor(o.startK / 100) % 100 - 1, o.startK % 100) : o.st;
    const en = o.allDay ? Date.UTC(Math.floor(o.endK / 10000), Math.floor(o.endK / 100) % 100 - 1, o.endK % 100) : o.en;
    const q = v => encodeURIComponent(String(v || '').slice(0, 900)).replace(/;/g, '%3B');
    return 'intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.item/event;' +
      'S.title=' + q(calText(e)) + ';S.eventLocation=' + q(e.location) + ';S.description=' + q(calDetails(e)) + ';' +
      'l.beginTime=' + b + ';l.endTime=' + en + ';' + (o.allDay ? 'B.allDay=true;' : '') +
      'S.browser_fallback_url=' + encodeURIComponent(googleCalUrl(e)) + ';end';
  }
  function openUrl(u, newTab){ if(typeof app.__edoOpenUrl === 'function') return app.__edoOpenUrl(u, newTab); if(newTab){ const w = window.open(u, '_blank', 'noopener'); if(w) return; } location.href = u; }
  async function registerEvent(e){
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    try{
      // Android：Chrome からは標準カレンダーの「予定を追加」画面を直接は呼び出せないため、
      //   Googleカレンダーアプリに予定作成リンク（render?action=TEMPLATE）を渡して、アプリの予定作成画面を開きます
      //   （r/eventedit だとアプリは開いても予定作成にならない／ブラウザ経由だとパソコン版の画面になるため）
      //   アプリが入っていないときは、ブラウザで予定作成画面を開きます
      if(android){ openUrl(gcalAppIntent(e)); toast('📅 Googleカレンダーの予定作成画面を開きました。「保存」を押すと登録できます'); return; }
      if(ios){ openUrl('data:text/calendar;charset=utf-8,' + encodeURIComponent(icsOf(e))); toast('📅「カレンダーに追加」を押すと登録できます'); return; }
      openUrl(googleCalUrl(e), true); toast('📅 Googleカレンダーの予定追加画面を開きました。「保存」を押すと登録できます');
    }catch(err){ console.warn('[v213]', err); }
  }

  // ---------- 【ver1.6.3】双六マップにも、今日から14日間のイベントを📅で表示 ----------
  let EV_LAYER = null, EV_LAYER_KEY = '';
  function showList(list){
    if(list.length === 1){ showDetail(list[0]); return; }
    let m = document.getElementById('edo-ev-modal');
    if(!m){ showDetail(list[0]); return showList(list); }
    const today = keyOfMs(Date.now());
    m.innerHTML = '<div class="bx" role="dialog" aria-modal="true"><div class="sc"><div class="tl">📅 この場所のイベント（' + list.length + '件）</div>' +
      list.map((e, i) => '<button type="button" class="pick' + (evEnded(e) ? ' edo-ev-ended' : '') + '" data-i="' + i + '"' + endAttr(e) + '><span class="pd">' + esc(fmtRange(e)) + '</span><span class="pn">' + esc(e.summary) + '</span></button>').join('') +
      '</div><div class="ft"><div class="bt"><button type="button" class="cl">閉じる</button></div></div></div>';
    m.classList.add('show');
    m.querySelector('.cl').onclick = () => m.classList.remove('show');
    m.querySelectorAll('.pick').forEach(b => b.onclick = () => showDetail(list[Number(b.getAttribute('data-i'))]));
  }
  function upcoming(){
    if(!EV) return [];
    const today = keyOfMs(Date.now()), days = []; for(let i = 0; i < CAL_PANELS * 2; i++) days.push(addDays(today, i));
    return EV.filter(e => e.geo && days.some(k => onDay(e, k)));
  }
  // 【ver1.6.3】📅は施設アイコンと同じ大きさ。施設（🎭など）と同じ場所なら、その施設のアイコンを📅にします
  function distM(a, b){ const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; }
  let GROUPS = [];
  // 【ver1.6.3】イベントは「その会場の施設」1つだけにつなぎます（近くのコンビニなど関係ない施設にはつなげません）
  //   ① 施設名がイベントの会場名・場所に入っている（または会場名が施設名に入っている）200m以内の施設 → いちばん近いもの
  //   ② ①がなければ、ほぼ同じ場所（25m以内）の施設だけ
  let ASSIGN = new Map();
  const norm = s => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s　・･\-－‐]/g, '').toLowerCase();
  function facName(m){ try{ const t = m.getTooltip && m.getTooltip(); const c = t && t.getContent(); return typeof c === 'string' ? c.replace(/<[^>]*>/g, '') : ((c && c.textContent) || ''); }catch(e){ return ''; } }
  function facKey(name, ll){ return norm(name) + '@' + (+ll.lat).toFixed(5) + ',' + (+ll.lng).toFixed(5); }
  function nameMatch(fname, g){
    const f = norm(fname); if(f.length < 2) return false;
    return g.evs.some(e => {
      const loc = norm(e.location) + '|' + norm(venueName(e)), v = norm(venueName(e));
      if(loc.indexOf(f) >= 0) return true;
      if(v.length < 3 || f.indexOf(v) < 0) return false;
      // 「サイゼリヤ アリオ葛西店」「デニーズ 葛西店」のような、会場の中のお店（店名＋会場名＋店）は会場そのものではありません
      if(/店$/.test(f) && f.endsWith(v + '店') && f.length > v.length + 1) return false;
      return true;
    });
  }
  // 場所IDのイベントを 名前のちがう近くの施設に付けてよいか：
  //   場所マスタで その場所IDの名前（元データでの名前も）が 施設の名前と同じなら付けます（同じ場所の別名）。
  //   マスタに無い場所IDのときは、これまでどおり付けます。
  function shareName(fname, g){
    const P = window.__EDO_PLACES, p = P && P.byId ? P.byId(g.pid) : null;
    if(!p) return true;
    const f = norm(fname);
    const names = [p.name].concat((p.refs || []).map(r => r && r.name)).map(norm).filter(x => x.length >= 2);
    return names.some(n => n === f || n.indexOf(f) >= 0 || f.indexOf(n) >= 0 && !(/店$/.test(f) && f.endsWith(n + '店') && f.length > n.length + 1));
  }
  function assignFacilities(markers){
    const byM = new Map();
    GROUPS.forEach(g => {
      let best = null, bd = Infinity;
      markers.forEach(m => { const d = distM(g.ll, m.getLatLng()); if(d <= 200 && d < bd && nameMatch(facName(m), g)){ bd = d; best = m; } });
      // 名前が一致しない近くの施設には、場所IDのあるイベント（施設として登録済みの会場）だけを付けます（BUSHBASH が近くのクリニックに付いていた問題）
      //   ただし場所マスタでその場所の名前とちがう施設（同じ建物の別のお店など）には付けません（アリオ葛西のイベントがデニーズ葛西店に付いていた問題）
      if(!best && g.pid) markers.forEach(m => { const d = distM(g.ll, m.getLatLng()); if(d <= 25 && d < bd && shareName(facName(m), g)){ bd = d; best = m; } });
      if(best){ if(!byM.has(best)) byM.set(best, []); byM.get(best).push(g); }
    });
    return byM;
  }
  function facilityMarkers(){
    const out = [];
    try{ (app._facilityMarkerByKey ? [...app._facilityMarkerByKey.values()] : []).forEach(m => { if(m && m.getLatLng && m._map === app.map) out.push(m); }); }catch(e){}
    return out;
  }
  function venueName(e){ const loc = String(e.location || '').trim(); const p = placeOf(e, e.desc); return (p.venue || loc.split(/[\s　]/)[0] || '').replace(/[（(][^）)]*[）)]\s*$/, '').trim(); }
  function paintFacility(m, g){
    const el = m.getElement && m.getElement(); if(!el) return;
    const poi = el.querySelector('.facility-poi'); if(!poi) return;
    if(g){
      if(poi.getAttribute('data-ev') !== String(g.evs.length)){
        if(!poi.hasAttribute('data-orig')){ const t = [...poi.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''); poi.setAttribute('data-orig', t); }
        [...poi.childNodes].filter(n => n.nodeType === 3).forEach(n => n.remove());
        poi.querySelector('.edo-ev-badge')?.remove();
        poi.insertBefore(document.createTextNode('📅'), poi.firstChild);
        if(g.evs.length > 1){ const b = document.createElement('b'); b.className = 'edo-ev-badge'; b.textContent = g.evs.length; poi.appendChild(b); }
        poi.setAttribute('data-ev', String(g.evs.length));
      }
    }else if(poi.hasAttribute('data-ev')){
      [...poi.childNodes].filter(n => n.nodeType === 3).forEach(n => n.remove());
      poi.querySelector('.edo-ev-badge')?.remove();
      poi.insertBefore(document.createTextNode(poi.getAttribute('data-orig') || ''), poi.firstChild);
      poi.removeAttribute('data-ev'); poi.removeAttribute('data-orig');
    }
  }
  function onMapLayer(e){ const id = e && (e.uid || e.summary); return !!id && (GROUPS || []).some(g => g.evs.some(x => (x.uid || x.summary) === id)); }
  function syncMapEvents(){
    try{
      if(!app.map || !window.L || !EV) return;
      const list = upcoming();
      const k = keyOfMs(Date.now()) + ':' + EV_AT + ':' + list.length;
      if(!(EV_LAYER && EV_LAYER._map === app.map && EV_LAYER_KEY === k)){
        if(EV_LAYER){ try{ EV_LAYER.remove(); }catch(e){} }
        EV_LAYER = L.layerGroup(); EV_LAYER_KEY = k;
        // 同じ会場（40m以内）のイベントは1つにまとめます
        const clusters = [];
        // 【ver1.7.0】場所IDがあるイベントは場所IDでまとめ、場所IDの無いイベント（どの施設にも当てはまらない会場）とは混ぜません
        list.forEach(e => { const ll = { lat:e.geo.lat, lng:e.geo.lng }, pid = e.placeId || ''; const c = clusters.find(c => pid ? c.pid === pid : (!c.pid && distM(c.ll, ll) <= 40)); if(c) c.evs.push(e); else clusters.push({ ll, pid, evs:[e] }); });
        GROUPS = clusters.map(c => {
          const evs = c.evs.sort((a, b) => (keyOfFirst(a) - keyOfFirst(b)) || (timeSort(a) - timeSort(b)));
          const ll = { lat:evs[0].geo.lat, lng:evs[0].geo.lng };
          let label = '';
          const vname = (c.pid && evs[0].placeName) || venueName(evs[0]) || 'イベント';
          try{ label = app._facilityLabelHtml ? app._facilityLabelHtml({ name:vname }, '🏛️') : ''; }catch(e){}
          const html = '<div class="facility-poi-wrap edo-ev-poi"><div class="facility-poi">📅' + (evs.length > 1 ? '<b class="edo-ev-badge">' + evs.length + '</b>' : '') + '</div>' + label + '</div>';
          const mk = L.marker([ll.lat, ll.lng], { icon:L.divIcon({ className:'facility-poi-icon', html, iconSize:[78, 78], iconAnchor:[39, 39] }), zIndexOffset:-90, keyboard:false, title:evs.map(e => e.summary).join(' / ') });
          // 場所IDのある会場（アリオ葛西など）は、施設と同じ「施設情報」の画面に 会場名・住所・イベントの一覧を出します
          mk.on('click', ev => { try{ if(ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent); }catch(_){} if(c.pid && app.showFacilityDetail) venueDetail(vname, evs, ll); else openGroup(evs); });
          EV_LAYER.addLayer(mk);
          return { ll, pid:c.pid, evs, mk, vname };
        });
        EV_LAYER.addTo(app.map);
      }
      // 施設と同じ場所：施設のアイコンを📅にして、別の📅は出しません
      const fac = facilityMarkers(), used = new Set(), byM = assignFacilities(fac);
      ASSIGN = new Map();
      fac.forEach(m => {
        const gs = byM.get(m) || [];
        const evs = gs.length ? [].concat(...gs.map(g => g.evs)).sort((a, b) => (keyOfFirst(a) - keyOfFirst(b)) || (timeSort(a) - timeSort(b))) : null;
        paintFacility(m, evs ? { evs } : null);
        if(evs){ gs.forEach(g => used.add(g)); ASSIGN.set(facKey(facName(m), m.getLatLng()), evs); }
      });
      GROUPS.forEach(g => {
        const hide = used.has(g);
        if(hide && EV_LAYER.hasLayer(g.mk)) EV_LAYER.removeLayer(g.mk);
        if(!hide && !EV_LAYER.hasLayer(g.mk)) EV_LAYER.addLayer(g.mk);
      });
      if(EV_MARK && EV_MARK.__ev && onMapLayer(EV_MARK.__ev)) clearMark();   // あとから地図の📅が出たら、小さいピンは消します
    }catch(err){ console.warn('[v213] map events', err); }
  }
  const orf = app.renderFacilityMarkers && app.renderFacilityMarkers.bind(app);
  if(orf){ app.renderFacilityMarkers = function(...a){ const r = orf(...a); try{ setTimeout(syncMapEvents, 0); }catch(e){} return r; }; }
  function openGroup(evs){ if(evs.length === 1) showDetail(evs[0]); else showList(evs); }
  function venueEmoji(name){ return /アリオ|イオン|ヨーカドー|モール|ショッピング|百貨店|デパート/.test(name) ? '🏬' : '🏛️'; }
  function venueDetail(name, evs, ll){
    const addr = String(evs[0].placeAddr || '').replace(/^東京都江戸川区/, '') || String(evs[0].location || '').trim();
    ASSIGN.set(facKey(name, ll), evs);
    try{ app.showFacilityDetail({ name, address:addr, lat:ll.lat, lng:ll.lng, emoji:venueEmoji(name) }); }catch(e){ openGroup(evs); }
  }
  // 施設の詳細：近くにイベントがあれば、1件ならイベントの詳細、2件以上なら住所の下にイベントの一覧を入れます
  const osf = app.showFacilityDetail && app.showFacilityDetail.bind(app);
  if(osf){
    app.showFacilityDetail = function(loc, ...rest){
      let evs0 = (loc && Number.isFinite(+loc.lat)) ? ASSIGN.get(facKey(loc.name, { lat:+loc.lat, lng:+loc.lng })) : null;
      if(!evs0 && loc && loc.name){ const pre = norm(loc.name) + '@'; for(const [k, v] of ASSIGN){ if(k.indexOf(pre) === 0){ evs0 = v; break; } } }
      const g = evs0 && evs0.length ? { evs:evs0 } : null;
      if(g && g.evs.length === 1){ showDetail(g.evs[0]); return; }
      const r = osf(loc, ...rest);
      try{
        document.getElementById('facility-events')?.remove();
        if(g){
          const box = document.createElement('div'); box.id = 'facility-events';
          box.innerHTML = '<div class="fe-h">📅 この場所のイベント（' + g.evs.length + '件）</div>' +
            g.evs.map((e, i) => '<button type="button" class="fe-pick' + (evEnded(e) ? ' edo-ev-ended' : '') + '" data-i="' + i + '"' + endAttr(e) + '><span class="pd">' + esc(fmtRange(e)) + '</span><span class="pn">' + esc(e.summary) + '</span></button>').join('');
          box.querySelectorAll('.fe-pick').forEach(b => b.onclick = () => showDetail(g.evs[Number(b.getAttribute('data-i'))]));
          const anchor = document.getElementById('facility-address-row') || document.getElementById('facility-modal-title');
          if(anchor){
            const after = anchor.id === 'facility-address-row' ? anchor : null;
            if(after) after.parentNode.insertBefore(box, after.nextSibling);
            else document.querySelector('#facility-modal .p-4.pt-3')?.prepend(box);
          }
        }
      }catch(err){ console.warn('[v213] facility events', err); }
      return r;
    };
  }
  // 14日のうち最初に開催される日（並べ替え用）
  function keyOfFirst(e){ const today = keyOfMs(Date.now()); for(let i = 0; i < CAL_PANELS * 2; i++){ const k = addDays(today, i); if(onDay(e, k)) return k; } return 99999999; }
  loadEvents().then(syncMapEvents).catch(() => {});
  setInterval(() => { if(EV && Date.now() - EV_AT > 30 * 60000) loadEvents().catch(() => {}); syncMapEvents(); }, 2000);

  // ---------- 【ver1.6.3】空の旅（✈️🚁）のあいだに乗り物が変わってしまう不具合 ----------
  //   飛んでいる最中に緑マスに止まると、緑マスの「乗り物を獲得！」で 🚗 などに上書きされ、
  //   飛んだまま（直線移動のまま）乗り物だけ変わっていました。
  //   ・飛んでいるあいだは緑マスのイベントは起きません（「空の旅」の案内だけ出します）
  //   ・念のため、飛んでいるのに乗り物が ✈️🚁 以外になっていたら、元の機体に戻します
  const FLY_DEF = { '✈️':{ emoji:'✈️', name:'飛行機', mult:3 }, '🚁':{ emoji:'🚁', name:'ヘリコプター', mult:2 } };
  const isFlyEmoji = v => !!(v && (v.emoji === '✈️' || v.emoji === '🚁'));
  function fixFlying(){
    (app.players || []).forEach(p => {
      if(!p || !p.isFlying) return;
      if(isFlyEmoji(p.vehicle)){ p.__flyVehicle = p.vehicle; return; }
      const v = (p.__flyVehicle && isFlyEmoji(p.__flyVehicle)) ? p.__flyVehicle : (p.pendingPlaneMission ? FLY_DEF['✈️'] : FLY_DEF['✈️']);
      console.warn('[v213] 飛行中の乗り物を元に戻しました', p.name, p.vehicle && p.vehicle.emoji, '→', v.emoji);
      p.vehicle = Object.assign({}, v); p.__flyVehicle = p.vehicle;
      try{ app.setPlayerIconState && app.setPlayerIconState(p, {}); }catch(e){}
      try{ app.updateHUD && app.updateHUD(); }catch(e){}
    });
  }
  const og = app.resolveGreenEvent && app.resolveGreenEvent.bind(app);
  if(og){
    app.resolveGreenEvent = function(player, ...rest){
      if(player && player.isFlying){
        const em = isFlyEmoji(player.vehicle) ? player.vehicle.emoji : (player.__flyVehicle && player.__flyVehicle.emoji) || '✈️';
        fixFlying();
        try{ this.addLog && this.addLog('🟢 [空の旅] ' + player.name + '：緑マスの上空を通過（飛んでいるあいだは緑マスのイベントはありません）'); }catch(e){}
        return this.showEventModal(em + ' 空の旅', '眼下に緑マスが見えましたが、そのまま上空を通過しました。', '飛んでいるあいだは緑マスのイベントはありません', { icon:em, type:'green' });
      }
      return og(player, ...rest);
    };
  }
  const ogf = app.grantFlight && app.grantFlight.bind(app);
  if(ogf){ app.grantFlight = async function(player, ...rest){ const r = await ogf(player, ...rest); try{ if(player && isFlyEmoji(player.vehicle)) player.__flyVehicle = player.vehicle; }catch(e){} return r; }; }
  ['finishTurn', 'landOnSpot', 'rollDice'].forEach(fn => {
    const o = app[fn] && app[fn].bind(app); if(!o) return;
    app[fn] = function(...a){ try{ fixFlying(); }catch(e){} return o(...a); };
  });
  setInterval(() => { try{ fixFlying(); }catch(e){} }, 1500);

  // ---------- 【ver1.6.3】双六画面：「🎲サイコロを振る」ボタン → 「📅 今日のイベント」ボタン ----------
  //   ・押すと、アイテム一覧と同じ位置・同じ大きさで、今日のイベント（日付・六曜・天気・注意報つき）を表示
  //   ・サイコロは中央の ⚀ をタップして振ります。自分の番になったら ⚀ の上に「🎲サイコロを振る」の吹き出しを3秒
  function todayPanel(){
    let el = document.getElementById('edo-today-ev');
    if(!el){
      el = document.createElement('div'); el.id = 'edo-today-ev'; el.className = 'edo-cal-panel edo-cal-pop';
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        const b = ev.target.closest && ev.target.closest('.ev'); if(!b) return;
        if(TSW && TSW.moved) return;
        const e = (EV || []).find(x => (x.uid || x.summary) === b.getAttribute('data-uid')); if(e) jumpTo(e, TDAY === 0);
      });
      // 【ver1.6.3】左右スワイプで今日から14日間（1日ずつ）
      const sx = (x, y) => { TSW = { x, y, dx:0, h:null, moved:false }; };
      const mv = (x, y) => {
        if(!TSW) return false; const dx = x - TSW.x, dy = y - TSW.y;
        if(TSW.h == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) TSW.h = Math.abs(dx) > Math.abs(dy) * 1.1;
        if(!TSW.h) return false;
        TSW.moved = true; TSW.dx = dx;
        const c = el.querySelector('.col'); if(c){ c.style.transition = 'none'; c.style.transform = 'translateX(' + dx + 'px)'; c.style.opacity = String(Math.max(.35, 1 - Math.abs(dx) / 400)); }
        return true;
      };
      const ed = () => {
        if(!TSW) return; const d = TSW;
        if(d.h && d.moved){
          const n = Math.abs(d.dx) > 50 ? TDAY + (d.dx < 0 ? 1 : -1) : TDAY;
          if(n !== TDAY && n >= 0 && n < CAL_PANELS * 2) slideToday(n, d.dx < 0 ? 1 : -1);
          else { const c = el.querySelector('.col'); if(c){ c.style.transition = 'transform .2s, opacity .2s'; c.style.transform = ''; c.style.opacity = ''; } }
        }
        setTimeout(() => { if(TSW === d) TSW = null; }, 30);
      };
      el.addEventListener('touchstart', e => { if(e.touches.length === 1) sx(e.touches[0].clientX, e.touches[0].clientY); }, { passive:true });
      el.addEventListener('touchmove', e => { if(mv(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive:false });
      el.addEventListener('touchend', ed, { passive:true }); el.addEventListener('touchcancel', ed, { passive:true });
      el.addEventListener('pointerdown', e => { if(e.pointerType !== 'touch') sx(e.clientX, e.clientY); });
      el.addEventListener('pointermove', e => { if(e.pointerType !== 'touch' && TSW) mv(e.clientX, e.clientY); });
      el.addEventListener('pointerup', e => { if(e.pointerType !== 'touch') ed(); });
      document.body.appendChild(el);
    }
    return el;
  }
  // 【ver1.6.3】今日のイベントをタップ → その場所へ地図をジャンプして詳細を表示（閉じたら自分のコマへ戻ります）
  function jumpTo(e, isToday){
    closeToday();
    if(e.geo && app.map){
      try{
        app.map.setView([e.geo.lat, e.geo.lng], Math.max(16, Math.min(18, app.map.getZoom ? app.map.getZoom() : 17)), { animate:false });
        app.map.panBy([0, Math.round(window.innerHeight * 0.22)], { animate:false });   // 場所が画面の上のほうに見えるように（下は詳細）
      }catch(err){}
    }
    showDetail(e);
    const m = document.getElementById('edo-ev-modal'); if(!m) return;
    m.classList.add('jump');
    // 閉じても地図はイベント会場の場所のまま（自分のコマへは戻しません）
    if(isToday) tryLucky(e, m);   // ラッキーイベントは「今日」のページのイベントだけ
  }

  // ---------- 【ver1.6.3】今日のイベントの「当たり」：1日1回、今日のイベントの中から1つだけ ----------
  //   当たりのイベントの詳細を「今日のイベント」から開くと、のりもの（🚲🚗🚃🚅）がもらえます（次のサイコロ1回だけ倍）
  const LUCKY_KEY = 'edogawa_lucky_event_v1';
  const LUCKY_ODDS = [ { emoji:'🚲', name:'自転車', mult:2, p:.50 }, { emoji:'🚗', name:'自動車', mult:3, p:.30 }, { emoji:'🚃', name:'電車', mult:4, p:.15 }, { emoji:'🚅', name:'新幹線', mult:5, p:.05 } ];
  function luckyState(){ try{ return JSON.parse(localStorage.getItem(LUCKY_KEY) || 'null') || {}; }catch(e){ return {}; } }
  function luckySave(o){ try{ localStorage.setItem(LUCKY_KEY, JSON.stringify(o)); }catch(e){} }
  function luckyUid(){
    const k = keyOfMs(Date.now()), st = luckyState(), evs = EV ? eventsOn(EV, k) : [];
    if(!evs.length) return null;
    const ids = evs.map(e => e.uid || e.summary);
    if(st.day === k && ids.indexOf(st.uid) >= 0) return st;
    const o = { day:k, uid:ids[Math.floor(Math.random() * ids.length)], claimed:false };   // その日の当たりを1つだけ決めます
    luckySave(o); return o;
  }
  function localPlayer(){
    const ps = (app.players || []).filter(Boolean);
    const cur = ps[app.currentPlayerIndex || 0];
    const mine = p => p && !p.isCpu && (!app.myUid || !p.uid || p.uid === app.myUid);
    return mine(cur) ? cur : (ps.find(mine) || null);
  }
  function pickVehicle(){
    let r = Math.random() * LUCKY_ODDS.reduce((a, v) => a + v.p, 0);
    for(const v of LUCKY_ODDS){ r -= v.p; if(r < 0) return v; }
    return LUCKY_ODDS[0];
  }
  function tryLucky(e, m){
    try{
      const lobby = document.getElementById('lobby-screen');
      if(!lobby || !lobby.classList.contains('hidden') || document.body.classList.contains('edo-visited-only')) return;   // 双六の画面だけ
      const st = luckyUid(); if(!st || st.claimed || st.uid !== (e.uid || e.summary)) return;
      const p = localPlayer(); if(!p || p.isFlying || p.wheelchairTurns > 0) return;                              // 飛んでいるあいだ・車椅子🦽のあいだは、あとで受け取れます
      const v = pickVehicle();
      p.vehicle = { emoji:v.emoji, name:v.name, mult:v.mult };
      st.claimed = true; st.got = v.emoji; luckySave(st);
      try{ app.setPlayerIconState && app.setPlayerIconState(p, { bubbleText:v.emoji + ' ゲット！' }); }catch(err){}
      try{ app.addLog && app.addLog('🎉 [今日のイベント] ' + p.name + ' は「' + e.summary.replace(/\s*\[[^\]]*\]\s*$/, '') + '」で ' + v.emoji + ' ' + v.name + '（次のサイコロ' + v.mult + '倍・1回限り）を獲得！'); }catch(err){}
      try{ app.updateHUD && app.updateHUD(); app.saveGameState && app.saveGameState(); }catch(err){}
      try{ window.sound && sound.playChime && sound.playChime(); }catch(err){}
      const sc = m.querySelector('.sc');
      if(sc){
        const b = document.createElement('div'); b.className = 'lucky';
        b.innerHTML = '<div class="lk1">🎉 ラッキーイベント！</div><div class="lk2"><span class="ve">' + v.emoji + '</span><span><b>' + esc(v.name) + '</b> をゲット！<small>次のサイコロ【1回限り】出目が' + v.mult + '倍</small></span></div>';
        sc.insertBefore(b, sc.querySelector('.tl'));
      }
    }catch(err){ console.warn('[v213] lucky', err); }
  }
  let TDAY = 0, TSW = null;
  function renderToday(keepScroll){
    const el = document.getElementById('edo-today-ev'); if(!el) return;
    const k = addDays(keyOfMs(Date.now()), TDAY), evs = EV ? eventsOn(EV, k) : null;
    const keep = keepScroll === false ? 0 : ((el.querySelector('.ls') || {}).scrollTop || 0);
    const dots = '<div class="tdots">' + Array.from({ length:CAL_PANELS * 2 }, (_, i) => '<i' + (i === TDAY ? ' class="on"' : '') + '></i>').join('') + '</div>';
    el.innerHTML = '<div class="col" data-k="' + k + '"><div class="hd">' + dayHead(k, WX) + '</div><div class="ls">' + dayList(k, evs, TDAY === 0 ? WN : null) + '</div></div>' + dots;
    const ls = el.querySelector('.ls'); if(ls && keep) ls.scrollTop = keep;
  }
  // 日ごとに件数がちがっても枠の大きさが変わらないよう、開いたときの高さ（最低240px）で固定します
  let MEASURING = false;
  function itemListSize(){
    const max = window.innerHeight * 0.56;
    const ib = document.getElementById('edo-item-btn');
    if(!ib || ib.getBoundingClientRect().width < 10) return { h:max, w:0 };
    let il = document.getElementById('edo-item-list');
    const wasOpen = !!(il && il.classList.contains('show'));
    MEASURING = true;
    try{
      if(!il){ ib.click(); il = document.getElementById('edo-item-list'); }           // まだ作られていなければ一度だけ作ります（すぐ閉じます）
      if(!il) return { h:max, w:0 };
      const vis = il.style.visibility; il.style.visibility = 'hidden';
      if(!il.classList.contains('show')){ ib.click(); }                                // 中身を最新にして開く
      const r = il.getBoundingClientRect();
      if(!wasOpen) il.classList.remove('show');
      il.style.visibility = vis;
      return { h:Math.min(max, r.height || max), w:r.width || 0 };
    }catch(e){ return { h:max, w:0 }; }
    finally{ MEASURING = false; }
  }
  function lockTodayHeight(){
    const el = document.getElementById('edo-today-ev'); if(!el) return;
    // 【ver1.6.3】「🎒アイテム」の一覧と同じ高さ・幅にそろえます（アイテムがないときは、一覧の最大の高さ＝画面の56%）
    const h = itemListSize();
    el.style.setProperty('height', Math.round(h.h) + 'px', 'important');
    if(h.w) el.style.width = Math.round(h.w) + 'px';
  }
  function slideToday(n, dir){
    const el = document.getElementById('edo-today-ev'); if(!el) return;
    TDAY = Math.max(0, Math.min(CAL_PANELS * 2 - 1, n));
    renderToday(false);
    const c = el.querySelector('.col');
    if(c){ c.style.transition = 'none'; c.style.transform = 'translateX(' + (dir * 60) + 'px)'; c.style.opacity = '.3'; void c.offsetWidth; c.style.transition = 'transform .22s ease-out, opacity .22s'; c.style.transform = ''; c.style.opacity = ''; }
  }
  function placeToday(){
    const el = document.getElementById('edo-today-ev'); if(!el) return;
    // アイテム一覧と同じ置き方（アイテムボタンの上・右そろえ）。アイテムボタンが出ていないときは「今日のイベント」ボタンの上
    const ib = document.getElementById('edo-item-btn'), tb = document.getElementById('edo-today-btn');
    const ref = (ib && ib.getBoundingClientRect().width > 10) ? ib : tb; if(!ref) return;
    const r = ref.getBoundingClientRect(), w = Math.min(window.innerWidth - 16, Math.max(r.width, 300));
    el.style.width = w + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
    el.style.bottom = (window.innerHeight - r.top + 6) + 'px';
  }
  function openToday(){
    const el = todayPanel();
    try{ document.getElementById('edo-item-list')?.classList.remove('show'); }catch(e){}
    TDAY = 0; el.style.height = ''; renderToday(false); placeToday(); el.classList.add('show'); lockTodayHeight();
    Promise.all([loadEvents().catch(() => { EV_ERR = true; }), loadWeather().catch(() => {}), loadWarnings().catch(() => {})]).then(() => { if(el.classList.contains('show')){ renderToday(); if(TDAY === 0) lockTodayHeight(); } });
  }
  function closeToday(){ document.getElementById('edo-today-ev')?.classList.remove('show'); }
  document.addEventListener('click', ev => {
    const el = document.getElementById('edo-today-ev'); if(!el || !el.classList.contains('show') || MEASURING) return;
    if(ev.target.closest && (ev.target.closest('#edo-today-ev') || ev.target.closest('#edo-today-btn') || ev.target.closest('#edo-ev-modal'))) return;
    closeToday();
  }, true);
  window.addEventListener('resize', placeToday);
  function ensureTodayBtn(){
    const roll = document.getElementById('roll-dice-btn'); if(!roll || !roll.parentElement) return;
    let b = document.getElementById('edo-today-btn');
    if(!b){
      b = document.createElement('button'); b.type = 'button'; b.id = 'edo-today-btn';
      b.innerHTML = '<span class="e">📅</span><span>今日のイベント</span>';
      b.addEventListener('click', ev => { ev.stopPropagation(); const el = document.getElementById('edo-today-ev'); if(el && el.classList.contains('show')) closeToday(); else openToday(); });
    }
    if(b.previousElementSibling !== roll || b.parentElement !== roll.parentElement) roll.parentElement.insertBefore(b, roll.nextSibling);
    if(!document.body.classList.contains('edo-today-mode')) document.body.classList.add('edo-today-mode');
  }
  // サイコロの吹き出し（自分の番になったら3秒）
  let CAN_ROLL = false, CAN_SINCE = 0, BUB_T = 0;
  function diceBubble(){
    const dice = document.getElementById('dice-cube') || document.getElementById('dice-footer-container'); if(!dice) return;
    let bb = document.getElementById('edo-dice-bubble');
    if(!bb){ bb = document.createElement('div'); bb.id = 'edo-dice-bubble'; bb.addEventListener('click', () => { bb.classList.remove('show'); try{ app.rollDice(); }catch(e){} }); document.body.appendChild(bb); }
    const p = (app.players || [])[app.currentPlayerIndex || 0];
    const v = p && p.vehicle && p.vehicle.emoji && !p.isFlying ? '<small>乗物 ' + p.vehicle.emoji + '（' + (p.vehicle.mult || '') + '倍）</small>' : '';
    bb.innerHTML = '<span>🎲サイコロを振る</span>' + v;
    const r = dice.getBoundingClientRect();
    bb.style.left = (r.left + r.width / 2) + 'px';
    bb.style.bottom = (window.innerHeight - r.top + 10) + 'px';
    bb.classList.add('show');
    // 【ver1.7.0】▼は吹き出しと同じ色に（背景色のテーマで吹き出しの色が変わっても合わせます）
    try{ const bg = getComputedStyle(bb).backgroundColor; if(bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) bb.style.setProperty('--edo-bb-bg', bg); }catch(e){}
    clearTimeout(BUB_T); BUB_T = setTimeout(() => bb.classList.remove('show'), 3000);
  }
  setInterval(() => {
    try{
      ensureTodayBtn();
      const roll = document.getElementById('roll-dice-btn');
      const lobby = document.getElementById('lobby-screen');
      const vis = id => { const e = document.getElementById(id); return !!(e && !e.classList.contains('hidden') && e.offsetParent !== null); };
      const covered = vis('event-modal') || vis('goal-modal') || !!document.querySelector('.ft-box') && !!document.querySelector('.ft-box').offsetParent || (document.getElementById('edo-ev-modal') || {}).classList?.contains('show') || (document.getElementById('edo-today-ev') || {}).classList?.contains('show') || (document.getElementById('edo-item-list') || {}).classList?.contains('show');
      const dc = document.getElementById('dice-cube');
      const can = !!(roll && !roll.disabled && lobby && lobby.classList.contains('hidden') && !document.body.classList.contains('edo-visited-only') &&
        dc && dc.getBoundingClientRect().width > 10 && !app.isRolling && (typeof app.canActNow !== 'function' || app.canActNow()) && !covered);
      // 自分の番になって 1.8秒そのまま（モーダルなどが出てこない）なら、吹き出しを出します
      if(can){ if(!CAN_SINCE) CAN_SINCE = Date.now(); if(!CAN_ROLL && Date.now() - CAN_SINCE >= 1800){ CAN_ROLL = true; diceBubble(); } }
      else{ CAN_SINCE = 0; CAN_ROLL = false; const bb = document.getElementById('edo-dice-bubble'); if(bb) bb.classList.remove('show'); }
      const el = document.getElementById('edo-today-ev'); if(el && el.classList.contains('show')) placeToday();
    }catch(e){}
  }, 300);
  setInterval(() => { const el = document.getElementById('edo-today-ev'); if(el && el.classList.contains('show')) renderToday(); }, 60000);

  // 点検用
  window.__EDOGAWA_CAL = { isPlaceholderImg, googleCalUrl, gcalAppIntent, androidIntent, occurrence, _setEV:t => { EV = parseICS(t); EV_AT = Date.now(); placeFix(EV); syncMapEvents(); }, groups:() => GROUPS, luckyUid, luckyState, LUCKY_ODDS, pickVehicle, openToday, closeToday, diceBubble, syncMapEvents, upcoming, fixFlying, mapLayer:() => EV_LAYER, parseICS, eventsOn, rokuyo, holidayName, onDay, wIcon, render:renderCal, go:i => go(i), state:() => ({ idx:IDX, events:EV ? EV.length : null, wx:WX, wn:WN }), icsOf, openEvent, keyOfMs, addDays, todayHead };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v214 ==== */
try{

/* 【ver1.6.3】取得情報：「所持金の推移」と「江戸川双六占い館」のあいだに、直近の予定（スケジュール）枠
   ・次ターンの収入（不動産の最大収入）と、新庁舎の工事・宝くじ・固定資産税・速報 江戸川ニュース・メトロセブンの
     いちばん近い予定を、近い順に並べます（ターン数は右揃え）
   ・その下の「投稿」「ゴール」「不動産」「御朱印」は 2列2行のボタンにします */
(function(){
  "use strict";
  const app = window.EdogawaSugoroku; if(!app) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const yen = n => '￥' + Math.round(Number(n) || 0).toLocaleString('ja-JP');
  const T = () => Math.max(0, Math.floor(Number(app.turnCount) || 0));
  const isMine = p => !!p && !p.isCpu && !p.remoteHuman && (!app.myUid || p.uid === app.myUid);
  function me(){ const ps = app.players || []; return ps.find(isMine) || ps[app.currentPlayerIdx] || ps[0] || null; }
  const blocked = k => { try{ return !!(app.familyBlocked && app.familyBlocked(k)); }catch(e){ return false; } };
  const MAX = 6;

  function nextTurn(from, test, limit){ for(let t = from + 1; t <= from + (limit || 400); t++) if(test(t)) return t; return -1; }

  function schedule(){
    const p = me(); const t = T(); const rows = []; const add = (left, ic, text, sub) => { if(left > 0) rows.push({ left, ic, text, sub }); };
    // 不動産の収入（毎ターン）
    let income = null;
    try{
      const props = Array.isArray(p && p.properties) ? p.properties : [];
      if(props.length){ const base = app.propertyTaxCalc ? app.propertyTaxCalc(p).base : props.reduce((s, x) => s + (app.propertyIncome ? app.propertyIncome(x) : 0), 0); if(base > 0) income = { ic:'🏠', text:'最大＋' + yen(base) + 'の収入', sub:'（毎ターン）' }; }
    }catch(e){}
    // 江戸川区役所 新庁舎
    try{
      if(app.cityHallStart && app.cityHallStage){
        const s = app.cityHallStart(), st = app.cityHallStage(t);
        if(st < 0) add(s - t, '🏛️', '江戸川区役所 新庁舎 建設決定');
        else if(st < 10){ const k = st + 1, at = s + k * 10; add(at - t, k >= 10 ? '🏛️' : '🏗️', k >= 10 ? '江戸川区役所 新庁舎 完成' : '江戸川区役所 新庁舎 建設中 ' + k * 10 + '％'); }
      }
    }catch(e){}
    // 江戸川ジャンボ宝くじ（30ターンごと：売り場 → 30ターン後に抽選会）
    try{
      if(app.lotteryPhaseFor && !blocked('lottery')){
        const shop = nextTurn(t, x => app.lotteryPhaseFor(x) === 'shop', 200);
        if(shop > 0) add(shop - t, '🎫', '江戸川ジャンボ宝くじ 発売');
        const L = app.lotteryStore ? app.lotteryStore(p) : null;
        const n = L ? (Number(L.renban) || 0) + (Number(L.bara) || 0) : 0;
        if(n > 0){ const draw = nextTurn(t, x => app.lotteryPhaseFor(x) === 'draw', 200); if(draw > 0) add(draw - t, '🎊', '宝くじ抽選会', '（連番' + (Number(L.renban) || 0) + '枚｜バラ' + (Number(L.bara) || 0) + '枚）'); }
      }
    }catch(e){}
    // 固定資産税（自分の番12回ごと）
    try{
      if(app.propertyTaxCalc && app.propertyTaxLeft && p){ const tx = app.propertyTaxCalc(p); if(tx.total > 0) add(app.propertyTaxLeft(p), '🏛️', '固定資産税の納付 ' + yen(tx.total)); }
    }catch(e){}
    // 速報 江戸川ニュース（LINEアプリの中のブラウザではお休み）
    try{
      const line = app.isLineBrowser && app.isLineBrowser();
      if(app.newsTurnFor && !line && !(app.isMultiplayer && !app.isHost)){ const nt = nextTurn(t, app.newsTurnFor, 200); if(nt > 0) add(nt - t, '📺', '速報 江戸川ニュース'); }
    }catch(e){}
    // メトロセブン
    try{
      if(app.metro7StatusState){
        const s = app.metro7StatusState();
        if(!s.multi && !s.planned) add(s.planTurn - s.T, '🚧', 'メトロセブン 着工');
        else if(s.next) add(s.next.left, '🚇', 'メトロセブン ' + s.next.from + '〜' + s.next.to + ' 開通');
        else if(s.all || s.multi){ const n = (s.order || []).filter(x => x !== '東新小岩').length; rows.push({ left:Infinity, label:'全線開通', ic:'🚇', text:'メトロセブン 運行中', sub:'（' + n + '駅）', line2:(s.order[0] || '') + ' ⇔ ' + (s.order[s.order.length - 1] || ''), m7:true }); }
        rows.forEach(r => { if(/メトロセブン/.test(r.text)) r.m7 = true; });
      }
    }catch(e){}
    rows.sort((a, b) => a.left - b.left);
    const cap = MAX - (income ? 1 : 0); let out = rows.slice(0, cap);
    const m7 = rows.find(r => r.m7); if(m7 && out.indexOf(m7) < 0) out = out.slice(0, cap - 1).concat([m7]);   // メトロセブンは必ず入れます
    return { income, rows:out };
  }
  app.edoScheduleRows = schedule;

  function render(host){
    const s = schedule();
    const line = (l, r) => '<div class="sch-l">' + l + '</div><div class="sch-r">' + r + '</div>';
    let h = '';
    if(s.income) h += line('次ターン', esc(s.income.ic) + ' ' + esc(s.income.text) + '<small>' + esc(s.income.sub) + '</small>');
    s.rows.forEach(r => { h += line(r.label ? esc(r.label) : 'あと<b>' + r.left + '</b>ターン', esc(r.ic) + ' ' + esc(r.text) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + (r.line2 ? '<span class="sch-2">' + esc(r.line2) + '</span>' : '')); });
    if(!h) h = '<div class="sch-none">直近の予定はありません</div>';
    host.innerHTML = '<div class="sch-t">🗓️ これからの予定<small>（' + T() + 'ターン目）</small></div><div class="sch-g">' + h + '</div>';
  }

  const TIERS = [['p1_front_back', '１等前後賞'], ['p1', '１等'], ['p2', '２等'], ['p3', '３等'], ['p4', '４等'], ['p5', '５等'], ['p6', '６等']];
  function bestTier(){ try{ const L = app.lotteryStore ? app.lotteryStore(me()) : null; const h = (L && L.history) || {}; const t = TIERS.find(x => (Number(h[x[0]]) || 0) > 0); return t ? '当選' + t[1] : '当選なし'; }catch(e){ return '当選なし'; } }
  const icOf = b => ((b.querySelector('.edo-ms-ic') || {}).textContent || '').trim();
  function simple(b, text){
    const ic = b.querySelector('.edo-ms-ic');
    [...b.children].forEach(c => { if(c !== ic) c.remove(); });
    const tx = document.createElement('span'); tx.className = 'edo-ms-tx'; tx.innerHTML = '<span class="edo-ms-t1">' + esc(text) + '</span>';
    b.appendChild(tx); b.classList.add('edo-ms-cell');
  }
  function grid(box){
    if(!box || box.querySelector('.edo-ms-grid')) return;
    const items = () => [...box.children].filter(b => b.classList && b.classList.contains('edo-ms-item'));
    // 1段目・2段目：投稿／ゴール、御朱印／不動産
    const want = ['📌', '🏁', '📿', '🏠'];
    const its = want.map(ic => items().find(b => icOf(b) === ic)).filter(Boolean);
    if(its.length >= 2){
      const wrap = document.createElement('div'); wrap.className = 'edo-ms-grid';
      box.insertBefore(wrap, its[0]);
      its.forEach(b => { b.classList.add('edo-ms-cell'); wrap.appendChild(b); });
    }
    // 3段目：宝くじ（いちばん高い当選）／獲得バッジ
    const lot = items().find(b => icOf(b) === '🎫');
    const bad = box.querySelector('.edo-ms-badge');
    if(lot || bad){
      const wrap = document.createElement('div'); wrap.className = 'edo-ms-grid edo-ms-grid2';
      box.insertBefore(wrap, lot || bad);
      if(lot){ simple(lot, bestTier()); lot.setAttribute('aria-label', '宝くじ ' + bestTier()); wrap.appendChild(lot); }
      if(bad){ const m = /(\d+)\s*\/\s*(\d+)/.exec(bad.textContent || ''); simple(bad, 'バッジ ' + (m ? m[1] + '/' + m[2] : '')); wrap.appendChild(bad); }
    }
  }

  // 【ver1.7.0】占い館：マイページの題名の右に「✡️ ラッキーカラー：◯」のボタン（タップで占い）。一覧の「江戸川双六占い館」は出しません
  function luckyHead(items){
    const head = document.querySelector('#edo-menu-sheet .edo-ms-head'); if(!head) return;
    const fo = items.querySelector('.edo-ms-fortune');
    const t2 = fo ? ((fo.querySelector('.edo-ms-t2') || {}).textContent || '') : '';
    if(fo) fo.remove();
    const m = /ラッキーカラー[：:]\s*(\S+)/.exec(t2);
    let b = head.querySelector('.edo-ms-lucky');
    if(!b){
      b = document.createElement('button'); b.type = 'button'; b.className = 'edo-ms-lucky';
      const title = head.querySelector('.edo-ms-title');
      if(title) title.insertAdjacentElement('afterend', b); else head.insertBefore(b, head.firstChild);
      b.onclick = ev => { ev.stopPropagation(); try{ app.closeGameMenuSheet(); }catch(e){} try{ app.openFortune && app.openFortune(true); }catch(e){ console.warn('[v214]', e); } };
    }
    b.textContent = m ? '✡️ ラッキーカラー：' + m[1] : '✡️ 今日の占い';
    b.style.display = typeof app.openFortune === 'function' ? '' : 'none';
  }
  const orig = app.openGameMenuSheet;
  if(typeof orig === 'function') app.openGameMenuSheet = function(){
    const r = orig.apply(this, arguments);
    try{
      const items = document.getElementById('edo-ms-items'); if(!items) return r;
      let host = document.getElementById('edo-schedule');
      if(!host){ host = document.createElement('div'); host.id = 'edo-schedule'; host.setAttribute('data-edo-norc', '1'); }
      items.parentNode.insertBefore(host, items);
      render(host);
      grid(items);
      luckyHead(items);
    }catch(e){ console.warn('[v214]', e); }
    return r;
  };
  // 【ver1.7.0】自分の番のとき、左下の「あなたの番です」の枠をタップしてもマイページを開きます
  function activeBox(){ const f = document.getElementById('active-player-footer'); if(f) return f; const av = document.getElementById('active-player-avatar'); return av ? av.parentElement : null; }
  function myTurnNow(){
    const cp = (app.players || [])[app.currentPlayerIdx];
    if(!isMine(cp)) return false;
    if(document.body.classList.contains('edo-visited-only')) return false;
    const lob = document.getElementById('lobby-screen'); if(lob && !lob.classList.contains('hidden')) return false;
    return true;
  }
  document.addEventListener('click', ev => {
    const box = activeBox(); if(!box || !box.contains(ev.target)) return;
    if(!myTurnNow() || typeof app.openGameMenuSheet !== 'function') return;
    ev.preventDefault(); ev.stopPropagation();
    try{ app.openGameMenuSheet(); }catch(e){ console.warn('[v214]', e); }
  }, true);
  setInterval(() => { try{ const box = activeBox(); if(box) box.classList.toggle('edo-my-tap', myTurnNow()); }catch(e){} }, 800);
  // 【ver1.7.0】マイページから開いた画面（占い・ゴール・不動産・御朱印・宝くじ・バッジ・新庁舎・メトロセブン・投稿など）を
  //   「✕」や「戻る」で閉じたら、マイページを開いた状態に戻します（マイページの前に各画面が開くイメージ）
  const SHEET = () => document.getElementById('edo-menu-sheet');
  const sheetOpen = () => { const m = SHEET(); return !!m && m.classList.contains('show'); };
  function bigVisible(el){
    try{
      if(!el || el.nodeType !== 1 || !el.isConnected) return false;
      const cs = getComputedStyle(el);
      if(cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0 || el.classList.contains('hidden')) return false;
      if(cs.position !== 'fixed' && cs.position !== 'absolute') return false;
      const r = el.getBoundingClientRect();
      return r.width * r.height >= window.innerWidth * window.innerHeight * 0.2;
    }catch(e){ return false; }
  }
  const SKIP_IDS = /^(edo-menu-sheet|lobby-screen|game-screen|edogawa-stat-toast|edo-center-note|edo-ev-toast|map|edo-intro-lock)$/;
  function overlays(){ return [...document.body.children].filter(el => !SKIP_IDS.test(el.id || '') && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && el.tagName !== 'HEADER' && el.tagName !== 'FOOTER' && el.tagName !== 'MAIN' && bigVisible(el)); }
  let RET = null;
  function startReturn(){
    const before = new Set(overlays());
    RET = { before, tracked:new Set(), visited:false, t0:Date.now(), seen:false };
    armRet();
  }
  function tickReturn(){
    if(!RET) return;
    try{
      const now = Date.now();
      if(sheetOpen()){ if(now - RET.t0 > 1500) RET = null; return; }        // 自分でマイページを開きなおしたら終わり
      const lob = document.getElementById('lobby-screen'); if(lob && !lob.classList.contains('hidden')){ RET = null; return; }
      const vis = document.body.classList.contains('edo-visited-only');
      if(vis){ RET.visited = true; RET.seen = true; }
      // いちばん手前（z-index が大きい）に開いた画面を追いかけます（ゲームのほかのお知らせは対象にしません）
      const zi = el => { const z = parseInt(getComputedStyle(el).zIndex, 10); return isFinite(z) ? z : 0; };
      const fresh = overlays().filter(el => !RET.before.has(el) && !RET.tracked.has(el));
      if(fresh.length){
        if(!RET.tracked.size){ if(now - RET.t0 < 2500){ const top = Math.max(...fresh.map(zi)); fresh.filter(el => zi(el) >= top).forEach(el => RET.tracked.add(el)); } }
        else{ const low = Math.min(...[...RET.tracked].map(zi)); if([...RET.tracked].some(bigVisible)) fresh.filter(el => zi(el) >= low).forEach(el => RET.tracked.add(el)); }
        if(RET.tracked.size) RET.seen = true;
      }
      if(!RET.seen){ if(now - RET.t0 > 4000) RET = null; return; }            // 何も開かなかったときは終わり
      const anyOpen = vis || [...RET.tracked].some(bigVisible);
      if(anyOpen){ RET.closedAt = 0; return; }
      if(!RET.closedAt){ RET.closedAt = now; return; }                         // つぎの画面に切りかわる途中かもしれないので少し待ちます
      if(now - RET.closedAt < 350) return;
      RET = null;
      if(typeof app.openGameMenuSheet === 'function') app.openGameMenuSheet();
    }catch(e){ RET = null; }
  }
  // 【v1.8.1】見張りは、マイページから画面を開いたあいだだけ動かします（ふだんは止めて、電池の消費を減らします）
  let retT = 0;
  function armRet(){ if(retT) return; retT = setInterval(() => { tickReturn(); if(!RET){ clearInterval(retT); retT = 0; } }, 150); }

  // 【ver1.7.0】マイページの前に各画面を開きます（マイページは閉じずに下に残し、開いた画面をマイページより手前に出します）
  //   ・各画面を「✕」で閉じると、下に残っているマイページがそのまま見えます（開きなおしません）
  //   ・投稿（📌）だけは投稿マップに切りかわるので、今までどおり閉じて、戻ったときに開きなおします
  const SHEET_Z = 2147483200;
  let KEEP = false, STACK = null;
  const oClose = app.closeGameMenuSheet;
  if(typeof oClose === 'function') app.closeGameMenuSheet = function(){ if(KEEP) return; return oClose.apply(this, arguments); };
  function raise(el){
    if(STACK.raised.has(el)) return;
    STACK.raised.set(el, el.style.getPropertyValue('z-index') || '');
    STACK.n++;
    el.style.setProperty('z-index', String(SHEET_Z + 10 + STACK.n), 'important');
  }
  function lower(el){
    const z = STACK.raised.get(el);
    if(z) el.style.setProperty('z-index', z); else el.style.removeProperty('z-index');
    STACK.raised.delete(el);
  }
  function tickStack(){
    if(!STACK) return;
    try{
      const now = Date.now();
      // 開いた画面（と、そこからさらに開いた画面）をマイページより手前にします
      overlays().forEach(el => { if(!STACK.before.has(el) && !STACK.raised.has(el)) raise(el); });
      // 閉じた画面は元の重なり順にもどします
      [...STACK.raised.keys()].forEach(el => { if(!bigVisible(el)) lower(el); });
      if(STACK.raised.size){ STACK.seen = true; return; }
      if(!sheetOpen() || (STACK.seen && now - STACK.t0 > 600) || now - STACK.t0 > 4000) STACK = null;
    }catch(e){ STACK = null; }
  }
  // 【v1.8.1】マイページから画面を開いたあいだだけ動かします
  let stackT = 0;
  function armStack(){ if(stackT) return; stackT = setInterval(() => { tickStack(); if(!STACK){ clearInterval(stackT); stackT = 0; } }, 60); }
  document.addEventListener('click', ev => {
    const m = SHEET(); if(!m || !m.classList.contains('show')) return;
    const t = ev.target && ev.target.closest ? ev.target.closest('.edo-ms-item, .edo-ms-lucky') : null;
    if(!t || !m.contains(t) || t.disabled) return;
    const ic = ((t.querySelector('.edo-ms-ic') || {}).textContent || '').trim();
    if(ic === '📌'){ startReturn(); return; }                 // 投稿は投稿マップへ（戻ったら開きなおし）
    // 各画面：マイページは閉じない（このクリックの処理のあいだだけ「閉じる」を止めます）
    if(STACK) [...STACK.raised.keys()].forEach(lower);
    STACK = { before:new Set(overlays()), raised:new Map(), n:0, t0:Date.now(), seen:false };
    armStack();
    KEEP = true; setTimeout(() => { KEEP = false; tickStack(); }, 0);
    // 画面が開くのを待たずにすぐ手前にします
    requestAnimationFrame(tickStack);
  }, true);
  window.__EDOGAWA_V214_TEST = { schedule, render, grid, bestTier, activeBox, myTurnNow, overlays, ret:() => RET, stack:() => STACK };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v215 ==== */
try{

/* 【ver1.6.3】地図のアイコンの詳細モーダルすべてに「シェア」ボタン（イベント詳細と同じ）
   ・施設情報（駅・寺社・公園・お店・目的地・パチンコ店・釣りスポットなど）… sugoroku.html?fac=名前&ll=緯度,経度
   ・投稿（行ったところ）の記録詳細 … sugoroku.html?post=投稿ID
   ・緑道（親水緑道など）… sugoroku.html?gw=名前
   URLを開くと、トップページが出たところで投稿マップをその場所で開き、詳細を表示します */
(function(){
  "use strict";
  const app = window.EdogawaSugoroku; if(!app) return;
  const g = id => document.getElementById(id);
  const toast = t => { try{ app.__edoToast ? app.__edoToast(t) : console.log(t); }catch(e){} };
  const base = () => location.origin + location.pathname;
  const share = (title, text, url) => app.__edoShare ? app.__edoShare(title, text, url) : null;
  const iconFor = el => { try{ return app.__edoShareIcon ? app.__edoShareIcon(el) : 'https://shulavan.github.io/img/shareWhite.png'; }catch(e){ return 'https://shulavan.github.io/img/shareWhite.png'; } };
  function makeBtn(cls){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edo-shr-btn ' + (cls || ''); b.setAttribute('aria-label', 'シェア');
    b.innerHTML = '<img alt="" src="">'; return b;
  }
  function paint(b, box){ const im = b.querySelector('img'); const u = iconFor(box); if(im && im.getAttribute('src') !== u) im.src = u; }
  const num = v => Number(v);
  const r6 = v => Math.round(num(v) * 1e6) / 1e6;
  // 【v1.8.1】短いシェアURL：サイトの /s/ の入口ページ（s/index.html）から、ふつうのURLへ移ります。外部の短縮サービスは使いません
  //   ・施設 … /s/?f=場所ID（場所マスタの ep_xxxxxxxx の ep_ のあと）。マスタの別名（refs）で出ている施設は「-番号」を付けます（例：/s/?f=702cd222-3）
  //   ・イベント … /s/?e=イベントのキー　・日記 … /s/?d=投稿ID　・緑道 … /s/?g=名前　・マルチプレイ散歩 … /s/?m=番号
  //   マスタに無い施設（見つからないとき）は、これまでどおりの長いURL
  const shortBase = () => { try{ return new URL('../s/', location.href).href; }catch(e){ return null; } };
  app.__edoShortBase = shortBase;
  const nk = s => String(s || '').normalize('NFKC').replace(/\s+/g, '');
  let NIDX = null;
  function buildIdx(m){
    const idx = new Map();
    const add = (n, p, r) => { const k = nk(n); if(!k) return; let a = idx.get(k); if(!a) idx.set(k, a = []); if(!a.some(x => x.p === p)) a.push({ p, r }); };
    (m.places || []).forEach(p => { if(!p || !p.id || p.same_as || !/^ep_[0-9a-z]{6,10}$/.test(p.id)) return; add(p.name, p, -1); (p.aliases || []).forEach(a => add(a, p, -1)); (p.refs || []).forEach((r, i) => { if(r && r.name && nk(r.name) !== nk(p.name)) add(r.name, p, i); }); });
    NIDX = idx;
  }
  try{ window.__EDO_PLACES && window.__EDO_PLACES.master().then(m => { if(m) buildIdx(m); }).catch(() => {}); }catch(e){}
  const dM = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; };
  function facShort(t){
    const sb = shortBase(); if(!sb || !NIDX) return null;
    const c = NIDX.get(nk(t.name)); if(!c) return null;
    const has = isFinite(num(t.lat)) && isFinite(num(t.lng));
    let best = null;
    c.forEach(x => { const d = has && x.p.lat != null ? dM({ lat:num(t.lat), lng:num(t.lng) }, x.p) : 0; if(d <= 400 && (!best || d < best.d)) best = { x, d }; });
    if(!best) return null;
    return sb + '?f=' + best.x.p.id.slice(3) + (best.x.r >= 0 ? '-' + best.x.r : '');
  }
  app.__edoFacShort = facShort;

  // ---------- 施設情報モーダル ----------
  function facInfo(){ const t = app._facilityModalTarget; return t && t.name ? t : null; }
  function facUrl(t){ const su = facShort(t); if(su) return su; let u = base() + '?fac=' + encodeURIComponent(t.name); if(isFinite(num(t.lat)) && isFinite(num(t.lng))) u += '&ll=' + r6(t.lat) + ',' + r6(t.lng); return u; }
  function facText(t){
    const addr = (g('facility-address') && !g('facility-address-row').classList.contains('hidden')) ? g('facility-address').textContent.trim() : (t.address || t.addr || '');
    const ic = t.emoji || t.type || '📍';
    return ic + ' ' + t.name + (addr ? '\n📍 ' + addr : '') + '\n江戸川双六でこの場所を見る👇';
  }
  function setupFac(){
    const m = g('facility-modal'); if(!m) return;
    const x = m.querySelector('button[onclick*="closeFacilityModal"]'); if(!x) return;
    let b = m.querySelector('.edo-shr-btn');
    if(!b){
      b = makeBtn('fac'); const wrap = document.createElement('div'); wrap.className = 'edo-shr-hd';
      x.parentNode.insertBefore(wrap, x); wrap.appendChild(b); wrap.appendChild(x);
      b.onclick = ev => { ev.stopPropagation(); const t = facInfo(); if(t) share(t.name, facText(t), facUrl(t)); };
    }
    paint(b, m.firstElementChild);
  }
  const oShow = app.showFacilityDetail;
  if(typeof oShow === 'function') app.showFacilityDetail = function(){ const r = oShow.apply(this, arguments); try{ setupFac(); }catch(e){ console.warn('[v215]', e); } return r; };

  // ---------- 投稿（行ったところ）の記録詳細 ----------
  let CUR_POST = null;
  function postText(e){
    const note = String(e.note || '').replace(/\s+/g, ' ').trim();
    const nt = note.replace(/^天気：\S+\s*/, '');
    return '🖋️ ' + (e.ownerName || 'プレーヤー') + 'の日記' + (e.visitDate ? '（' + e.visitDate + (e.weather ? ' ' + e.weather : '') + '）' : '') + (nt ? '\n' + (nt.length > 80 ? nt.slice(0, 80) + '…' : nt) : '') + '\n江戸川双六で日記を見る👇';
  }
  function setupPost(){
    const m = g('visited-pin-detail-modal'); const x = g('visited-pin-detail-close'); if(!m || !x) return;
    let b = m.querySelector('.edo-shr-btn');
    if(!b){
      b = makeBtn('post'); const wrap = document.createElement('div'); wrap.className = 'edo-shr-hd';
      x.parentNode.insertBefore(wrap, x); wrap.appendChild(b); wrap.appendChild(x);
      b.onclick = ev => { ev.stopPropagation(); const e = CUR_POST; if(e && e.id != null) share('江戸川双六の日記', postText(e), (shortBase() ? shortBase() + '?d=' : base() + '?post=') + encodeURIComponent(e.id)); };
    }
    paint(b, m.querySelector('.visited-pin-box') || m);
  }
  // 【ver1.7.0】散歩・双六の日記リストから開いた日記の詳細にも、同じシェアボタン
  app.__edoPostShare = entry => { CUR_POST = entry || null; try{ setupPost(); }catch(e){} };
  const wrapPost = () => {
    const o = app.openVisitedEntryDetail;
    if(typeof o !== 'function' || o.__v215) return !!o;
    const w = function(entry){ CUR_POST = entry || null; const r = o.apply(this, arguments); try{ setupPost(); }catch(e){ console.warn('[v215]', e); } return r; };
    w.__v215 = true; app.openVisitedEntryDetail = w; return true;
  };
  if(!wrapPost()){ let n = 0; const iv = setInterval(() => { if(wrapPost() || ++n > 60) clearInterval(iv); }, 500); }

  // ---------- 緑道 ----------
  const GW = () => window.__EDOGAWA_GREENWAYS || [];
  function setupGw(){
    const m = g('edo-gw-modal'); if(!m) return;
    const head = m.querySelector('.edo-gw-head'), x = m.querySelector('.edo-gw-head .edo-x-btn'); if(!head || !x) return;
    const name = (m.querySelector('.edo-gw-title') || {}).textContent || '';
    const gw = GW().find(e => e.n === name.trim()); if(!gw) return;
    let b = head.querySelector('.edo-shr-btn');
    if(!b){ b = makeBtn('gw'); const wrap = document.createElement('div'); wrap.className = 'edo-shr-hd'; x.parentNode.insertBefore(wrap, x); wrap.appendChild(b); wrap.appendChild(x); }
    b.onclick = ev => { ev.stopPropagation(); share(gw.n, '🌿 ' + gw.n + (gw.a ? '\n📍 ' + gw.a : '') + '\n江戸川双六でこの場所を見る👇', (shortBase() ? shortBase() + '?g=' : base() + '?gw=') + encodeURIComponent(gw.n)); };
    paint(b, m.querySelector('.edo-gw-box') || m);
  }
  new MutationObserver(() => { try{ setupGw(); }catch(e){} }).observe(document.body, { childList:true, subtree:true });

  // ---------- 共有URLで開いたとき ----------
  (function(){
    let q; try{ q = new URLSearchParams(location.search); }catch(e){ return; }
    let fac = q.get('fac'), ll = q.get('ll');
    const post = q.get('post'), gw = q.get('gw'), fid = q.get('f');   // 【v1.8.1】f＝短いURLの場所ID（/s/?f=…）
    if(!fac && !post && !gw && !fid) return;
    try{ const u = new URL(location.href); ['fac', 'post', 'gw', 'll', 'f'].forEach(k => u.searchParams.delete(k)); history.replaceState(null, '', u.toString()); }catch(e){}
    let fidWait = null;
    if(fid && !fac){
      const m = /^([0-9a-z]{6,10})(?:-(\d+))?$/.exec(fid);
      fidWait = (m && window.__EDO_PLACES ? window.__EDO_PLACES.loadIds() : Promise.resolve(null)).then(() => {
        const p = m && window.__EDO_PLACES.byId('ep_' + m[1]);
        if(!p){ toast('📍 この場所は見つかりませんでした'); return; }
        const r = m[2] != null ? (p.refs || [])[+m[2]] : null;
        fac = (r && r.name) || p.name; if(p.lat != null) ll = p.lat + ',' + p.lng;
      }).catch(() => {});
    }
    const t0 = Date.now();
    const ready = () => { const lob = g('lobby-screen'); return lob && !lob.classList.contains('hidden') && app.__edoOpenMapAt; };
    const go = () => {
      if(Date.now() - t0 > 60000) return;
      if(!ready()){ setTimeout(go, 500); return; }
      if(fidWait){ const w = fidWait; fidWait = null; w.then(() => setTimeout(go, 0)); return; }
      if(fac){
        const p = (ll || '').split(',').map(Number); const lat = p[0], lng = p[1];
        app.__edoOpenMapAt(lat, lng, () => { try{ app.showFacilityDetail(Object.assign({ name:fac }, isFinite(lat) && isFinite(lng) ? { lat, lng } : {})); }catch(e){ console.warn('[v215]', e); } });
      }else if(gw){
        const e = GW().find(x => x.n === gw);
        if(!e){ toast('🌿 この緑道は見つかりませんでした'); return; }
        const pt = (e.g && e.g[Math.floor(e.g.length / 2)]) || [];
        app.__edoOpenMapAt(pt[0], pt[1], () => { try{ app._showGreenwayDetail && app._showGreenwayDetail(e); }catch(err){ console.warn('[v215]', err); } }, { zoom:16 });
      }else if(post){
        // 投稿の一覧（Supabase）を読み込んでから開きます
        let shown = false;
        const find = () => (Array.isArray(app.visitedEntries) ? app.visitedEntries : []).find(e => String(e.id) === String(post));
        const open = () => {
          if(shown) return;
          const e = find();
          if(e){
            shown = true;
            try{ app.map && app.map.setView([num(e.lat), num(e.lng)], 17, { animate:false }); }catch(err){}
            app._visitedDetailFrom = 'map'; app.openVisitedEntryDetail(e); return;
          }
          if(Date.now() - t0 > 30000){ shown = true; toast('📌 この投稿は見つかりませんでした（削除されたかもしれません）'); return; }
          setTimeout(open, 500);
        };
        app.__edoOpenMapAt(NaN, NaN, null, { after:open });
        setTimeout(open, 1500);
      }
    };
    setTimeout(go, 600);
  })();
  window.__EDOGAWA_V215_TEST = { setupFac, setupPost, setupGw, facUrl, postText };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v216 ==== */
try{

/* 【ver1.6.3】CPUの宝くじ当選などで所持金が変わったら、スナックバーと同時に画面（下のステータス）へ反映します
   ・これまでは所持金が先に（見えないところで）増え、画面にはターンが終わってから反映されていました */
(function(){
  "use strict";
  const app = window.EdogawaSugoroku; if(!app) return;
  const man = n => { n = Math.round(Number(n) || 0); const a = Math.abs(n); const s = a >= 1e8 ? (Math.round(a / 1e7) / 10) + '億' : a >= 1e4 ? (Math.round(a / 1e3) / 10) + '万' : a.toLocaleString('ja-JP'); return (n < 0 ? '−' : '＋') + '￥' + s; };
  app.__edoMoneyNow = function(p, delta){
    try{ app.updateHUD && app.updateHUD(); }catch(e){}
    try{ app.saveGameState && app.saveGameState(); }catch(e){}
    try{ if(app.isMultiplayer && app.isHost && app.syncGameStateToRoom) app.syncGameStateToRoom(); }catch(e){}
    if(!delta) return;
    try{
      const box = document.getElementById('players-card-container'); if(!box) return;
      const i = (app.players || []).indexOf(p); const card = box.children[i]; if(!card) return;
      card.classList.remove('edo-money-up'); void card.offsetWidth; card.classList.add('edo-money-up');
      const f = document.createElement('div'); f.className = 'edo-money-float' + (delta < 0 ? ' minus' : ''); f.textContent = man(delta);
      if(getComputedStyle(card).position === 'static') card.style.position = 'relative';
      card.appendChild(f); setTimeout(() => { f.remove(); card.classList.remove('edo-money-up'); }, 2200);
    }catch(e){}
  };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v170-cpu-train ==== */
try{

/* 【ver1.7.0】CPUの番に、電車シミュレーターをこの端末の人が運転してしまうことがある不具合の対策
   ・CPUの駅利用は「結果発表」だけ（cpuMiniResult）。ところが、乗換の続き（__railContinue）や途中でCPUに切り替わった人の番などで、
     まれに運転画面（startTrainRide）が開いていました。CPUのときは運転画面を開かず、運転はおまかせ（評価なし）で到着させます。 */
(function(){"use strict";const app=window.EdogawaSugoroku;if(!app)return;
  const isCpu=p=>!!(p&&p.isCpu&&!p.remoteHuman);
  const rc=app.__railContinue;
  if(typeof rc==="function")app.__railContinue=function(cp){try{if(isCpu(cp)&&cp.railPending)cp.railPending.game=false}catch(e){}return rc.apply(this,arguments)};
  const st=app.startTrainRide;
  if(typeof st==="function")app.startTrainRide=function(p,line,from,to,onFinish,opts){
    if(isCpu(p)&&!(opts&&opts.practice)){
      try{app.addLog&&app.addLog("🚃 "+p.name+"："+from+"駅 → "+to+"駅（CPUのため運転画面は出しません）")}catch(e){}
      setTimeout(()=>{try{onFinish&&onFinish(0,"",{skipped:true})}catch(e){console.error("[v170 train]",e)}},300);
      return true}
    return st.apply(this,arguments)};
  window.__EDO_CPU_TRAIN_TEST={isCpu};
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v217 ==== */
try{

/* 【ver1.7.0】江戸川さんぽスタンプラリー（検証中：管理 → 検証用メニューから開きます）
   ・現在地を自分のアイコンで地図に表示。地図はドローン撮影と同じ傾き（62度）で、歩くと自分を中心に動きます
   ・コース（約1・3・5・10km）を選ぶ → 半径（直線なので約85%）以内の施設から目的地を選ぶ
   ・現在地 → 目的地のルート沿いに、チェックポイントの施設（3・9・15・30か所）をランダムに決めます
   ・チェックポイントと目的地に着くとスタンプ（御朱印帳と同じデザイン）。1個ごとに宝くじ 連番・バラ各10枚
   ・歩いた距離は端末に記録します（今後のヘルスケア連動用） */
(function(){
  "use strict";
  const app = window.EdogawaSugoroku; if(!app) return;
  const g = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const COURSE_KEY = 'edogawa_sampo_course_v1', STATS_KEY = 'edogawa_sampo_stats_v1';
  const MODES = [
    { k:1,  name:'ちょい散歩モード',   km:1,  cps:3,  ic:'🚶' },
    { k:3,  name:'お気楽散歩モード',   km:3,  cps:9,  ic:'🚶‍♀️' },
    { k:5,  name:'定番コースモード',   km:5,  cps:15, ic:'🥾' },
    { k:10, name:'ガッツリどんどん',   km:10, cps:30, ic:'🏃' },
    // 【ver1.7.0】今日のイベントの会場へ。距離はイベントしだいなので、チェックポイントは 1kmあたり3か所（最低1か所）
    { k:'ev', name:'イベントへGo！',   km:0,  cps:0,  ic:'🎪', ev:true },
    // 【ver1.7.0】ゴールのない自由な散歩。まわり約1kmごとの施設がチェックポイント（どれからでも）。歩きゲージは最大10km
    { k:'free', name:'おでかけフリー探索', km:10, cps:0, ic:'🧭', free:true },
    // 【v1.8.1】トップページの🔍で さがした施設へ。距離は施設しだいなので、イベントへGo！と同じく 1kmあたり3か所
    { k:'q', name:'施設へGo！', km:0, cps:0, ic:'🔍', q:true }
  ];
  const FREE_LEN = 10000, FREE_N = 6, FREE_MIN = 700, FREE_MAX = 1300;
  const isFree = () => !!(COURSE && COURSE.mode === 'free');
  const EV_CP_PER_KM = 3, EV_MG_PER_KM = 15, EV_MIN_M = 300;
  const STRAIGHT = 0.85;          // 直線距離で選ぶので、道なりの距離に合わせて約85%にします
  const PITCH = 62, ZOOM = 17.2;   // ドローン撮影と同じ傾き（散歩の地図はこの傾きがふつう。双六の地図は真上から）
  const pitchNow = () => PITCH;
  const NEAR_M = 40;               // スタンプがもらえる距離
  const STEP_M = 0.7;              // 歩幅（歩数の目安の計算用）
  const GIFT = 10;                 // スタンプ1個の宝くじ（連番・バラ 各10枚）
  const BONUS = 50;                // 順番どおりに完走したときの宝くじ（連番・バラ 各50枚）
  const BOOK_KEY = 'edogawa_sampo_book_v1';

  const ld = (k, d) => { try{ return JSON.parse(localStorage.getItem(k) || 'null') || d; }catch(e){ return d; } };
  const sv = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const R = 6371000, rad = Math.PI / 180;
  function dist(a, b){ const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); }
  const fmtM = m => m >= 1000 ? (Math.round(m / 100) / 10) + 'km' : Math.round(m) + 'm';

  // ---------- 施設（公共施設を優先） ----------
  const TIER = { '🚉':1, '🏛':1, '🏢':1, '🏫':1, '🎓':1, '🎒':1, '⛲️':1, '🌊':1, '🌿':1, '🛝':1, '📚':1, '🏟':1, '🎭':1, '⛩️':1, '🏣':1, '🚨':1, '🎡':1, '💦':1,
                 '🏥':2, '🩺':2, '👶':2, '🧘':2, '🚤':2,
                 '☕️':3, '♨️':3, '🍽':3, '🛒':3, '🏪':3, '🥕':3, '🌸':3, '🏨':3, '🛏️':3 };
  const SKIP = { '🚏':1 };          // バス停は数が多いので除きます
  let FAC_OVERRIDE = null;
  function facilities(){
    if(FAC_OVERRIDE) return FAC_OVERRIDE;
    const out = [], seen = new Set();
    try{
      (app._mapPoiGroups ? app._mapPoiGroups() : []).forEach(([list, emoji]) => {
        if(SKIP[emoji]) return;
        (list || []).forEach(l => {
          if(!l || !l.name || !isFinite(+l.lat) || !isFinite(+l.lng)) return;
          const key = l.name + '@' + (+l.lat).toFixed(4) + ',' + (+l.lng).toFixed(4);
          if(seen.has(key)) return; seen.add(key);
          const em = emoji || l.emoji || l.type || '📍';
          out.push({ name:String(l.name), lat:+l.lat, lng:+l.lng, emoji:em, tier:TIER[em] || 2 });
        });
      });
    }catch(e){ console.warn('[sampo]', e); }
    return out;
  }

  // ---------- 状態 ----------
  let COURSE = ld(COURSE_KEY, null);         // { mode, dest, cps:[...], line:[[lng,lat]...], km, at }
  let STATS = ld(STATS_KEY, { totalM:0, steps:0, stamps:0, courses:0, days:{} });
  let POS = null, LAST = null, WATCH = null, FOLLOW = true, TEST_TAP = false;
  let MAP = null, ME = null, MARKS = [];
  const saveCourse = () => sv(COURSE_KEY, COURSE);
  const saveStats = () => sv(STATS_KEY, STATS);

  // ---------- 画面 ----------
  function avatarHtml(){
    let av = '🚶';
    try{ const p = app._userProfile || (app.getUserProfile && app.getUserProfile()) || {}; av = p.avatar || app.selectedAvatar || av; }catch(e){}
    try{ if(app.avatarMarkup) return app.avatarMarkup(av, 'sp-av-img'); }catch(e){}
    return esc(av);
  }
  // 【ver1.7.0】散歩の画面は、双六の画面と同じ並び・同じデザインにしました
  //   上：現在地・🔗🎵⛶👀（右上に縦長の枠＝チェックポイント）／左上：🖋️投稿
  //   下：自分の枠（アイコン・名前・所持金）・◯現在地・📒スタンプ帳／👣さんぽモード → 歩きゲージ（今日・このコースの距離）→ 👤マイページ・目的地
  function ensureUI(){
    let el = g('edo-sampo'); if(el) return el;
    el = document.createElement('div'); el.id = 'edo-sampo'; el.setAttribute('data-edo-norc', '1');
    const svgShare = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="18" cy="5" r="3" fill="currentColor"/><circle cx="6" cy="12" r="3" fill="currentColor"/><circle cx="18" cy="19" r="3" fill="currentColor"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>';
    const svgFs = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>';
    el.innerHTML =
      '<div class="sp-map" id="edo-sampo-map"></div>' +
      '<div class="sp-here" id="edo-sampo-here"><b>現在地:</b> <span>-</span></div>' +
      // 【ver1.7.0】双六の地図と同じ位置に、地図の出典と、今日の日時
      '<div class="sp-credit">地理院タイル（国土地理院）・3D都市モデル（国土交通省）・出典</div><div class="edo-clock sp-clock"></div>' +
      '<div class="sp-top"><button type="button" class="sp-t sp-share" aria-label="シェア">' + svgShare + '</button><button type="button" class="sp-t sp-bgm" aria-label="BGM">♫︎</button>' +
      '<button type="button" class="sp-t sp-fs" aria-label="全画面">' + svgFs + '</button><button type="button" class="sp-t sp-chk" aria-label="チェックポイント" title="チェックポイント"><span class="sp-view-emo">☑️</span></button></div>' +
      // 左上：双六の「◯ターン」「オートモード」と同じ位置・同じ大きさで 🗓️（散歩カレンダー）と ロックモード
      '<div class="sp-hl"><button type="button" class="sp-cal" aria-label="散歩カレンダー">🗓️</button><button type="button" class="sp-lock" aria-label="ロックモード"><span class="am-l">ロックモード</span><span class="am-v">OFF</span></button></div>' +
      '<div class="sp-ttl" id="edo-sampo-ttl" hidden></div>' +
      // 双六の縮小マップと同じ大きさ・同じ位置の枠（チェックポイントの一覧）
      '<div class="sp-info" id="edo-sampo-info"></div>' +
      '<div class="sp-tools"><button type="button" class="sp-test" title="検証用：地図をタップした場所へ移動">🧪</button></div>' +
      '<div class="sp-panel-cover" id="edo-sampo-pcover"></div>' +
      '<div class="sp-panel" id="edo-sampo-panel"></div>' +
      // コースの確認（真上から全体を見る）：◯戻る・◯決定
      '<div class="sp-pv" id="edo-sampo-pv"><button type="button" class="sp-rb sp-pv-back"><span class="e">↩️</span><span>戻る</span></button><button type="button" class="sp-rb sp-pv-go"><span class="e">✅</span><span>決定</span></button></div>' +
      '<div class="sp-dock" id="edo-sampo-dock">' +
        '<div class="sd-row1"><div class="sd-me"><span class="sd-av">' + avatarHtml() + '</span><span class="sd-tx"><span class="sd-st">現在散歩中です</span><b class="sd-nm"></b><b class="sd-money"></b></span><span class="edo-pet-mini sd-pet">🐶</span></div>' +
        '<button type="button" class="sp-follow on sd-here" aria-label="現在地に戻って投稿"><span class="e">🖋️</span><span>現在地</span></button>' +
        '<div class="sd-stack"><button type="button" class="sp-bk sd-book">📒 スタンプ帳</button><button type="button" class="sd-diary">🖋️ 日記リスト</button></div></div>' +
        // 歩きゲージ（双六のプレーヤー枠と同じ高さ）＋今日・このコースの距離
        '<div class="sp-foot" id="edo-sampo-foot"></div>' +
        '<div class="sd-row3"><button type="button" class="sd-my">👤 マイページ</button><button type="button" class="sd-dest" id="edo-sampo-dest"><b>目的地:</b><span>-</span></button></div>' +
      '</div>' +
      '<div class="sp-toast" id="edo-sampo-toast"></div>' +
      '<div class="sp-start" id="edo-sampo-start"><span>スタート</span><small></small></div>' +
      // 地図をタップしたときの「ここの場所のことを日記に書きますか？」（チェックポイントの枠より前に出します）
      '<div class="sp-pq-layer" id="edo-sampo-pq"></div>' +
      // ロックモード：ポケットの中で勝手にさわらないように、ロックモードのボタン以外はさわれなくします
      '<div class="sp-lockcover" id="edo-sampo-lockcover"><div class="sp-lockmsg">🔒 ロックモード中<small>散歩・スタンプはそのまま続きます／「ロックモード」を長押しで解除</small></div></div>';
    document.body.appendChild(el);
    el.querySelector('.sp-bk').onclick = openBook;
    // 🖋️現在地：自分の位置に戻って、すぐに「この場所のことを日記登録」
    el.querySelector('.sp-follow').onclick = () => { closePost(); setFollow(true); center(true); if(POS) openDiary(POS.lat, POS.lng, POS.acc || 10); };
    el.querySelector('.sp-pv-back').onclick = previewBack;
    el.querySelector('.sp-pv-go').onclick = previewGo;
    el.querySelector('.sd-diary').onclick = () => openDiaryList('mine');
    el.querySelector('.sp-cal').onclick = openCalendar;
    setupLock(el);
    el.querySelector('.sd-my').onclick = openMyPage;
    el.querySelector('.sd-me').onclick = openMyPage;   // 双六と同じく、自分の枠をタップでマイページ
    el.querySelector('.sd-dest').onclick = lookDest;
    el.querySelector('.sp-share').onclick = shareSampo;
    el.querySelector('.sp-bgm').onclick = () => { try{ app.toggleBGM && app.toggleBGM(); }catch(e){} setTimeout(paintBgm, 60); };
    el.querySelector('.sp-fs').onclick = () => { try{ if(document.fullscreenElement){ document.exitFullscreen && document.exitFullscreen().catch(() => {}); } else goFull(); }catch(e){} };
    // ☑️：チェックポイントの枠を5秒表示（枠の外をタップしても閉じます）
    el.querySelector('.sp-chk').onclick = () => { if(!COURSE || PREVIEW()){ toast('☑️ コースを選ぶと、チェックポイントの一覧を見られます', 2400); return; } showInfo(true); };
    el.querySelector('#edo-sampo-info').addEventListener('pointerdown', () => showInfo());   // 枠を触っている間は消しません（10kmのスクロールなど）
    el.querySelector('#edo-sampo-info').addEventListener('scroll', () => showInfo(), true);
    el.addEventListener('pointerdown', ev => { const t = ev.target; if(!t.closest) return; if(t.closest('#edo-sampo-info') || t.closest('.sp-chk')) return; hideInfo(); }, true);
    // 【ver1.7.0】モードの選択（パネル）が出ているあいだは、まわりをぼかして地図やほかのボタンにさわれなくします。右上の ✕ で散歩を終わる
    try{
      const pn = el.querySelector('#edo-sampo-panel');
      const sync = () => {
        const on = !pn.classList.contains('off') && pn.innerHTML.trim() !== '';
        el.classList.toggle('sp-pmodal', on);
        if(on && !pn.querySelector(':scope > .sp-px')){ const x = document.createElement('button'); x.type = 'button'; x.className = 'sp-px edo-x'; x.setAttribute('aria-label', '散歩を終わる'); x.textContent = '✕'; x.onclick = () => close(); pn.insertBefore(x, pn.firstChild); }
      };
      new MutationObserver(sync).observe(pn, { attributes:true, attributeFilter:['class'], childList:true });
    }catch(e){}
    // 下の枠の高さ（ゲージがあるとき・ないとき）に合わせて、パネル・お知らせの位置を決めます
    try{ const dk = el.querySelector('.sp-dock'); const setH = () => el.style.setProperty('--sp-dock-h', Math.round(dk.getBoundingClientRect().height || 140) + 'px'); new ResizeObserver(setH).observe(dk); setH(); }catch(e){}
    el.querySelector('.sp-test').onclick = ev => { TEST_TAP = !TEST_TAP; ev.currentTarget.classList.toggle('on', TEST_TAP); toast(TEST_TAP ? '🧪 テスト：地図をタップした場所に、自分が移動します' : '🧪 テストを終わりました（実際の現在地を使います）'); };
    return el;
  }
  // ---- 下の枠・ボタン ----
  const fmtMan = n => { n = Math.round(Number(n) || 0); const a = Math.abs(n), sg = n < 0 ? '-' : ''; return a >= 10000 ? sg + (a / 10000).toFixed(1) + '万' : sg + a.toLocaleString('ja-JP') + '円'; };   // 双六の枠と同じ「100.0万」「-5.0万」
  function paintDock(){
    const root = g('edo-sampo'); if(!root) return;
    let nm = 'あなた';
    try{ const pr = app._userProfile || (app.getUserProfile && app.getUserProfile()) || {}; nm = pr.nickname || nm; }catch(e){}
    const set = (q, v) => { const e = root.querySelector(q); if(e && e.textContent !== v) e.textContent = v; };
    set('.sd-nm', nm);
    set('.sd-money', fmtMan(myMoney() + ld(REWARD_KEY, []).reduce((a, o) => a + (o.kind === 'money' ? (Number(o.amount) || 0) : 0), 0)));
    const pet = root.querySelector('.sd-pet'); if(pet) pet.style.display = PET.has ? '' : 'none';
    const d = g('edo-sampo-dest');
    if(d){ const t = COURSE ? (isFree() ? 'なし（フリー探索）' : COURSE.dest + '（' + COURSE.km + 'km）') : '未選択'; const sp = d.querySelector('span'); if(sp.textContent !== t) sp.textContent = t; }
    root.classList.toggle('sp-preview', PREVIEW());
    paintBgm();
  }
  function paintBgm(){ try{ const b = g('edo-sampo')?.querySelector('.sp-bgm'); const ic = document.getElementById('bgm-icon'); const lb = document.getElementById('bgm-label'); if(b){ const off = lb ? /OFF/.test(lb.textContent) : false; b.classList.toggle('off', off); b.textContent = off ? '🔇' : '♫︎'; } }catch(e){} }
  // 現在地：いちばん近い施設（150m以内）
  let HERE_AT = 0;
  function paintHere(force){
    const el = g('edo-sampo-here'); if(!el || !POS) return;
    if(!force && Date.now() - HERE_AT < 4000) return; HERE_AT = Date.now();
    let best = null, bd = 150;
    facilities().forEach(f => { const d = dist(POS, f); if(d < bd){ bd = d; best = f; } });
    el.querySelector('span').textContent = best ? best.emoji + ' ' + best.name + '周辺' : (inWard(POS) ? '江戸川区内' : '江戸川区の外');
  }
  // 目的地をタップ：目的地を見せます（歩き出すと自分の位置に戻ります）
  function lookDest(){
    if(!COURSE || !MAP) return;
    const c = isFree() ? nextCp() : COURSE.cps[COURSE.cps.length - 1]; if(!c) return;
    setFollow(false);
    try{ MAP.easeTo({ center:[c.lng, c.lat], zoom:ZOOM, pitch:pitchNow(), duration:900 }); }catch(e){}
  }
  function shareSampo(){
    if(mpWith() || (MP.role === 'host' && !MP.auto)){ mpShare(); return; }   // いっしょに歩いているとき（ひとりで自動受付中は、これまでどおりコースをシェア）   // 【ver1.7.0】マルチプレイ散歩：この散歩に参加できるURL
    const url = 'https://shulavan.github.io/games/sugoroku.html';
    const m = COURSE ? (MODES.find(x => x.k === COURSE.mode) || MODES[0]) : null;
    const text = isFree() ? '江戸川さんぽスタンプラリーの「🧭おでかけフリー探索」で、まちを歩いてスタンプを集めています👣（' + COURSE.cps.filter(c => c.got).length + '個）' : COURSE ? '江戸川さんぽスタンプラリーで「' + COURSE.dest + '」まで ' + m.ic + m.name + '（約' + COURSE.km + 'km）を歩いています👣' : '江戸川区を歩いてスタンプを集める「江戸川さんぽスタンプラリー」👣';
    try{ if(navigator.share){ navigator.share({ title:'江戸川さんぽスタンプラリー', text, url }).catch(() => {}); return; } }catch(e){}
    try{ navigator.clipboard.writeText(text + ' ' + url); toast('🔗 シェアする文をコピーしました'); }catch(e){ toast('🔗 ' + url); }
  }
  // 【ver1.7.0】投稿：地図をタップした場所（または 🖋️現在地 で自分の場所）に「この場所でいいですか？」→「はい」で「行ったところ」の投稿フォーム
  let POST_AT = null, POST_T = 0;
  function closePost(){ clearTimeout(POST_T); POST_AT = null; const l = g('edo-sampo-pq'); if(l) l.innerHTML = ''; }
  function placePost(){
    const l = g('edo-sampo-pq'); if(!l || !POST_AT || !MAP) return;
    const b = l.firstElementChild; if(!b) return;
    try{
      const pt = MAP.project([POST_AT.lng, POST_AT.lat]); b.style.left = pt.x + 'px'; b.style.top = pt.y + 'px';
      // 吹き出しが画面からはみ出さないように左右をずらします（口は 🖋️ を指したまま）
      const bx = b.querySelector('.sp-pq-b'), W = l.clientWidth || innerWidth, w = bx.offsetWidth;
      const left = pt.x - w / 2, fix = Math.max(8, Math.min(W - 8 - w, left)) - left;
      bx.style.transform = 'translateX(' + fix + 'px)'; bx.style.setProperty('--tail', (w / 2 - fix) + 'px');
    }catch(e){}
  }
  // 地図をタップした場所に 🖋️ と「ここの場所のことを日記に書きますか？」→「はい」で「この場所のことを日記登録」
  function askPost(lat, lng, acc, here){
    closePost();
    const l = g('edo-sampo-pq'); if(!l || !MAP) return;
    POST_AT = { lat, lng, acc };
    l.innerHTML = '<div class="sp-pq"><div class="sp-pq-b"><div class="sp-pq-t">ここの場所のことを<br>日記に書きますか？</div><div class="sp-pq-a"><button type="button" class="sp-pq-y">はい</button><button type="button" class="sp-pq-n">いいえ</button></div></div><div class="sp-pq-pin">🖋️</div></div>';
    placePost();
    l.querySelector('.sp-pq-n').onclick = closePost;
    l.querySelector('.sp-pq-y').onclick = () => { const a = POST_AT; closePost(); if(a) openDiary(a.lat, a.lng, a.acc); };
    POST_T = setTimeout(closePost, 10000);   // そのままにしたときは10秒で消します
  }
  // 「この場所のことを日記登録」（いつもの「行ったところ」の投稿フォームを、散歩の画面の上に開きます）
  async function openDiary(lat, lng, acc){
    let r = null;
    try{ r = app.__edoVisitedPostAt ? await app.__edoVisitedPostAt(lat, lng, acc) : 'none'; }catch(e){ r = 'error'; }
    if(r !== true){ toast({ outside:'📍 江戸川区の外のため、日記に書けません', config:'日記の保存先が設定されていません', offline:'日記の保存先につながりませんでした。時間をおいてお試しください', none:'日記の画面を開けませんでした' }[r] || '日記の画面を開けませんでした', 3600); return false; }
    diaryForm();
    return true;
  }
  function postHere(){ if(POS) return openDiary(POS.lat, POS.lng, POS.acc || 10); }
  // ---------- 【ver1.7.0】「この場所のことを日記登録」：日付に曜日、今日なら天気予報、過去の日付なら天気を選ぶ ----------
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const ymdLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const WX_CHOICES = ['☀️', '☁️', '🌧️', '🌨️', '⛈️', '🌪️'];
  let DIARY_WX = '', DIARY_SETUP = false;
  let DIARY_EDIT = null;
  function diaryForm(opt){
    const fm = g('visited-pin-modal'); if(!fm) return;
    fm.dataset.sp = '1';
    DIARY_EDIT = (opt && opt.entry) || null;
    const tt = g('visited-pin-form-title'); if(tt) tt.textContent = (opt && opt.title) || 'この場所のことを日記登録';
    // 「江戸川区内／位置精度 約5m」→「◯◯周辺」（ほかの文字と同じ大きさ）
    const lc = g('visited-pin-form-location'), dr = DIARY_EDIT || app.visitedPinDraft;
    if(lc && dr){ lc.classList.add('sp-dl-loc'); lc.textContent = '…'; nearLabel(dr.lat, dr.lng).then(t => { lc.textContent = t; }); }
    const de = g('visited-pin-date'), db = g('visited-pin-date-btn'); if(!de || !db) return;
    const today = ymdLocal(new Date());
    de.max = today; if(!de.value || de.value > today) de.value = today;
    let wx = fm.querySelector('.sp-wx');
    if(!wx){ wx = document.createElement('span'); wx.className = 'sp-wx'; db.insertAdjacentElement('afterend', wx); }
    if(!DIARY_SETUP){
      DIARY_SETUP = true;
      // 未来の日付は登録できません
      de.addEventListener('change', () => {
        if(fm.dataset.sp !== '1') return;
        const t = ymdLocal(new Date());
        if(de.value && de.value > t){ de.value = t; toast('📅 未来の日付は登録できません', 2600); }
        paintDiaryDate();
      });
      ['visited-pin-form-close', 'visited-pin-form-cancel'].forEach(id => g(id)?.addEventListener('click', () => { fm.dataset.sp = ''; }));
      // 登録画面が閉じたら（保存したあとも）、日記の印を消します（双六の「📌 行ったところ」で開いたときに天気を送らないように）
      new MutationObserver(() => { if(getComputedStyle(fm).display === 'none') fm.dataset.sp = ''; }).observe(fm, { attributes:true, attributeFilter:['style', 'class'] });
    }
    DIARY_WX = DIARY_EDIT ? (DIARY_EDIT.weather || '') : '';
    paintDiaryDate();
  }
  // 投稿のとき、天気を保存先の「天気」(weather) の欄に入れます（散歩の「この場所のことを日記登録」のときだけ）
  app.__edoDiaryWeather = function(){ const fm = g('visited-pin-modal'); if(!fm || fm.dataset.sp !== '1') return undefined; return DIARY_WX || null; };
  // 日記の詳細：日付の横に天気
  app.__edoFillWeather = async function(body, entry){
    const sp = body && body.querySelector('.visited-wx'); if(!sp || !entry) return;
    let w = entry.weather;
    if(w === undefined){
      try{ const r = await app.visitedSupabase.from('visited_entries').select('weather').eq('id', entry.id).maybeSingle(); w = (!r.error && r.data) ? (r.data.weather || '') : ''; entry.weather = w; }catch(e){ w = ''; }
    }
    if(w && sp.isConnected) sp.textContent = '　' + w;
  };
  async function paintDiaryDate(){
    const fm = g('visited-pin-modal'), de = g('visited-pin-date'), db = g('visited-pin-date-btn'), wx = fm && fm.querySelector('.sp-wx'); if(!de || !db || !wx) return;
    const v = de.value || ymdLocal(new Date()), d = new Date(v + 'T00:00:00');
    db.textContent = v.replace(/-/g, '/') + '(' + WD[d.getDay()] + ')';
    const isToday = v === ymdLocal(new Date());
    if(isToday && !(DIARY_EDIT && DIARY_EDIT.weather)){
      // 今日：天気予報を自動で（午前/午後）
      wx.innerHTML = '<span class="sp-wx-auto">…</span>'; DIARY_WX = '';
      let ic = '';
      try{ ic = app.__edoTodayWeather ? (await app.__edoTodayWeather()) || '' : ''; }catch(e){ ic = ''; }
      if((de.value || ymdLocal(new Date())) !== v) return;
      if(ic){ wx.innerHTML = '<span class="sp-wx-auto">' + esc(ic) + '</span>'; DIARY_WX = ic; return; }
    }
    // 過去の日付（または予報がとれないとき）：「天気」ボタン → ☀️☁️🌧️🌨️⛈️🌪️ から1つ（空欄も可）。編集のときは保存した天気を選んだ状態で
    const keep = DIARY_EDIT && DIARY_EDIT.weather ? DIARY_EDIT.weather : '';
    const opts = WX_CHOICES.slice(); if(keep && opts.indexOf(keep) < 0) opts.unshift(keep);
    DIARY_WX = keep;
    wx.innerHTML = '<label class="sp-wx-pick' + (keep ? ' on' : '') + '"><span class="sp-wx-lb">' + esc(keep || '天気') + '</span><select aria-label="天気"><option value="">（なし）</option>' + opts.map(c => '<option value="' + c + '"' + (c === keep ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>';
    const sel = wx.querySelector('select'), lb = wx.querySelector('.sp-wx-lb');
    sel.onchange = () => { DIARY_WX = sel.value; lb.textContent = sel.value || '天気'; wx.querySelector('.sp-wx-pick').classList.toggle('on', !!sel.value); };
  }
  // ---------- 🖋️日記リスト：「自分」「みんな」のタブ（双六の「行ったところ」の一覧・詳細の画面を使います） ----------
  //   1行目「ニックネーム　yyyy/mm/dd(曜)　天気」／2行目「内容」／3行目「◯◯周辺（住所）」
  let DL_TAB = 'mine', DL_ALL = [], PLACES = null;
  const myUid = () => (app.visitedSupabaseUser && app.visitedSupabaseUser.id) || '';
  const isMineE = e => !!(e && myUid() && e.ownerUid === myUid());
  const fmtYmd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); if(!m) return '日付未設定'; const d = new Date(+m[1], +m[2] - 1, +m[3]); return m[1] + '/' + m[2] + '/' + m[3] + '(' + WD[d.getDay()] + ')'; };
  async function placesList(){
    if(PLACES) return PLACES;
    try{ const m = window.__EDO_PLACES && await window.__EDO_PLACES.master(); PLACES = ((m && m.places) || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng)); }catch(e){ PLACES = []; }
    if(!PLACES.length) PLACES = facilities().map(f => ({ name:f.name, lat:f.lat, lng:f.lng, address:'' }));
    return PLACES;
  }
  // 住所から「江戸川区◯◯町◯丁目」まで
  function addrArea(a){
    const t = String(a || '').normalize('NFKC').replace(/^東京都/, '').trim();
    let m = /^(江戸川区\D+?)(\d+)丁目/.exec(t); if(m) return m[1] + m[2] + '丁目';
    m = /^(江戸川区\D+?)(\d+)/.exec(t); if(m) return m[1] + m[2] + '丁目';
    m = /^(江戸川区\D+)/.exec(t); return m ? m[1].replace(/[\s　]+$/, '') : '';
  }
  // 緯度経度のまわり：「◯◯周辺（江戸川区◯◯町◯丁目）」（近くに施設が無いときは「江戸川区◯◯町◯丁目周辺」）
  async function nearLabel(lat, lng){
    const L = await placesList(); const p = { lat:+lat, lng:+lng };
    let nb = null, nd = Infinity, ab = null, ad = Infinity;
    L.forEach(x => { const d = dist(p, x); if(d < nd){ nd = d; nb = x; } if(x.address && d < ad){ ad = d; ab = x; } });
    const area = ab && ad <= 500 ? addrArea(ab.address) : '';
    if(nb && nd <= 150) return nb.name + '周辺' + (area ? '（' + area + '）' : '');
    return area ? area + '周辺' : '江戸川区内';
  }
  const PHOTO = new Map();
  async function photoUrl(e){
    if(!e || !e.photoPath) return '';
    const c = PHOTO.get(e.photoPath); if(c && c.t > Date.now() - 50 * 60000) return c.u;
    try{ const r = await app.visitedSupabase.storage.from('visited-pins').createSignedUrl(e.photoPath, 3600); const u = (!r.error && r.data && r.data.signedUrl) || ''; if(u) PHOTO.set(e.photoPath, { u, t:Date.now() }); return u; }catch(x){ return ''; }
  }
  // 天気は保存先の weather 欄からまとめて読みます（欄がまだ無いときは空欄）
  async function loadWeathers(list){
    const ids = list.filter(e => e.weather === undefined).map(e => e.id); if(!ids.length) return;
    for(let i = 0; i < ids.length; i += 100){
      try{
        const r = await app.visitedSupabase.from('visited_entries').select('id,weather').in('id', ids.slice(i, i + 100));
        if(r.error){ list.forEach(e => { if(e.weather === undefined) e.weather = ''; }); return; }
        const m = {}; (r.data || []).forEach(x => { m[x.id] = x.weather || ''; });
        list.forEach(e => { if(e.weather === undefined && e.id in m) e.weather = m[e.id]; });
      }catch(x){ return; }
    }
  }
  // 【ver1.7.0】モーダルの枠の外のぼかし・暗い背景をなくす：画面いっぱいの「外側」の要素だけに印（.edo-noblur）を付けます
  //   （アイテム一覧・今日のイベントのように、要素そのものが枠（カード）のものには付けません）
  const NOBLUR_IDS = ['facility-modal','menu-modal','settings-modal','doc-modal','log-modal','pwa-install-modal','mp-save-modal','mp-saved-notice-modal','resume-choice-modal','host-absent-modal','restart-confirm-modal','host-recruitment-modal','guest-waiting-modal','goal-modal','event-modal','kingyo-modal','rocket-gift-modal','edogawa-property-modal',
    'visited-pin-modal','visited-pin-list-modal','visited-pin-detail-modal','edo-theme-modal','edo-badge-screen','edo-notice','edo-backup-modal','edo-menu-sheet','edo-list-modal','edo-goshuin','edo-update-notice',
    'edo-rank-modal','edo-move-modal','edo-fortune','edo-shop','edo-cpn-ask','edo-tax','edo-m7-status','edo-ch-box','edo-gw-modal','edo-rail-modal','edo-railset-modal','edo-stfix-modal','edo-m7-notice','edo-ev-modal','edo-today-ev','edo-item-list',
    'edo-sampo-cal','edo-sampo-my','edo-sampo-petlog','edo-sampo-menu','edo-sampo-stamp','edo-sampo-book','edo-kinen','edo-sampo-ask'];
  function markNoBlur(){
    const W = innerWidth, H = innerHeight;
    NOBLUR_IDS.forEach(id => {
      const e = g(id); if(!e || e.classList.contains('edo-noblur')) return;
      if(getComputedStyle(e).display === 'none') return;
      const r = e.getBoundingClientRect(); if(r.width < 10) return;
      if(r.width >= W * 0.95 && r.height >= H * 0.9 && r.left <= 2 && r.top <= 2) e.classList.add('edo-noblur');
    });
    document.querySelectorAll('.edo-dev-ov:not(.edo-noblur)').forEach(e => e.classList.add('edo-noblur'));
  }
  // 【v1.8.1】0.25秒ごとの見張りをやめて、画面が変わったとき（モーダルを開いたときなど）だけ調べます
  EdoU.onDom(markNoBlur, 200, 5000);
  // 日記リスト（双六の「行ったところ」の一覧も）：枠の外をタップで閉じます
  //   【v1.8.1】1秒ごとに見張るのをやめて、画面ができたらすぐに付けます
  (function listOutside(){
    const bind = () => {
      ['visited-pin-list-modal'].forEach(id => {
        const m = g(id); if(!m || m.__out) return; m.__out = true;
        m.addEventListener('click', ev => { if(ev.target !== m) return; m.style.display = 'none'; m.classList.add('hidden'); m.classList.remove('flex'); });
      });
    };
    bind(); EdoU.onDom(bind, 50, 10000);
  })();
  // 【ver1.7.0】双六のマイページ「📌 投稿◯件」→「🖋️ 日記投稿◯件」、押すと日記リスト（自分・みんな）。「自分の投稿一覧」は使いません
  (function gameMyPage(){
    const fix = () => { document.querySelectorAll('#edo-menu-sheet .edo-ms-cell').forEach(b => { if(b.__diary) return; const t = b.innerText.replace(/\s+/g, ' ').trim(); const m = /^📌\s*投稿\s*([\d,]+)件/.exec(t); if(!m) return; b.__diary = true; b.innerHTML = b.innerHTML.replace(/📌/, '🖋️').replace(/投稿/, '日記投稿'); }); };
    setInterval(fix, 300);
    document.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest && ev.target.closest('#edo-menu-sheet .edo-ms-cell'); if(!b || !b.__diary) return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      try{ app.closeGameMenuSheet && app.closeGameMenuSheet(); }catch(e){}
      openDiaryList('mine');
    }, true);
    const t = setInterval(() => { if(typeof app.openVisitedOwnList !== 'function' || app.__edoOwnHooked) return; app.__edoOwnHooked = true; clearInterval(t); app.openVisitedOwnList = function(){ openDiaryList('mine'); }; }, 500);
  })();
  function diaryRestoreGame(){
    // 双六の「行ったところ」で一覧・詳細を開くときは、元の見出しに戻します
    const lm = g('visited-pin-list-modal'); if(lm && lm.classList.contains('sp-diary')){ lm.classList.remove('sp-diary'); const h = lm.querySelector('h3'); if(h) h.textContent = '📌 この場所の記録'; lm.querySelector('.sp-dl-tabs')?.remove(); }
    const dm = g('visited-pin-detail-modal'); if(dm && dm.classList.contains('sp-diary')){ dm.classList.remove('sp-diary'); const h = dm.querySelector('h3'); if(h) h.textContent = '📌 記録詳細'; }
  }
  (function hookGameLists(){
    const t = setInterval(() => {
      if(typeof app.openVisitedPinList !== 'function' || typeof app.openVisitedEntryDetail !== 'function' || app.__edoDiaryHooked) return;
      app.__edoDiaryHooked = true; clearInterval(t);
      const oL = app.openVisitedPinList, oD = app.openVisitedEntryDetail;
      app.openVisitedPinList = function(){ diaryRestoreGame(); return oL.apply(this, arguments); };
      app.openVisitedEntryDetail = function(){ diaryRestoreGame(); return oD.apply(this, arguments); };
    }, 500);
  })();
  // 【ver1.7.0】日記の詳細にシェアボタン（双六の「行ったところ」の詳細と同じボタン・同じURL〈?post=日記のID〉）
  function shareBtn(e){ try{ app.__edoPostShare && app.__edoPostShare(e); }catch(x){} }
  async function openDiaryList(tab){
    let ok = false;
    try{ ok = app.ensureVisitedLoaded ? await app.ensureVisitedLoaded() : false; }catch(e){ ok = false; }
    if(!ok){ toast('日記の保存先につながりませんでした。時間をおいてお試しください', 3600); return; }
    if(tab) DL_TAB = tab;
    const lm = g('visited-pin-list-modal'); if(!lm){ toast('日記リストを開けませんでした'); return; }
    // 双六の一覧の画面を開いてから、日記リストの中身に入れかえます
    try{ diaryRestoreGame(); }catch(e){}
    lm.classList.add('sp-diary'); lm.style.display = 'flex';
    const h = lm.querySelector('h3'); if(h) h.textContent = '🖋️ 日記リスト';
    let tb = lm.querySelector('.sp-dl-tabs');
    if(!tb){
      tb = document.createElement('div'); tb.className = 'sp-dl-tabs';
      tb.innerHTML = '<button type="button" data-t="mine">自分</button><button type="button" data-t="all">みんな</button>';
      const list = g('visited-pin-list'); list.parentElement.insertBefore(tb, list);
      tb.querySelectorAll('button').forEach(b => b.onclick = () => { DL_TAB = b.dataset.t; paintDiaryList(); });
    }
    paintDiaryList();
  }
  async function paintDiaryList(){
    const lm = g('visited-pin-list-modal'), list = g('visited-pin-list'), loc = g('visited-pin-list-location'); if(!lm || !list) return;
    lm.querySelectorAll('.sp-dl-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === DL_TAB));
    const all = (app.visitedEntries || []).filter(Boolean);
    const rows = all.filter(e => DL_TAB === 'mine' ? isMineE(e) : !isMineE(e)).sort((a, b) => String(b.visitDate || '').localeCompare(String(a.visitDate || '')) || (b.createdAt || 0) - (a.createdAt || 0));
    DL_ALL = rows;
    if(loc) loc.textContent = (DL_TAB === 'mine' ? '自分の日記' : 'みんなの日記（見るだけ）') + ' ／ ' + rows.length + '件';
    if(!rows.length){ list.innerHTML = '<div class="text-center py-8 text-slate-400 text-sm">' + (DL_TAB === 'mine' ? 'まだ日記がありません（地図をタップするか 🖋️現在地 で書けます）' : 'みんなの日記はまだありません') + '</div>'; return; }
    const tabNow = DL_TAB;
    list.innerHTML = rows.map((e, i) => '<button type="button" class="visited-pin-list-item w-full sp-dl-row" data-i="' + i + '">' +
      '<div class="visited-thumb flex items-center justify-center text-2xl" data-ph="' + i + '">' + (e.photoPath ? '' : '📝') + '</div>' +
      '<span class="min-w-0 flex-1"><span class="sp-dl-l1"><b class="text-slate-100">' + esc(e.ownerName || 'プレーヤー') + '</b><span>' + fmtYmd(e.visitDate) + '</span><span class="sp-dl-wx">' + esc(e.weather || '') + '</span></span>' +
      '<span class="sp-dl-l2 text-slate-300">' + esc(String(e.note || 'メモなし').replace(/^天気：\S+\n/, '')) + '</span><span class="sp-dl-l3 text-slate-400" data-near="' + i + '">…</span></span><span class="text-slate-500">›</span></button>').join('');
    list.querySelectorAll('.sp-dl-row').forEach(b => b.onclick = () => openDiaryDetail(DL_ALL[+b.dataset.i]));
    // 写真・周辺・天気はあとから（見えている行から）
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if(en.isIntersecting){ io.unobserve(en.target); fillRow(+en.target.dataset.i); } }), { root:list.closest('.visited-pin-box') || null, rootMargin:'200px' }) : null;
    list.querySelectorAll('.sp-dl-row').forEach(b => io ? io.observe(b) : fillRow(+b.dataset.i));
    loadWeathers(rows).then(() => { if(DL_TAB !== tabNow) return; rows.forEach((e, i) => { const w = list.querySelector('.sp-dl-row[data-i="' + i + '"] .sp-dl-wx'); if(w) w.textContent = e.weather || ''; }); });
  }
  async function fillRow(i){
    const e = DL_ALL[i], list = g('visited-pin-list'); if(!e || !list) return;
    const ph = list.querySelector('[data-ph="' + i + '"]'), nr = list.querySelector('[data-near="' + i + '"]');
    nearLabel(e.lat, e.lng).then(t => { if(nr && DL_ALL[i] === e) nr.textContent = t; });
    if(e.photoPath){ const u = await photoUrl(e); if(ph && DL_ALL[i] === e){ ph.innerHTML = u ? '<img class="visited-thumb" src="' + esc(u) + '" alt="">' : '📝'; ph.classList.toggle('sp-dl-ph', !!u); } }
  }
  // 日記の詳細：見出し「◯◯の日記」＋「自分の投稿／みんなの投稿」、写真、「yyyy/mm/dd(曜)　天気」、「◯◯周辺」、内容
  async function openDiaryDetail(e){
    if(!e) return;
    const dm = g('visited-pin-detail-modal'), body = g('visited-pin-detail-body'); if(!dm || !body) return;
    const mine = isMineE(e);
    g('visited-pin-list-modal').style.display = 'none';
    dm.classList.add('sp-diary'); dm.style.display = 'flex'; shareBtn(e);
    const h = dm.querySelector('h3'); if(h) h.innerHTML = esc(e.ownerName || 'プレーヤー') + 'の日記<span class="visited-edit-label sp-dl-who">' + (mine ? '自分の投稿' : 'みんなの投稿') + '</span>';
    body.innerHTML = '<div class="sp-dd-ph"></div><div class="sp-dd-date">' + fmtYmd(e.visitDate) + ' <span class="sp-dd-wx">' + esc(e.weather || '') + '</span></div>' +
      '<div class="sp-dd-near">…</div><div class="sp-dd-note">' + esc(String(e.note || 'メモなし').replace(/^天気：\S+\n/, '')) + '</div>' +
      '<div class="edo-foot-row">' + (mine ? '<button type="button" class="edo-btn-primary sp-dd-edit">編集</button>' : '') + '<button type="button" class="' + (mine ? 'edo-btn-cancel' : 'edo-btn-primary') + ' sp-dd-add">追加</button><button type="button" class="edo-btn-cancel sp-dd-back">戻る</button></div>';
    const close = () => { dm.style.display = 'none'; };
    body.querySelector('.sp-dd-back').onclick = () => { close(); openDiaryList(); };
    body.querySelector('.sp-dd-add').onclick = () => { close(); openDiary(e.lat, e.lng, 0); };
    const ed = body.querySelector('.sp-dd-edit');
    if(ed) ed.onclick = async () => { close(); try{ await app.openVisitedEntryForm(e); }catch(x){ toast('編集の画面を開けませんでした'); return; } diaryForm({ entry:e }); };
    nearLabel(e.lat, e.lng).then(t => { const n = body.querySelector('.sp-dd-near'); if(n) n.textContent = t; });
    if(e.weather === undefined) loadWeathers([e]).then(() => { const w = body.querySelector('.sp-dd-wx'); if(w) w.textContent = e.weather || ''; });
    if(e.photoPath){ const u = await photoUrl(e); const p = body.querySelector('.sp-dd-ph'); if(p && u) p.innerHTML = '<img src="' + esc(u) + '" class="visited-photo-preview" alt="写真">'; }
  }
  // ---------- 【ver1.7.0】登録画面はひとつに：どこから開いても「この場所のことを日記登録」（レビューは「◯◯をレビューする」）。日付の曜日・天気・◯◯周辺 ----------
  (function unifyForm(){
    const t = setInterval(() => {
      const fm = g('visited-pin-modal'); if(!fm || fm.__unify) return; fm.__unify = true; clearInterval(t);
      let shown = false;
      new MutationObserver(() => {
        const vis = getComputedStyle(fm).display !== 'none';
        if(vis && !shown){
          shown = true;
          const d = app.visitedPinDraft || {};
          if(d.reviewOf) diaryForm({ title:(d.reviewOf.name || 'この施設') + 'をレビューする' });
          else if(d.editId){ const e = (app.visitedEntries || []).find(x => x.id === d.editId); diaryForm({ entry:e || { id:d.editId, lat:d.lat, lng:d.lng } }); }
          else diaryForm();
        }else if(!vis) shown = false;
      }).observe(fm, { attributes:true, attributeFilter:['style', 'class'] });
    }, 500);
  })();
  // ---------- 【ver1.7.0】まわり500mの施設を小さなアイコンで（散歩の地図・双六の地図）→ タップで「この施設をレビューする」 ----------
  const SMALL_R = 500;
  // 小さいアイコンは、場所マスタ（江戸川双六・iCal 共通。公園・病院・保育園・飲食店・コンビニ・寺社・駅・ホテル・銭湯・パチンコ・釣り・イベント会場 など全部）から
  const CAT_EMOJI = { kouen:'⛲️', parks:'⛲️', byoin:'🏥', hospitals:'🏥', hoiku:'🧸', inshoku:'🍽', tabekiri:'🍽', '飲食店':'🍽', conveni:'🏪', temples:'⛩️', super:'🛒', 'スーパー（薬屋含む）':'🛒',
    school:'🏫', schools:'🏫', highschool:'🏫', kyouiku:'🏫', '駅（バス停含む）':'🚉', hotel:'🛏️', bunka:'🎭', fukushi:'🤝', jukunen:'👴', koban:'🚨', police:'🚨', venue:'🎪', chiku_kaikan:'🏘️', dento:'🏺', bunkazai:'🏯', sento:'♨️', tokuyou:'🏠',
    pachinko:'🎰', cafe:'☕', orange:'🧡', hospital:'🏥', clinic:'🏥', dental:'🦷', pharmacy:'💊', josan:'🤱', hyakkei:'🏞️', library:'📚', kosodate:'👶', yasai:'🥬', ryokudou:'🌳', hoken:'⚕️', jabujabu:'💦', kanchou:'🏢', sports:'🏟️', fishing:'🎣', kuyakusyo:'🏛', kyuukyuu:'🚑', reku:'🎡',
    flower:'🌸', postOffices:'🏣', yubin:'🏣', sinsuikouen:'🌊' };
  let SMALL_SRC = null;
  function smallSource(){
    if(SMALL_SRC) return SMALL_SRC;
    if(PLACES && PLACES.length && PLACES[0].cats !== undefined){
      // 位置の出どころが確かめられていない場所は出しません（東京都の会場CSVの古い座標〈約460mずれ〉・位置なし・おおよその位置）
      // ・重複（same_as：同じ施設の別の登録）や、住所の誤りが分かった資料（sento：publicBus.json の銭湯）も出しません
      const BAD = /^(tokyo_open_data|none|legacy|sento|address_estimated_chome)/;   // 丁目の中心から推定しただけの位置も出しません
      SMALL_SRC = PLACES.filter(p => !BAD.test(String(p.coord || '')) && !p.same_as).map(p => {
        const c = String((p.cats || [])[0] || ''), k = c.replace(/^[^:]+:/, '').replace(/^(facilities|destinations)\./, '');
        return { name:p.name, lat:+p.lat, lng:+p.lng, emoji:CAT_EMOJI[k] || '📍', id:p.id };
      });
      return SMALL_SRC;
    }
    // 読み込み中や読み込めなかったときは出しません。
    // （双六の施設データは、マスターが読めないとき古い資料〈publicBus.json：同じ名前の銭湯に別の町の位置〉になるため、代わりには使いません）
    placesList();
    return [];
  }
  setTimeout(() => { placesList().then(() => { SMALL_SRC = null; SM_AT = null; GM_AT = null; try{ if(MAP && POS) paintSmallFac(true); }catch(e){} try{ paintGameSmall(); }catch(e){} }); }, 1500);
  // 近くに同じ場所（10m以内）がいくつもあるときは1つだけ
  function nearUnique(list, from, r){
    const out = [];
    list.forEach(f => { if(dist(from, f) <= r && !out.some(o => dist(o, f) < 10)) out.push(f); });
    return out.sort((a, b) => dist(from, a) - dist(from, b));
  }
  const TAP_KEY = 'edogawa_fac_taps_v1', TAPQ_KEY = 'edogawa_fac_tapq_v1';
  const placeKey = f => String(f.name) + '@' + (+f.lat).toFixed(5) + ',' + (+f.lng).toFixed(5);
  // タップの記録（施設ごとの回数）：端末に記録し、保存先（Supabase の facility_taps）にも送ります（だれがタップしたかは送りません）
  function recordTap(f, mode){
    const k = placeKey(f);
    try{ const o = ld(TAP_KEY, {}); const r = o[k] || { n:0, name:f.name, e:f.emoji || '' }; r.n++; r.t = Date.now(); o[k] = r; sv(TAP_KEY, o); }catch(e){}
    try{ const q = ld(TAPQ_KEY, []); q.push({ place_key:k, name:String(f.name).slice(0, 80), lat:+f.lat, lng:+f.lng, mode }); sv(TAPQ_KEY, q.slice(-300)); }catch(e){}
    flushTaps();
  }
  let TAP_BUSY = false;
  async function flushTaps(){
    if(TAP_BUSY || !app.visitedSupabase) return;
    const q = ld(TAPQ_KEY, []); if(!q.length) return;
    TAP_BUSY = true;
    try{ const r = await app.visitedSupabase.from('facility_taps').insert(q.slice(0, 100)); if(!r.error) sv(TAPQ_KEY, ld(TAPQ_KEY, []).slice(q.slice(0, 100).length)); }catch(e){}
    TAP_BUSY = false;
  }
  setInterval(flushTaps, 60000);
  // タップしたときの吹き出し：「🏪 ◯◯」「この施設をレビューする」
  function reviewBubble(f, show){
    const box = document.createElement('div'); box.className = 'sp-rv';
    box.innerHTML = '<div class="sp-rv-n">' + esc(f.emoji || '📍') + ' ' + esc(f.name) + '</div><button type="button" class="sp-rv-go">✍️ この施設をレビューする</button>' +
      (() => { let n = 0; try{ n = app.facilityReviews ? app.facilityReviews(f).length : 0; }catch(e){} return n ? '<div class="sp-rv-c">レビュー ' + n + '件</div>' : ''; })();
    box.querySelector('.sp-rv-go').onclick = ev => { ev.stopPropagation(); show(false); openReview(f); };
    ['click', 'pointerdown', 'mousedown', 'touchstart', 'dblclick'].forEach(k => box.addEventListener(k, ev => ev.stopPropagation()));
    return box;
  }
  async function openReview(f){
    let ok = false;
    try{ ok = app.openFacilityReviewFor ? await app.openFacilityReviewFor({ name:f.name, lat:f.lat, lng:f.lng, emoji:f.emoji }) : false; }catch(e){ ok = false; }
    if(!ok) toast('レビューの画面を開けませんでした（保存先につながらないときは、時間をおいてお試しください）', 3600);
  }
  // 散歩の地図
  let SM_MARKS = [], SM_AT = null;
  function paintSmallFac(force){
    if(!MAP || !POS || !window.maplibregl) return;
    if(!force && SM_AT && dist(SM_AT, POS) < 50) return;
    SM_AT = { lat:POS.lat, lng:POS.lng };
    SM_MARKS.forEach(m => { try{ m.remove(); }catch(e){} }); SM_MARKS = [];
    const cps = COURSE ? COURSE.cps : [];
    nearUnique(smallSource(), POS, SMALL_R).filter(f => !cps.some(c => dist(c, f) < 15)).slice(0, 250).forEach(f => {
      const d = document.createElement('div'); d.className = 'sp-sf'; d.textContent = f.emoji || '📍'; d.title = f.name;
      ['pointerdown', 'mousedown', 'touchstart'].forEach(k => d.addEventListener(k, ev => ev.stopPropagation()));
      d.addEventListener('click', ev => { ev.stopPropagation(); recordTap(f, 'sampo'); askReview(f); });
      SM_MARKS.push(new maplibregl.Marker({ element:d, anchor:'center' }).setLngLat([f.lng, f.lat]).addTo(MAP));
    });
  }
  function askReview(f){
    closePost();
    const l = g('edo-sampo-pq'); if(!l) return;
    POST_AT = { lat:f.lat, lng:f.lng, acc:0 };
    const wrap = document.createElement('div'); wrap.className = 'sp-pq';
    const b = reviewBubble(f, () => closePost()); b.classList.add('sp-pq-b');
    wrap.appendChild(b); l.appendChild(wrap);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'sp-rv-x'; x.textContent = '✕'; x.onclick = closePost; b.appendChild(x);
    placePost();
    POST_T = setTimeout(closePost, 10000);
  }
  setInterval(() => { if(g('edo-sampo')?.classList.contains('show')) paintSmallFac(false); }, 3000);
  // 双六の地図：自分のいるマスのまわり500m
  let GM_LAYER = null, GM_AT = null, GM_Z = null, GM_SIG = '';
  function myPlayerLL(){
    try{ const ps = app.players || []; const me = ps.find(p => p && !p.isCpu && !p.remoteHuman) || ps[app.currentPlayerIdx]; const pm = me && (app.playerMarkers || [])[me.id]; return pm && pm.getLatLng ? pm.getLatLng() : null; }catch(e){ return null; }
  }
  // 小さいアイコンは、大きい施設アイコン（edoPoiPane）より下の層に置きます（大きいアイコンと重なっても、大きいアイコンが前）
  function smallPane(map){ try{ if(!map.getPane('edoSmallPane')){ const p = map.createPane('edoSmallPane'); p.style.zIndex = 350; } return 'edoSmallPane'; }catch(e){ return 'markerPane'; } }
  function paintGameSmall(){
    const map = app.map; if(!map || !window.L || document.body.classList.contains('edo-visited-only')) { if(GM_LAYER){ try{ GM_LAYER.remove(); }catch(e){} GM_LAYER = null; GM_AT = null; } return; }
    const ll = myPlayerLL(); if(!ll) return;
    // 【v1.8.1】小さいアイコンの吹き出し（レビューする）を開いているあいだは出しなおしません（地図が少し動くと、吹き出しが消えていました）
    if(document.querySelector('.edo-sf-pop')) return;
    const z = map.getZoom();
    // 大きいアイコン（双六の施設アイコンは、見ている場所の近くの30か所だけ）が変わったら、小さいアイコンも出しなおします
    const big = [];
    try{ map.eachLayer(l => { if(l instanceof L.Marker && l.options && l.options.icon && /facility-poi-icon|edo-pachi-icon|edo-fish-icon/.test(l.options.icon.options.className || '')) big.push(l.getLatLng()); }); }catch(e){}
    const sig = big.length + ':' + big.slice(0, 40).map(b => b.lat.toFixed(4) + ',' + b.lng.toFixed(4)).join('|') + ':' + (SMALL_SRC ? SMALL_SRC.length : 0);
    if(GM_AT && dist(GM_AT, { lat:ll.lat, lng:ll.lng }) < 40 && GM_Z === (z >= 15) && GM_SIG === sig && GM_LAYER && map.hasLayer(GM_LAYER)) return;
    GM_AT = { lat:ll.lat, lng:ll.lng }; GM_Z = z >= 15; GM_SIG = sig;
    if(!GM_LAYER){ GM_LAYER = L.layerGroup(); }
    GM_LAYER.clearLayers(); if(!map.hasLayer(GM_LAYER)) GM_LAYER.addTo(map);
    if(z < 15) return;   // 引いた地図では出しません
    // すでに大きなアイコンがある施設には出しません
    nearUnique(smallSource(), GM_AT, SMALL_R).filter(f => !big.some(b => dist({ lat:b.lat, lng:b.lng }, f) < 25)).slice(0, 250).forEach(f => {
      const mk = L.marker([f.lat, f.lng], { pane:smallPane(map), icon:L.divIcon({ className:'edo-sf-icon', html:'<div class="edo-sf">' + esc(f.emoji || '📍') + '</div>', iconSize:[30, 30], iconAnchor:[15, 15] }), keyboard:false, title:f.name });
      mk.on('click', () => {
        recordTap(f, 'game');
        const box = reviewBubble(f, () => map.closePopup());
        mk.bindPopup(box, { className:'edo-sf-pop', closeButton:true, autoPan:true, autoPanPaddingTopLeft:[16, 150], autoPanPaddingBottomRight:[16, 320], offset:[0, -10] }).openPopup();
      });
      GM_LAYER.addLayer(mk);
    });
  }
  setInterval(() => { try{ paintGameSmall(); }catch(e){} }, 2000);
  // ---------- 管理：施設タップランキング（トップページ → 管理 → 検証用メニュー） ----------
  async function openTapRanking(){
    let m = g('edo-tap-rank');
    if(!m){ m = document.createElement('div'); m.id = 'edo-tap-rank'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    m.innerHTML = '<div class="tr-box"><div class="tr-h"><b>📊 施設タップランキング</b><button type="button" class="edo-x tr-x" aria-label="閉じる">✕</button></div><div class="tr-tabs"><button type="button" data-t="all" class="on">みんな（保存先）</button><button type="button" data-t="me">この端末</button></div><div class="tr-list"><div class="tr-none">読み込み中…</div></div></div>';
    m.classList.add('show');
    m.querySelector('.tr-x').onclick = () => m.classList.remove('show');
    const paint = async t => {
      m.querySelectorAll('.tr-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      const box = m.querySelector('.tr-list'); let rows = [], note = '';
      if(t === 'all'){
        try{
          if(app.ensureVisitedLoaded) await app.ensureVisitedLoaded();
          await flushTaps();
          const r = await app.visitedSupabase.from('facility_tap_ranking').select('place_key,name,taps,last_at').order('taps', { ascending:false }).limit(100);
          if(r.error) throw r.error; rows = (r.data || []).map(x => ({ name:x.name, n:x.taps, t:x.last_at ? Date.parse(x.last_at) : 0, k:x.place_key }));
        }catch(e){ note = '保存先から読めませんでした（「supabase_施設タップの集計.sql」を実行すると、みんなの集計が見られます）'; }
      }else{
        const o = ld(TAP_KEY, {}); rows = Object.keys(o).map(k => ({ name:o[k].name, n:o[k].n, t:o[k].t, k })).sort((a, b) => b.n - a.n).slice(0, 100);
      }
      const rv = k => { try{ const m2 = /^(.*)@([\d.]+),([\d.]+)$/.exec(k); return m2 && app.facilityReviews ? app.facilityReviews({ lat:+m2[2], lng:+m2[3] }).length : 0; }catch(e){ return 0; } };
      box.innerHTML = (note ? '<div class="tr-none">' + esc(note) + '</div>' : '') + (rows.length ? rows.map((x, i) => '<div class="tr-r"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(x.name) + '</span><span class="rv">✍️' + rv(x.k) + '</span><span class="n">' + x.n.toLocaleString('ja-JP') + '回</span></div>').join('') : (note ? '' : '<div class="tr-none">まだタップの記録がありません</div>'));
    };
    m.querySelectorAll('.tr-tabs button').forEach(b => b.onclick = () => paint(b.dataset.t));
    paint('all');
  }
  // ---------- ロックモード：ONのあいだは、ロックモードのボタン以外さわれません（散歩・スタンプはそのまま） ----------
  let LOCK = false;
  function setupLock(el){
    const b = el.querySelector('.sp-lock'); let t = 0, held = false;
    const paint = () => { b.classList.toggle('on', LOCK); b.querySelector('.am-v').textContent = LOCK ? 'ON' : 'OFF'; el.classList.toggle('sp-locked', LOCK); };
    b.addEventListener('pointerdown', () => { held = false; if(!LOCK) return; clearTimeout(t); b.classList.add('hold'); t = setTimeout(() => { held = true; LOCK = false; b.classList.remove('hold'); paint(); buzz(); toast('🔓 ロックモードを解除しました', 2200); }, 1000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, () => { clearTimeout(t); b.classList.remove('hold'); }));
    b.addEventListener('click', () => {
      if(held){ held = false; return; }
      if(!LOCK){ LOCK = true; closePost(); hideInfo(); paint(); toast('🔒 ロックモード：ボタンや地図にさわれなくなります（長押しで解除）', 3200); }
      else toast('🔒 解除するときは「ロックモード」を長押ししてください', 2200);
    });
    el.querySelector('.sp-lockcover').addEventListener('click', () => toast('🔒 ロックモード中です（「ロックモード」を長押しで解除）', 2000));
    paint();
  }
  // ---------- 🗓️ 散歩カレンダー：日ごとの歩数とスタンプの数 ----------
  function dayStamps(){
    const m = {};
    ld(BOOK_KEY, []).forEach(r => (r.cps || []).forEach(c => { if(c.got){ const k = ymdLocal(new Date(c.got)); m[k] = (m[k] || 0) + 1; } }));
    return m;
  }
  const daySteps = k => Math.round((STATS.days[k] || 0) / STEP_M);
  let CAL_YM = null;
  function openCalendar(){
    let m = g('edo-sampo-cal');
    if(!m){
      m = document.createElement('div'); m.id = 'edo-sampo-cal'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m);
      m.addEventListener('click', ev => { if(ev.target === m && !m.__swiped) m.classList.remove('show'); });
      // 左右にスワイプで月を移動（左へ＝次の月、右へ＝前の月）
      let sx = null, sy = 0;
      m.addEventListener('pointerdown', ev => { if(!ev.target.closest('.cl-box')) return; sx = ev.clientX; sy = ev.clientY; m.__swiped = false; });
      m.addEventListener('pointerup', ev => {
        if(sx == null) return; const dx = ev.clientX - sx, dy = ev.clientY - sy; sx = null;
        if(Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        m.__swiped = true; setTimeout(() => { m.__swiped = false; }, 50);
        const c = CAL_YM; CAL_YM = dx < 0 ? (c.m === 11 ? { y:c.y + 1, m:0 } : { y:c.y, m:c.m + 1 }) : (c.m === 0 ? { y:c.y - 1, m:11 } : { y:c.y, m:c.m - 1 });
        openCalendar(); const bx = m.querySelector('.cl-box'); if(bx){ bx.classList.add(dx < 0 ? 'in-r' : 'in-l'); }
      });
      m.addEventListener('pointercancel', () => { sx = null; });
    }
    const now = new Date(); if(!CAL_YM) CAL_YM = { y:now.getFullYear(), m:now.getMonth() };
    const { y, m:mo } = CAL_YM, first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), st = dayStamps(), today = ymdLocal(now);
    let cells = ''; for(let i = 0; i < first.getDay(); i++) cells += '<div class="cl-c off"></div>';
    let sumS = 0, sumP = 0;
    for(let d = 1; d <= days; d++){
      const k = ymdLocal(new Date(y, mo, d)), steps = daySteps(k), sp = st[k] || 0, wd0 = new Date(y, mo, d).getDay();
      let hol = ''; try{ hol = window.__EDOGAWA_CAL && window.__EDOGAWA_CAL.holidayName ? window.__EDOGAWA_CAL.holidayName(y * 10000 + (mo + 1) * 100 + d) : ''; }catch(e){}
      const wd = hol ? 0 : wd0;   // 祝日は日曜と同じ赤
      sumS += steps; sumP += sp;
      cells += '<div class="cl-c' + (k === today ? ' today' : '') + (hol ? ' hol' : '') + (wd === 0 ? ' sun' : wd === 6 ? ' sat' : '') + '"' + (hol ? ' title="' + esc(hol) + '"' : '') + '><b>' + d + '</b>' + (steps ? '<span class="st">👣' + (steps >= 10000 ? (Math.round(steps / 100) / 10) + 'k' : steps.toLocaleString('ja-JP')) + '</span>' : '') + (sp ? '<span class="sp">㊞' + sp + '</span>' : '') + '</div>';
    }
    // いつも6週ぶん（42マス）にして、月によって枠の縦幅が変わらないように
    for(let i = first.getDay() + days; i < 42; i++) cells += '<div class="cl-c off"></div>';
    m.innerHTML = '<div class="cl-box"><div class="cl-h"><button type="button" class="cl-pv" aria-label="前の月">‹</button><b>🗓️ ' + y + '年' + (mo + 1) + '月</b><button type="button" class="cl-nx" aria-label="次の月">›</button><button type="button" class="cl-x" aria-label="閉じる">✕</button></div>' +
      '<div class="cl-w">' + WD.map((w, i) => '<span' + (i === 0 ? ' class="sun"' : i === 6 ? ' class="sat"' : '') + '>' + w + '</span>').join('') + '</div><div class="cl-g">' + cells + '</div>' +
      '<div class="cl-sum">この月　👣 ' + sumS.toLocaleString('ja-JP') + '歩　㊞ スタンプ ' + sumP + '個</div></div>';
    m.classList.add('show');
    m.querySelector('.cl-x').onclick = () => m.classList.remove('show');
    m.querySelector('.cl-pv').onclick = () => { CAL_YM = mo === 0 ? { y:y - 1, m:11 } : { y, m:mo - 1 }; openCalendar(); };
    m.querySelector('.cl-nx').onclick = () => { CAL_YM = mo === 11 ? { y:y + 1, m:0 } : { y, m:mo + 1 }; openCalendar(); };
  }
  // ---------- 占い（双六と共通）：散歩でのラッキー ----------
  //   ラッキーカラー＝背景色のとき、ミニゲームの賞金3倍／ラッキーナンバーの数だけ今日スタンプを押したら ＋￥50,000／
  //   ラッキー方角に向かうコースを完走したら ＋￥100,000
  const LUCK_KEY = 'edogawa_sampo_luck_v1';
  // ラッキー方角の幅：その方角の前後45°（「東」なら 北東〜南東のあいだ）。コースえらびの⭐️と 完走の ＋￥100,000 で同じ幅
  const LUCKY_DEG = 45;
  const DIR_DEG = { '北':0, '北東':45, '東北':45, '東':90, '南東':135, '東南':135, '南':180, '南西':225, '西南':225, '西':270, '北西':315, '西北':315 };
  const fortune = () => { try{ return app.todayFortune ? app.todayFortune() : null; }catch(e){ return null; } };
  function bearing(a, b){ const y = Math.sin((b.lng - a.lng) * rad) * Math.cos(b.lat * rad), x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lng - a.lng) * rad); return (Math.atan2(y, x) / rad + 360) % 360; }
  function courseDirOk(c, dir){
    const want = DIR_DEG[String(dir || '').trim()]; if(want == null || !c || !c.start) return false;
    const goal = c.cps[c.cps.length - 1]; const d = Math.abs(((bearing(c.start, goal) - want) + 540) % 360 - 180);
    return d <= LUCKY_DEG;
  }
  // コースえらび：現在地から その目的地への方角が ラッキー方角なら ⭐️（完走すると ＋￥100,000 のコース）
  function luckyDirTo(dest){
    try{ const f = fortune(); if(!f || !POS || !dest) return false; const want = DIR_DEG[String(f.dir || '').trim()]; if(want == null) return false;
      return Math.abs(((bearing(POS, dest) - want) + 540) % 360 - 180) <= LUCKY_DEG; }catch(e){ return false; }
  }
  // ---------- 【ver1.7.0】散歩の占い：文言は散歩向けに。ラッキーアイテムは 記念の品（1日1回） ----------
  const SP_GIFT_KEY = 'edogawa_sampo_fortune_gift_v1';
  const SP_LUCKY_KINEN = { '🚲':'clover', '🚗':'acorn', '🚃':'leaf', '🚅':'bone', '🚁':'ball', '🎒':'stone' };
  const ZEN = n => String(n).replace(/[0-9]/g, d => String.fromCharCode(d.charCodeAt(0) + 0xFEE0));
  function sampoKinenOf(f){ const id = f && SP_LUCKY_KINEN[f.item]; return KINEN.find(k => k.id === id) || null; }
  function patchFortune(){
    const el = g('edo-fortune'), f = fortune(); if(!el || !f || !el.querySelector('.ft-box') || el.__sp === el.innerHTML.length) return;
    const cn = el.querySelector('.ft-cnote'); if(cn) cn.textContent = '今日この色を使うと賞金３倍です';
    const rows = el.querySelectorAll('.ft-row');
    rows.forEach(r => {
      const k = (r.querySelector('.ft-k') || {}).textContent || '', v = r.querySelector('.ft-v'); if(!v) return;
      if(/ナンバー/.test(k)){ const sm = v.querySelector('small'); if(sm) sm.textContent = ZEN(f.num) + '番目のスタンプはいいこと起きるかも？'; }
      if(/アイテム/.test(k)){ const kn = sampoKinenOf(f); if(kn) v.innerHTML = '<span class="ft-item">' + kn.ic + '</span>' + esc(kn.n) + '<small style="display:block;font-size:11px;opacity:.85">（記念の品に入ります）</small>'; }
    });
    el.classList.add('edo-sp-ft'); el.__sp = el.innerHTML.length;
  }
  function giveSampoLucky(){
    const f = fortune(), kn = sampoKinenOf(f); if(!kn) return;
    const today = ymdLocal(new Date()); if(ld(SP_GIFT_KEY, '') === today) return;
    sv(SP_GIFT_KEY, today);
    PET.found = PET.found || {}; PET.found[kn.id] = (PET.found[kn.id] | 0) + 1; savePet();
    snack(kn.ic, '<strong>ラッキーアイテム！</strong><br>「' + esc(kn.n) + '」を手に入れました（記念の品に入りました）', 4200);
  }
  // 散歩の画面で占いを開いたとき：文言を散歩向けに。閉じたら（その日はじめてなら）ラッキーアイテム
  (function(){
    const of = app.openFortune; if(typeof of !== 'function') return;
    app.openFortune = function(){
      const r = of.apply(this, arguments);
      if(document.body.classList.contains('edo-sampo-on')){
        let n = 0, seen = false;
        const t = setInterval(() => {
          const el = g('edo-fortune'), on = !!(el && el.classList.contains('show'));
          if(on){ seen = true; patchFortune(); }
          if((seen && !on) || ++n > 600){ clearInterval(t); if(seen && !on) giveSampoLucky(); }
        }, 100);
      }
      return r;
    };
  })();
  function luckCheck(hit, all){
    const f = fortune(), out = []; if(!f) return out;
    const today = ymdLocal(new Date()), st = ld(LUCK_KEY, {});
    if(st.numDay !== today && (dayStamps()[today] || 0) >= f.num){
      st.numDay = today; out.push({ ic:String.fromCodePoint(9855 + f.num), t:'ラッキーナンバー！ 今日のスタンプ' + f.num + '個', amount:50000 });
    }
    if(all && hit.goal && COURSE && st.dirCourse !== COURSE.id && courseDirOk(COURSE, f.dir)){
      st.dirCourse = COURSE.id; out.push({ ic:'🧭', t:'ラッキー方角（' + f.dir + '）のコースを完走', amount:100000 });
    }
    if(out.length){ sv(LUCK_KEY, st); out.forEach(x => addReward({ kind:'money', amount:x.amount })); }
    return out;
  }
  // ---------- 👤マイページ（散歩）：10日間の歩数・占い・今日のイベント・スタンプ帳／ペット実績／ミニゲーム／バッジ ----------
  async function openMyPage(){
    let m = g('edo-sampo-my');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-my'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    const now = new Date(), days = [];
    for(let i = 9; i >= 0; i--){ const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ d, k:ymdLocal(d), v:daySteps(ymdLocal(d)) }); }
    const max = Math.max(1000, ...days.map(x => x.v));
    const bars = days.map(x => '<div class="mp-bc' + (x.k === ymdLocal(now) ? ' today' : '') + '"><span class="mp-bv">' + (x.v ? (x.v >= 10000 ? (Math.round(x.v / 100) / 10) + 'k' : x.v.toLocaleString('ja-JP')) : '') + '</span><i style="height:' + Math.round(x.v / max * 100) + '%"></i><span class="mp-bd">' + (x.d.getMonth() + 1) + '/' + x.d.getDate() + '</span></div>').join('');
    const f = fortune(), lucky = luckyOn();
    // 双六のマイページと同じボタン（件数つき）
    let bdg = '';
    try{ const B = window.__EDOGAWA_BADGES; const got = (B.store().got) || {}; bdg = Object.keys(got).reduce((a, k) => a + (B.DEFS.some(d => d.id === k) ? Math.min(4, got[k] | 0) : 0), 0) + '/' + B.DEFS.length * 4; }catch(e){}
    const nMini = (() => { try{ return Number((window.__EDOGAWA_BADGES.store().c || {}).mini) || 0; }catch(e){ return 0; } })();
    // 占いは双六のマイページと同じく、見出しの横に「🔯 ラッキーカラー：◯」（タップで占い）
    m.innerHTML = '<div class="mp-box"><div class="mp-h"><b>👤 マイページ</b>' + (f ? '<button type="button" class="mp-ft-pill' + (lucky ? ' on' : '') + '">🔯 ラッキーカラー：' + esc(f.color) + '</button>' : '') + '<button type="button" class="mp-x" aria-label="閉じる">✕</button></div><div class="mp-sc">' +
      '<div class="mp-sec">👣 10日間の歩数</div><div class="mp-bars">' + bars + '</div>' +
      '<div class="mp-sec mp-sec-ev">📅 今日のイベント<span class="mp-dh"></span></div><div class="mp-ev"><div class="mp-none">読み込み中…</div></div>' +
      '</div><div class="mp-btns"><button type="button" data-k="book"><i>📒</i><span>スタンプ帳' + (STATS.stamps || 0) + '個</span></button><button type="button" data-k="pet"><i>🐶</i><span>ペット実績' + ld(PETLOG_KEY, []).length + '件</span></button>' +
      '<button type="button" data-k="mini"><i>🎮</i><span>ミニゲーム' + nMini + '回</span></button><button type="button" data-k="badge"><i>🏅</i><span>バッジ ' + esc(bdg) + '</span></button></div></div>';
    m.classList.add('show');
    m.querySelector('.mp-x').onclick = () => m.classList.remove('show');
    const fp = m.querySelector('.mp-ft-pill'); if(fp) fp.onclick = () => { try{ app.openFortune(true); }catch(e){} };
    m.querySelectorAll('.mp-btns button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      holdMyPage(m);   // 【ver1.7.0】開いた画面のうしろにマイページが透けて見えないように、そのあいだは隠します（閉じたら戻します）
      if(k === 'book') openBook();
      else if(k === 'pet') openPetLog();
      else if(k === 'mini'){ try{ app.openMiniRanking(); }catch(e){ toast('ミニゲームを開けませんでした'); } }
      else if(k === 'badge'){ try{ app.openBadgeScreen(); }catch(e){ toast('バッジを開けませんでした'); } }
    });
    paintDayHead(m.querySelector('.mp-dh'));   // 【v1.8.1】「今日のイベント」の横に、トップページと同じデザインの日付・天気
    let list = null;
    try{ list = app.__edoTodayEvents ? await app.__edoTodayEvents({ withEnded:true }) : null; }catch(e){ list = null; }   // 【v1.8.1】終わったイベントも（グレー・タップできない）
    const box = m.querySelector('.mp-ev'); if(!box) return;
    if(!list || !list.length){ box.innerHTML = '<div class="mp-none">' + (list ? '今日のイベントはありません' : '読み込めませんでした') + '</div>'; return; }
    const ls = list.map(e => Object.assign({ d:POS ? dist(POS, e) : 0 }, e)).sort((a, b) => (a.ended - b.ended) || (a.d - b.d));   // 終わったイベントは下に
    // 【ver1.7.0】今日のイベントは ぜんぶ出します（マイページの中で縦にスクロール）
    box.innerHTML = ls.map((e, i) => '<button type="button" class="mp-evr' + (e.ended ? ' edo-ev-ended' : '') + '" data-i="' + i + '"' + (e.ended ? ' disabled aria-disabled="true"' : '') + '><b>' + esc(e.title) + '</b><small>' + (e.now && !e.ended ? '<i class="on">開催中</i>' : '<i>' + esc(e.time) + '〜</i>') + esc(e.venue || '') + (POS ? '・' + (luckyDirTo(e) ? '<i class="mp-lucky">⭐️</i>' : '') + fmtM(e.d) : '') + '</small></button>').join('');
    // タップ：「イベントへGo！」と同じく、その会場へのコース（「戻る」でこのマイページへ）
    box.querySelectorAll('.mp-evr').forEach(b => b.onclick = () => { const e = ls[+b.dataset.i]; if(e && !e.ended) evGoFromMy(e); });
  }
  // 【ver1.7.0】マイページの「今日のイベント」から イベントへGo！
  //   ・歩いているコースがあっても、そのまま「イベントへGo！」のコースを作ります（いまのコースは「決定」するまで残します）
  //   ・「戻る」：もとのコース（あれば）にもどして、マイページを開きなおします
  //   ・「決定」：歩いているコースがあれば 変更してよいか確かめてから、イベントへGo！のコースに変えます
  // 【v1.8.1】トップページと同じデザインの日付・天気（◯月◯日・六曜・曜日・天気）を入れます
  function paintDayHead(el){
    if(!el || !window.__EDOGAWA_CAL || typeof window.__EDOGAWA_CAL.todayHead !== 'function') return;
    window.__EDOGAWA_CAL.todayHead().then(h => { if(el.isConnected) el.innerHTML = h; }).catch(() => {});
  }
  let MY_EV = null;
  function evGoFromMy(e){
    if(!e) return;
    if(!POS){ toast('現在地がわかってから、もう一度お試しください', 3000); return; }
    if(!inWard(e)){ toast('この会場は地図にのせられないため、コースを作れません', 3200); return; }
    g('edo-sampo-my')?.classList.remove('show');
    const old = COURSE && !COURSE.preview ? COURSE : null;
    MY_EV = { old };
    const ev = MODES.find(m => m.ev);
    CUR_MODE = ev; paintTitle();
    hideInfo();
    goEvent(Object.assign({ d:dist(POS, e) }, e));
  }
  function myEvBack(){
    const st = MY_EV; MY_EV = null;
    g('edo-sampo-pv')?.classList.remove('show');
    hideEventDetail();
    COURSE = st && st.old ? st.old : null;
    if(COURSE){ const md = MODES.find(m => m.k === COURSE.mode); if(md) CUR_MODE = md; drawCourse(); paintCourse(); paintTitle(); paintFoot(); paintDock(); setFollow(true); center(true); }
    else{ drawCourse(); paintFoot(); paintDock(); paintPanel(); paintTitle(); setFollow(true); center(true); }
    setTimeout(() => { try{ openMyPage(); }catch(x){} }, 120);
  }
  // ペット実績：拾ってきたもののログ
  function openPetLog(){
    let m = g('edo-sampo-petlog');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-petlog'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    const lg = ld(PETLOG_KEY, []);
    const fd = d => (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ') ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    m.innerHTML = '<div class="pl-box"><div class="pl-h"><b>🐶 ペット実績</b><span>' + lg.length + '件</span><button type="button" class="pl-x" aria-label="閉じる">✕</button></div><div class="pl-list">' +
      (lg.length ? lg.map(x => '<div class="pl-r"><span class="ic">' + esc(x.ic) + '</span><span class="nm">' + esc(x.n) + '</span><span class="t">' + fd(new Date(x.t)) + '</span></div>').join('') : '<div class="pl-none">' + (PET.has ? 'まだ何も拾ってきていません' : 'はじめて目的地までクリアすると、ペットがついてきます') + '</div>') +
      '</div>' + (KINEN.length ? '<button type="button" class="pl-kinen">🎖️ 記念の品（' + kinenCount() + '）</button>' : '') + '</div>';
    m.classList.add('show');
    m.querySelector('.pl-x').onclick = () => m.classList.remove('show');
    const kb = m.querySelector('.pl-kinen'); if(kb) kb.onclick = () => openKinen();
  }
  function pauseSampo(){
    const el = g('edo-sampo'); if(!el) return;
    el.classList.remove('show'); document.body.classList.remove('edo-sampo-on'); document.body.classList.add('edo-sampo-paused');
    let b = g('edo-sampo-back');
    if(!b){ b = document.createElement('button'); b.type = 'button'; b.id = 'edo-sampo-back'; b.setAttribute('data-edo-norc', '1'); b.innerHTML = '👣 さんぽにもどる'; b.onclick = resumeSampo; document.body.appendChild(b); }
    b.classList.add('show');
  }
  function resumeSampo(){
    g('edo-sampo-back')?.classList.remove('show'); document.body.classList.remove('edo-sampo-paused');
    const el = g('edo-sampo'); if(!el) return;
    el.classList.add('show'); document.body.classList.add('edo-sampo-on');
    setTimeout(() => { try{ MAP && MAP.resize(); }catch(e){} }, 60);
    paintDock(); resetPet(); if(!PREVIEW()){ setFollow(true); center(false); }
  }
  // 👣さんぽモード：コースの中止・モードを選びなおす・散歩を終わる
  function openModeMenu(){
    let m = g('edo-sampo-menu');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-menu'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    const mode = COURSE ? (MODES.find(x => x.k === COURSE.mode) || MODES[0]) : null;
    m.innerHTML = '<div class="sm-box"><div class="sm-h">👣 さんぽモード</div>' +
      (COURSE ? '<div class="sm-now">' + mode.ic + ' ' + esc(mode.name) + '<small>目的地：' + esc(COURSE.dest) + '（約' + COURSE.km + 'km）・スタンプ ' + COURSE.cps.filter(c => c.got).length + ' / ' + COURSE.cps.length + '</small></div>' : '<div class="sm-now">まだコースを選んでいません</div>') +
      (COURSE ? '<button type="button" class="sm-b sm-stop">' + (nextCp() ? '⏹ このコースを中止する' : '🏁 このコースを終える') + '</button>' : '<button type="button" class="sm-b sm-pick">🗺️ モードを選ぶ</button>') +
      '<button type="button" class="sm-b sm-end">🚪 散歩を終わる（もとの画面へ）</button><button type="button" class="sm-b sm-x">とじる</button></div>';
    m.classList.add('show');
    const q = s2 => m.querySelector(s2);
    q('.sm-x').onclick = () => m.classList.remove('show');
    q('.sm-end').onclick = () => { m.classList.remove('show'); close(); };
    if(q('.sm-stop')) q('.sm-stop').onclick = () => { m.classList.remove('show'); stopCourse(); };
    if(q('.sm-pick')) q('.sm-pick').onclick = () => { m.classList.remove('show'); paintPanel(); };
  }
  // 双六と同じスナックバー（画面の上のお知らせ）
  function snack(ic, html, ms){
    const el = g('edogawa-stat-toast'); if(!el){ const t = g('edo-sampo-toast'); if(t){ t.textContent = ic + ' ' + html.replace(/<[^>]*>/g, ''); t.classList.add('show'); clearTimeout(t.__t); t.__t = setTimeout(() => t.classList.remove('show'), ms || 3600); } return; }
    try{ clearTimeout(app._statToastTimer); }catch(e){}
    el.innerHTML = '<span class="text-lg mr-1">' + ic + '</span>' + html;
    el.classList.remove('hidden', 'opacity-0'); el.classList.add('opacity-100');
    app._statToastTimer = setTimeout(() => { el.classList.add('opacity-0'); setTimeout(() => el.classList.add('hidden'), 250); }, ms || 3600);
  }
  // バッジ「ミニゲーム」も数えます
  function bumpMini(){ try{ const B = window.__EDOGAWA_BADGES; if(B && B.setLocal) B.setLocal('mini', (Number((B.store().c || {}).mini) || 0) + 1); }catch(e){} }
  // 【ver1.7.0】バッジ「スタンプ数」「歩数」「予定登録」「イベント参加」の値（双六のバッジから読みます）
  app.__edoSampoBadge = function(id){
    try{
      if(id === 'stamp') return Math.max(0, Number(ld(STATS_KEY, {}).stamps) || 0);
      if(id === 'steps'){ const d = ld(STATS_KEY, {}).days || {}; return Math.round(Object.keys(d).reduce((a, k) => a + (Number(d[k]) || 0), 0) / STEP_M); }
      if(id === 'plan'){ const o = ld('edogawa_event_reward_v1', {}); return Object.keys(o.cal || {}).length; }
      if(id === 'evgo') return ld(BOOK_KEY, []).filter(r => r.mode === 'ev' && (r.cps || []).some(c => c.goal && c.got)).length;
    }catch(e){}
    return 0;
  };
  function toast(t, ms){ const el = g('edo-sampo-toast'); if(!el || !g('edo-sampo').classList.contains('show')){ snack('ℹ️', esc(t), ms || 3000); return; } el.textContent = t; el.classList.add('show'); clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('show'), ms || 2600); }

  // テーマ（背景色）ごとのルートの色：建物の色とかぶらない色
  const ROUTE_COLOR = { black:'#e11d48', white:'#e11d48', blue:'#e11d48', red:'#1d4ed8', yellow:'#7c3aed', green:'#c026d3' };
  function themeKey(){ try{ return localStorage.getItem('edogawa_theme_v1') || 'black'; }catch(e){ return 'black'; } }
  function routeColor(){ return ROUTE_COLOR[themeKey()] || '#e11d48'; }
  function paintRoute(){ try{ if(MAP && MAP.getLayer('route')) MAP.setPaintProperty('route', 'line-color', routeColor()); }catch(e){} }
  // 【ver1.7.0】背景色（テーマ）を変えたら、散歩の地図も すぐに同じ色に（地図の色・3D建物の色・ルートの色）
  function paintMapTheme(){
    if(!MAP) return;
    try{ if(MAP.getLayer('b') && app.__edoBldgColor) MAP.setPaintProperty('b', 'fill-extrusion-color', app.__edoBldgColor()); }catch(e){}
    try{
      const src = MAP.getSource('base'), url = app.__edoBasemapUrl ? app.__edoBasemapUrl() : null;
      if(src && url && (!src.tiles || src.tiles[0] !== url)){
        if(typeof src.setTiles === 'function') src.setTiles([url]);
        else{ const before = MAP.getStyle().layers[1] ? MAP.getStyle().layers[1].id : undefined; MAP.removeLayer('base'); MAP.removeSource('base'); MAP.addSource('base', { type:'raster', tiles:[url], tileSize:256, maxzoom:18 }); MAP.addLayer({ id:'base', type:'raster', source:'base' }, before); }
      }
    }catch(e){}
    paintRoute();
  }
  try{ new MutationObserver(() => setTimeout(paintMapTheme, 30)).observe(document.body, { attributes:true, attributeFilter:['data-edo-theme', 'class'] }); }catch(e){}
  (function(){ const oc = app.chooseTheme; if(typeof oc === 'function') app.chooseTheme = function(){ const r = oc.apply(this, arguments); setTimeout(paintMapTheme, 30); setTimeout(paintMapTheme, 400); return r; }; })();
  function buildMap(){
    if(MAP || !window.maplibregl) return;
    const base = app.__edoBasemapUrl ? app.__edoBasemapUrl() : 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png';
    const c = POS || { lat:35.7067, lng:139.8683 };
    const sources = { base:{ type:'raster', tiles:[base], tileSize:256, maxzoom:18 },
                      route:{ type:'geojson', data:{ type:'FeatureCollection', features:[] } } };
    const layers = [{ id:'base', type:'raster', source:'base' }];
    // 【ver1.7.0】3D建物は設定（3D建物 ON/OFF。スペックが低い端末は最初からOFF）に合わせます
    if(app.__edoBldgTiles && (!app.buildings3dEnabled || app.buildings3dEnabled())){
      sources.plateau = { type:'vector', tiles:[app.__edoBldgTiles], minzoom:10, maxzoom:16 };
      layers.push({ id:'b', type:'fill-extrusion', source:'plateau', 'source-layer':'bldg', minzoom:13,
        paint:{ 'fill-extrusion-color':app.__edoBldgColor ? app.__edoBldgColor() : '#64748b', 'fill-extrusion-opacity':.8, 'fill-extrusion-height':['coalesce', ['get', 'measuredHeight'], 0] } });
    }
    // 【ver1.7.0】ルート：外側に濃い縁取り・白・テーマの建物の色と見分けやすい色（赤い建物なら青 など）
    layers.push({ id:'route-halo', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':'#0f172a', 'line-width':13, 'line-opacity':.8 } });
    layers.push({ id:'route-casing', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':'#ffffff', 'line-width':9, 'line-opacity':1 } });
    layers.push({ id:'route', type:'line', source:'route', layout:{ 'line-cap':'round', 'line-join':'round' }, paint:{ 'line-color':routeColor(), 'line-width':6, 'line-dasharray':[1.6, 0.9] } });
    try{
      MAP = new maplibregl.Map({ container:'edo-sampo-map', center:[c.lng, c.lat], zoom:ZOOM, pitch:pitchNow(), bearing:0, maxPitch:85,
        attributionControl:false, fadeDuration:0, renderWorldCopies:false, style:{ version:8, sources, layers } });
      MAP.on('dragstart', () => { FOLLOW = false; g('edo-sampo')?.querySelector('.sp-follow')?.classList.remove('on'); syncMeMode(); });
      // 画面をタップしたら枠を表示し、その場所に「この場所でいいですか？」（投稿）
      MAP.on('click', ev => { if(TEST_TAP){ onPos({ lat:ev.lngLat.lat, lng:ev.lngLat.lng, acc:5, test:true }); return; } if(!PREVIEW()) askPost(ev.lngLat.lat, ev.lngLat.lng, 0, false); });
      MAP.on('move', placePost);
      MAP.on('load', () => { drawCourse(); });
    }catch(e){ console.warn('[sampo] map', e); MAP = null; }
  }
  // 【ver1.7.0】追いかけ中は、自分のアイコンを画面の中心に固定し（1ミリも動かさない）、地図のほうを動かします
  function fixedMe(){
    const root = g('edo-sampo'); if(!root) return null;
    let f = root.querySelector('.sp-me-fixed');
    if(!f){ f = document.createElement('div'); f.className = 'sp-me sp-me-fixed'; f.innerHTML = '<div class="sp-me-av">' + avatarHtml() + '</div><div class="sp-me-dot"></div>'; root.querySelector('.sp-map').insertAdjacentElement('afterend', f); }
    return f;
  }
  function syncMeMode(){
    const f = fixedMe(); const on = meFixed();
    if(f) f.style.display = on ? '' : 'none';
    if(ME) ME.getElement().style.visibility = on ? 'hidden' : 'visible';
    try{ syncPet(); }catch(e){}
  }
  function placeMe(){
    syncMeMode();
    if(!MAP || !POS || !window.maplibregl) return;
    if(!ME){
      // 地図を手で動かしているあいだも、🐶は自分のアイコンのそばにいます
      const d = document.createElement('div'); d.className = 'sp-me'; d.innerHTML = '<div class="sp-me-av">' + avatarHtml() + '</div><div class="sp-me-dot"></div><span class="sp-me-pet">🐶</span>';
      ME = new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([POS.lng, POS.lat]).addTo(MAP);
    }else ME.setLngLat([POS.lng, POS.lat]);
  }
  // 【ver1.7.0 修正】地図を動かしたあと 📍 で戻るとき、地図が戻りきるまでは自分のアイコンを地図の上（本当の現在地）に置いたままにします
  //   （これまでは、すぐに画面の中心へ固定したため、地図と一緒に自分のアイコンまで動いて見えていました）
  let EASE_HOLD = false, HOLD_T = 0;
  const meFixed = () => FOLLOW && !!POS && !EASE_HOLD;
  function releaseHold(){ clearTimeout(HOLD_T); if(!EASE_HOLD) return; EASE_HOLD = false; syncMeMode(); }
  function center(anim){
    syncMeMode();
    if(MAP && POS){
      try{
        const o = { center:[POS.lng, POS.lat], pitch:pitchNow(), duration:anim ? 900 : 0, easing:t => t, essential:true };
        if(MAP.getZoom() < ZOOM - 1.5) o.zoom = ZOOM;   // 引いた地図（コースの確認など）からは、元の近さに戻します
        MAP.easeTo(o);
        if(EASE_HOLD){ if(anim){ MAP.once('moveend', releaseHold); clearTimeout(HOLD_T); HOLD_T = setTimeout(releaseHold, 1600); } else releaseHold(); }
      }catch(e){ releaseHold(); }
    }else releaseHold();
  }
  function setFollow(on){ if(on && !FOLLOW){ EASE_HOLD = true; clearTimeout(HOLD_T); HOLD_T = setTimeout(releaseHold, 300); } FOLLOW = !!on; g('edo-sampo')?.querySelector('.sp-follow')?.classList.toggle('on', FOLLOW); syncMeMode(); }

  // ---------- 現在地 ----------
  // 【ver1.7.0】検証用メニューから開いたときは、江戸川区の外のGPSでも検証できるように、西葛西駅にいることにします
  //   （区の外で最初に取れた位置を西葛西駅に重ね、そこからの動きはそのまま反映。区の中に入ったら本当の位置に戻します）
  let DEV_GPS = false, DEV_ANCHOR = null, DEV_TOLD = false;
  const DEV_BASE = () => { try{ const s = app.RAIL_STATIONS && app.RAIL_STATIONS['西葛西']; if(s && isFinite(s.lat)) return { lat:+s.lat, lng:+s.lng }; }catch(e){} return { lat:35.664567, lng:139.859254 }; };
  function devPos(p){
    if(!DEV_GPS || p.test) return p;
    if(inWard(p)){ DEV_ANCHOR = null; return p; }
    if(!DEV_ANCHOR) DEV_ANCHOR = { lat:p.lat, lng:p.lng };
    if(!DEV_TOLD){ DEV_TOLD = true; setTimeout(() => toast('🧪 検証用：江戸川区の外のため、西葛西駅にいることにしています', 4200), 600); }
    const b = DEV_BASE();
    return Object.assign({}, p, { lat:b.lat + (p.lat - DEV_ANCHOR.lat), lng:b.lng + (p.lng - DEV_ANCHOR.lng), dev:true });
  }
  function onPos(p){
    if(!p || !isFinite(p.lat) || !isFinite(p.lng)) return;
    p = devPos(p);
    const prev = POS; POS = { lat:p.lat, lng:p.lng, acc:p.acc || 0, cached:!!p.cached };
    // 【ver1.7.0】歩き出したら：いつでも自分の位置を画面の中心に戻し（自分のアイコンは動かさず、地図が動く）、枠は閉じます
    const moved = !!(prev && !prev.cached && dist(prev, POS) >= 3 && dist(prev, POS) <= 3000);
    if(moved){ LAST_MOVE = Date.now(); if(!PREVIEW() && !FOLLOW) setFollow(true); MG_WALK += dist(prev, POS); }
    if(!p.cached && !p.test) rememberPos(POS);
    if(prev && !prev.cached && !p.test && (p.acc || 0) <= 50){   // テストの移動は歩いた距離に入れません
      const d = dist(prev, POS);
      if(d >= 3 && d <= 200){
        walkAdd(d);
        if(COURSE) COURSE.walked = (COURSE.walked || 0) + d;
        saveCourse();
      }
    }
    placeMe(); if(FOLLOW && !PREVIEW()) center(!!prev);
    checkStamp(); paintStat(); paintFoot(); mgTick(); paintHere(); paintDock(); paintSmallFac(false);
    const nowIn = inWard(POS);
    // 【v1.8.2】イベント一覧・目的地の一覧などを開いているときは、くわしい位置が届いても「どのくらい歩く？」に戻しません
    //   （トップページの「イベントへGo！」で一覧を出したあと、数秒して 1・3・5・10km の選択に変わってしまっていたため）
    //   江戸川区の外に出たときだけは、知らせるために戻します
    if(!COURSE && (!CUR_MODE || (WAS_IN === true && !nowIn)) && (!prev || prev.cached || nowIn !== WAS_IN)) paintPanel();
    if(COURSE && WAS_IN === true && !nowIn) toast('📍 江戸川区の外に出ました。江戸川区内の場所でご利用ください', 4000);
    WAS_IN = nowIn;
    tryPick();
  }
  // 【ver1.7.0】起動を速く：トップページなどで取った最後の位置をすぐ使い、精度の高い位置が届いたら差しかえます
  const LASTPOS_KEY = 'edogawa_last_pos_v1';
  function rememberPos(p){ try{ localStorage.setItem(LASTPOS_KEY, JSON.stringify({ lat:p.lat, lng:p.lng, acc:p.acc || 0, t:Date.now() })); }catch(e){} }
  // 【v1.8.1】「江戸川さんぽ」ボタン（双六のフッター・トップページの江戸川さんぽモード）を押したときに、先に1回だけ現在地を確かめます。
  //   そのあと（1km〜10km・おでかけフリー探索・イベントへGo！）は、この位置を使って、位置情報を読みなおさずに進みます
  let PRE = null;
  const preFresh = () => !!(PRE && Date.now() - PRE.at < 2 * 60000);
  function getPosOnce(){
    return new Promise(res => {
      let done = false; const fin = p => { if(done) return; done = true; if(p){ PRE = Object.assign({ at:Date.now() }, p); rememberPos(p); } res(p || null); };
      const fallback = () => { try{ const lg = app.lastGeo; if(lg && isFinite(lg.lat)) return fin({ lat:lg.lat, lng:lg.lng, acc:lg.acc || 50 }); }catch(e){}
        try{ const o = JSON.parse(localStorage.getItem(LASTPOS_KEY) || 'null'); if(o && Date.now() - o.t < 10 * 60000) return fin({ lat:o.lat, lng:o.lng, acc:o.acc }); }catch(e){} fin(null); };
      if(preFresh()) return fin(PRE);
      if(!navigator.geolocation) return fallback();
      try{ navigator.geolocation.getCurrentPosition(pos => fin({ lat:pos.coords.latitude, lng:pos.coords.longitude, acc:pos.coords.accuracy }), fallback, { enableHighAccuracy:false, maximumAge:60000, timeout:8000 }); }catch(e){ fallback(); }
      setTimeout(fallback, 9000);
    });
  }
  function quickPos(){
    if(POS) return;
    if(preFresh()){ onPos({ lat:PRE.lat, lng:PRE.lng, acc:PRE.acc || 30 }); return; }   // 【v1.8.1】確かめたばかりの位置を使います（読みなおしません）
    try{ const lg = app.lastGeo; if(lg && isFinite(lg.lat) && isFinite(lg.lng)){ onPos({ lat:lg.lat, lng:lg.lng, acc:lg.acc || 50, cached:true }); return; } }catch(e){}
    try{ const o = JSON.parse(localStorage.getItem(LASTPOS_KEY) || 'null'); if(o && Date.now() - o.t < 30 * 60000){ onPos({ lat:o.lat, lng:o.lng, acc:o.acc, cached:true }); } }catch(e){}
    // 精度は低くても速い位置（キャッシュ可）を先に取ります
    try{ navigator.geolocation && navigator.geolocation.getCurrentPosition(pos => { if(!POS || POS.cached) onPos({ lat:pos.coords.latitude, lng:pos.coords.longitude, acc:pos.coords.accuracy, cached:pos.coords.accuracy > 60 }); }, () => {}, { enableHighAccuracy:false, maximumAge:10 * 60000, timeout:4000 }); }catch(e){}
  }
  // 位置情報がすでに許可されていれば、ページを開いたときに位置を取っておきます（さんぽを開いたときにすぐ出せるように）
  try{
    if(navigator.permissions && navigator.geolocation) navigator.permissions.query({ name:'geolocation' }).then(st => {
      if(st && st.state === 'granted') navigator.geolocation.getCurrentPosition(pos => rememberPos({ lat:pos.coords.latitude, lng:pos.coords.longitude, acc:pos.coords.accuracy }), () => {}, { enableHighAccuracy:false, maximumAge:10 * 60000, timeout:15000 });
    }).catch(() => {});
  }catch(e){}
  function startWatch(){
    if(WATCH != null || !navigator.geolocation) return;
    try{
      WATCH = navigator.geolocation.watchPosition(pos => { if(!TEST_TAP) onPos({ lat:pos.coords.latitude, lng:pos.coords.longitude, acc:pos.coords.accuracy }); },
        err => { if(!POS) paintPanel('📍 現在地を取得できませんでした（位置情報の許可を確認してください）'); },
        { enableHighAccuracy:true, maximumAge:5000, timeout:20000 });
    }catch(e){}
  }
  function stopWatch(){ if(WATCH != null){ try{ navigator.geolocation.clearWatch(WATCH); }catch(e){} WATCH = null; } }

  // ---------- パネル（モード → 目的地 → スタンプラリー） ----------
  // 【ver1.7.0】日ごとの歩いた距離は、日本の日付（端末の日付）で記録します（これまでは朝9時前の分が前の日になっていました）
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const todayM = () => STATS.days[dayKey()] || 0;
  function walkAdd(d){
    STATS = ld(STATS_KEY, STATS);   // 双六の画面の記録と合わせます
    STATS.days = STATS.days || {};
    STATS.totalM = (STATS.totalM || 0) + d; STATS.steps = Math.round(STATS.totalM / STEP_M);
    const k = dayKey(); STATS.days[k] = (STATS.days[k] || 0) + d;
    saveStats();
  }
  // ---------- 【ver1.7.0】散歩モードでなくても、アプリを開いているあいだは歩いた距離（歩数）を数えます ----------
  //   位置情報をすでに許可しているときだけ（双六の画面で許可を求める表示は出しません）。散歩の画面を開いているときは、散歩の画面で数えます。
  //   乗り物での移動は数えないよう、秒速3.5m（時速約12.6km）より速い移動と、精度の悪い位置（50mより悪い）は入れません。
  let BG_WATCH = null, BG_LAST = null;
  const sampoWatching = () => !!(g('edo-sampo') && g('edo-sampo').classList.contains('show') && WATCH != null);
  function onBgPos(pos){
    const c = pos && pos.coords; if(!c) return;
    if(sampoWatching()){ BG_LAST = null; return; }
    const p = { lat:c.latitude, lng:c.longitude, acc:c.accuracy || 0, t:pos.timestamp || Date.now() };
    if(p.acc > 50) return;
    if(BG_LAST){
      const d = dist(BG_LAST, p), dt = Math.max(1, (p.t - BG_LAST.t) / 1000);
      if(d < 3) return;                                    // 止まっているときのゆれは入れません
      if(d <= 200 && d / dt <= 3.5) walkAdd(d);
    }
    BG_LAST = p;
  }
  function bgStart(){
    if(BG_WATCH != null || !navigator.geolocation) return;
    try{ BG_WATCH = navigator.geolocation.watchPosition(onBgPos, () => {}, { enableHighAccuracy:true, maximumAge:5000, timeout:60000 }); }catch(e){ BG_WATCH = null; }
  }
  function bgRestart(){ if(BG_WATCH != null){ try{ navigator.geolocation.clearWatch(BG_WATCH); }catch(e){} BG_WATCH = null; } BG_LAST = null; bgStart(); }
  (function bgInit(){
    let started = false;
    const go = () => { if(started) return; started = true; bgStart(); };
    try{
      if(navigator.permissions && navigator.permissions.query){
        navigator.permissions.query({ name:'geolocation' }).then(st => { if(st.state === 'granted') go(); st.onchange = () => { if(st.state === 'granted') go(); }; }).catch(() => {});
      }
    }catch(e){}
    // 許可の状態が分からない端末：アプリが一度位置を取れたら始めます
    const iv = setInterval(() => { try{ if(app.lastGeo && isFinite(app.lastGeo.lat)){ go(); clearInterval(iv); } }catch(e){} if(started) clearInterval(iv); }, 10000);
    // 画面に戻ってきたら、止められていた位置の取得をやりなおします
    document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && started) bgRestart(); });
  })();
  function paintStat(){
    paintTitle();
    const el = g('edo-sampo-info'); if(el && el.classList.contains('show')) paintInfo();
  }
  // ヘッダーのモード名（コースを決めたら、実際のコースの距離）
  let CUR_MODE = null;
  function paintTitle(){
    const el = g('edo-sampo-ttl'); if(!el) return;
    const m = COURSE ? (MODES.find(x => x.k === COURSE.mode) || MODES[0]) : CUR_MODE;
    el.textContent = m ? m.ic + m.name + ' ' + (COURSE ? (isFree() ? '' : COURSE.km + 'km') : m.ev || m.free || m.q ? '' : '約' + m.km + 'km') : '👣 さんぽスタンプラリー';
    paintDock();
  }
  // 【ver1.7.0】江戸川区の外では使えません（区の境界で判定）
  function inWard(p){ try{ return typeof window.__EDOGAWA_IN_WARD === 'function' ? !!window.__EDOGAWA_IN_WARD(p.lat, p.lng) : true; }catch(e){ return true; } }
  let WAS_IN = null;
  // 【v1.8.1】さんぽを始めるとき（1km・3km・5km・10km・おでかけフリー探索・イベントへGo！）は、まず現在地を確かめ、
  //   江戸川区の外なら、コースの選択画面・一覧を出さずに「江戸川区内の場所でご利用ください」を出して、もとの画面（双六・トップページ）へ戻します
  let LAUNCH = false;
  function showOutWard(){
    let m = g('edo-sp-outw');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sp-outw'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    m.innerHTML = '<div class="ow-box" role="dialog" aria-modal="true"><div class="ow-t">📍 江戸川区内の場所でご利用ください</div><div class="ow-s">いまは江戸川区の外にいるようです。江戸川区内に入ると、コースを選べます。</div><button type="button" class="ow-ok">OK</button></div>';
    m.querySelector('.ow-ok').onclick = () => m.classList.remove('show');
    m.classList.add('show');
  }
  function outWard(){
    LAUNCH = false;
    if(COURSE && COURSE.preview){ COURSE = null; try{ drawCourse(); }catch(e){} }
    CUR_MODE = null;
    close(); showOutWard();
  }
  const wardNG = () => !!(POS && !inWard(POS));
  function paintPanel(msg){
    const el = g('edo-sampo-panel'); if(!el) return;
    if(COURSE){ paintCourse(); return; }
    if(!POS || LAUNCH){ el.className = 'sp-panel mid'; el.innerHTML = '<div class="sp-wait">' + esc(msg || '📍 現在地を確認しています…') + '</div>'; return; }
    el.className = 'sp-panel mid';
    if(!inWard(POS)){
      el.innerHTML = '<div class="sp-out">📍 江戸川区内の場所でご利用ください<small>いまは江戸川区の外にいるようです。江戸川区内に入ると、コースを選べます。</small></div>';
      return;
    }
    CUR_MODE = null; paintTitle();
    el.innerHTML = '<div class="sp-h">どのくらい歩く？</div><div class="sp-today">👣 今日 <b>' + fmtM(todayM()) + '</b>（約' + Math.round(todayM() / STEP_M).toLocaleString('ja-JP') + '歩）</div>' +
      // 【ver1.7.0】上に小さく「イベントへGo！」、まん中に 1km・3km・5km・10km（色分け）、下に小さく「おでかけフリー探索」（トップページの「江戸川さんぽモード」と同じ並び）
      '<button type="button" class="sp-mode sp-ev sp-link">🎪 イベントへGo！</button>' +
      '<div class="sp-kmgrid">' + MODES.filter(m => !m.ev && !m.free && !m.q).map(m =>
      '<button type="button" class="sp-mode sp-km c' + m.k + '" data-k="' + m.k + '"><b>' + m.km + '<small>km</small></b><span>' + esc(m.name).replace(/モード$/, '<br>モード').replace('ガッツリどんどん', 'ガッツリ<br>どんどん') + '</span></button>').join('') + '</div>' +
      '<button type="button" class="sp-mode sp-free sp-link">🧭 おでかけフリー探索</button>';
    el.querySelector('.sp-free').onclick = () => { pickFree(); if(COURSE && COURSE.preview) previewGo(); };   // おでかけフリー探索は、確認なしで すぐスタート
    el.querySelectorAll('.sp-mode:not(.sp-ev):not(.sp-free)').forEach(b => b.onclick = () => pickMode(MODES.find(m => m.k === +b.dataset.k)));
    el.querySelector('.sp-ev').onclick = pickEvent;
  }
  function pickMode(mode){
    const el = g('edo-sampo-panel'); if(!el || !POS) return;
    if(wardNG()){ outWard(); return; }
    const maxM = mode.km * 1000 * STRAIGHT, minM = Math.min(maxM * 0.35, 600);
    // ⭐️ラッキー方角の目的地を先に（そのあと 公共施設 → 遠い順）
    //   ⭐️は先頭に 最大10か所。そのほかは これまでの並び（ほかの方角も選べるように）
    const all = facilities().map(f => Object.assign({ d:dist(POS, f) }, f)).filter(f => f.d <= maxM && f.d >= minM)
      .map(f => Object.assign(f, { lk:luckyDirTo(f) ? 0 : 1 })).sort((a, b) => (a.tier - b.tier) || (b.d - a.d));
    const top = all.filter(f => !f.lk).slice(0, 10);
    const list = top.concat(all.filter(f => !top.includes(f))).slice(0, 80);
    CUR_MODE = mode; paintTitle();
    el.className = 'sp-panel list';
    el.innerHTML = '<div class="sp-lh"><button type="button" class="sp-back">‹ もどる</button><b>' + mode.ic + ' ' + esc(mode.name) + '</b><span>半径約' + fmtM(maxM) + '</span></div>' +
      (list.length ? '<div class="sp-sub">目的地を選んでください（' + (list.some(f => !f.lk) ? '⭐️ラッキー方角・' : '') + '公共施設が先に並びます）</div><div class="sp-list">' + list.map((f, i) =>
        '<button type="button" class="sp-fac" data-i="' + i + '"><span class="ic">' + esc(f.emoji) + '</span><span class="nm">' + esc(f.name) + '</span><span class="d">' + (!f.lk ? '<i class="sp-lucky" title="ラッキー方角">⭐️</i>' : '') + fmtM(f.d) + '</span></button>').join('') + '</div>'
        : '<div class="sp-wait">この範囲に施設が見つかりませんでした（施設のデータを読み込み中かもしれません）</div>');
    el.querySelector('.sp-back').onclick = () => paintPanel();
    el.querySelectorAll('.sp-fac').forEach(b => b.onclick = () => makeCourse(mode, list[+b.dataset.i]));
  }

  // ---------- 【ver1.7.0】イベントへGo！：今日のイベントの中から、現在地にいちばん近い会場へ ----------
  //   近すぎる会場（300m未満）は飛ばします。距離に合わせて、チェックポイントは 1kmあたり3か所・ミニゲームは 1kmあたり15個
  // 【ver1.7.0】イベントへGo！：今日のイベントを、現在地から近い順に一覧（開催中・これから開催のもの）→ 選ぶとコースとイベントの詳細
  let EV_SEL = null;
  async function pickEvent(){
    const el = g('edo-sampo-panel'); if(!el || !POS) return;
    if(wardNG()){ outWard(); return; }
    const ev = MODES.find(m => m.ev);
    CUR_MODE = ev; paintTitle();
    el.className = 'sp-panel mid'; el.innerHTML = '<div class="sp-wait">🎪 今日のイベントを探しています…</div>';
    let list = null;
    try{ list = typeof app.__edoTodayEvents === 'function' ? await app.__edoTodayEvents({ withEnded:true }) : null; }catch(e){ list = null; }   // 【v1.8.1】終わったイベントも（グレー・タップできない）
    if(COURSE || CUR_MODE !== ev) return;
    const head = '<div class="sp-lh sp-lh-ev"><button type="button" class="sp-back">‹ もどる</button><b>今日のイベント</b><span class="sp-dh"></span></div>';   // 【v1.8.1】見出しは「今日のイベント」、右に日付・天気
    const near = (list || []).map(e => Object.assign({ d:dist(POS, e) }, e)).filter(e => inWard(e)).sort((a, b) => (a.ended - b.ended) || (a.d - b.d));   // 終わったイベントは下に
    if(!near.length){
      el.className = 'sp-panel mid';
      el.innerHTML = head + '<div class="sp-wait">' + (list == null ? '今日のイベントを読み込めませんでした。時間をおいてお試しください' : '今日は、地図にのせられるイベントがありません') + '</div>';
      el.querySelector('.sp-back').onclick = () => paintPanel(); paintDayHead(el.querySelector('.sp-dh')); return;
    }
    el.className = 'sp-panel list';
    el.innerHTML = head + '<div class="sp-sub">現在地から近い順（開催中・これから開催）</div><div class="sp-list">' + near.map((e, i) =>
      '<button type="button" class="sp-fac sp-evrow' + (e.ended ? ' edo-ev-ended' : '') + '" data-i="' + i + '"' + (e.ended ? ' disabled aria-disabled="true"' : '') + '><span class="ic">🎪</span><span class="nm"><b>' + esc(e.title) + '</b><small>' +
      (e.now && !e.ended ? '<i class="on">開催中</i>' : '<i>' + esc(e.time) + '〜</i>') + esc(e.venue || '') + '</small></span><span class="d">' + (luckyDirTo(e) ? '<i class="sp-lucky" title="ラッキー方角">⭐️</i>' : '') + fmtM(e.d) + '</span></button>').join('') + '</div>';
    el.querySelector('.sp-back').onclick = () => paintPanel(); paintDayHead(el.querySelector('.sp-dh'));
    el.querySelectorAll('.sp-evrow').forEach(b => b.onclick = () => { const e = near[+b.dataset.i]; if(e && !e.ended) goEvent(e); });
  }
  function goEvent(pick){
    const ev = MODES.find(m => m.ev);
    const km = Math.max(0.1, pick.d / STRAIGHT / 1000);
    const mode = Object.assign({}, ev, { km:Math.round(km * 10) / 10, cps:Math.max(1, Math.round(km * EV_CP_PER_KM)) });
    EV_SEL = pick;
    makeCourse(mode, { name:pick.venue || pick.title, lat:pick.lat, lng:pick.lng, emoji:'🎪', event:{ uid:pick.uid, title:pick.title, time:pick.time } });
  }
  // コースの確認と同時に、イベントの詳細（下に「閉じる」）。詳細のあいだは、ルートを画面の上半分に見せます
  function showEventDetail(){
    const pick = EV_SEL; if(!pick || !pick.ev || typeof app.__edoShowEventDetail !== 'function') return;
    app.__edoShowEventDetail(pick.ev);
    const m = g('edo-ev-modal'); if(!m) return;
    m.classList.add('jump', 'sp-from');
    const ft = m.querySelector('.ft');
    if(ft && !ft.querySelector('.sp-evclose')){ const b = document.createElement('button'); b.type = 'button'; b.className = 'sp-evclose'; b.textContent = '閉じる'; ft.appendChild(b); }
    const done = () => { m.classList.remove('show'); setTimeout(() => { if(PREVIEW()) drawCourse(true); }, 50); };
    const ec = m.querySelector('.sp-evclose'); if(ec) ec.onclick = done;
    const cl = m.querySelector('.cl'); if(cl) cl.onclick = done;
    setTimeout(() => { try{ const h = m.querySelector('.bx').getBoundingClientRect().height; if(PREVIEW()) drawCourse(true, h + 30); }catch(e){} }, 120);
  }
  function hideEventDetail(){ const m = g('edo-ev-modal'); if(m && m.classList.contains('sp-from')){ m.classList.remove('show', 'sp-from'); } }
  // 【v1.8.1】1・3・5・10km・施設へGo！：コースの確認と同時に、選んだ施設（目的地）の詳細を下に（イベントへGo！と同じ形）。ルートは画面の上に
  let FAC_OBS = null;
  function showFacDetail(){
    if(!PREVIEW() || COURSE.event || isFree() || typeof app.showFacilityDetail !== 'function') return;
    const goal = COURSE.cps[COURSE.cps.length - 1]; if(!goal) return;
    const m = g('facility-modal'), em = g('edo-ev-modal');
    try{ app.showFacilityDetail({ name:goal.name, lat:goal.lat, lng:goal.lng, emoji:goal.emoji }, { heading:'🎯 目的地' }); }catch(e){ return; }
    // その施設でイベントがあるとき（1件）は、イベントの詳細が出ます
    if(em && em.classList.contains('show') && (!m || m.classList.contains('hidden'))){
      em.classList.add('jump', 'sp-from');
      const ft = em.querySelector('.ft');
      if(ft && !ft.querySelector('.sp-evclose')){ const b = document.createElement('button'); b.type = 'button'; b.className = 'sp-evclose'; b.textContent = '閉じる'; ft.appendChild(b); }
      const done = () => { em.classList.remove('show'); setTimeout(() => { if(PREVIEW()) drawCourse(true); }, 50); };
      const ec = em.querySelector('.sp-evclose'); if(ec) ec.onclick = done;
      const cl = em.querySelector('.cl'); if(cl) cl.onclick = done;
      setTimeout(() => { try{ const h = em.querySelector('.bx').getBoundingClientRect().height; if(PREVIEW()) drawCourse(true, h + 30); }catch(e){} }, 120);
      return;
    }
    if(!m || m.classList.contains('hidden')) return;
    m.classList.add('sp-from');
    if(!FAC_OBS && window.MutationObserver){
      FAC_OBS = new MutationObserver(() => { if(m.classList.contains('hidden') && m.classList.contains('sp-from')){ m.classList.remove('sp-from'); setTimeout(() => { if(PREVIEW()) drawCourse(true); }, 50); } });
      FAC_OBS.observe(m, { attributes:true, attributeFilter:['class'] });
    }
    setTimeout(() => { try{ const h = m.firstElementChild.getBoundingClientRect().height; if(PREVIEW()) drawCourse(true, h + 30); }catch(e){} }, 160);
  }
  function hideFacDetail(){
    const m = g('facility-modal');
    if(m && m.classList.contains('sp-from')){ try{ app.closeFacilityModal ? app.closeFacilityModal() : m.classList.add('hidden'); }catch(e){ m.classList.add('hidden'); } m.classList.remove('sp-from'); }
    hideEventDetail();
  }

  // ---------- 【ver1.7.0】おでかけフリー探索：まわり約1km（700m〜1.3km）の施設を、方角を分けて6か所。スタンプをもらうと、その先約1kmにまた1か所 ----------
  function freePick(from, n, avoid){
    const list = facilities().map(f => Object.assign({ d:dist(from, f), br:bearing(from, f) }, f)).filter(f => f.d >= FREE_MIN && f.d <= FREE_MAX && !avoid.some(a => dist(a, f) < 400));
    const out = [];
    for(let i = 0; i < n; i++){
      const lo = i * 360 / n, hi = (i + 1) * 360 / n;
      let c = list.filter(f => f.br >= lo && f.br < hi && !out.includes(f));
      if(!c.length) c = list.filter(f => !out.includes(f) && out.every(o => dist(o, f) >= 400));
      if(!c.length) break;
      const top = Math.min(...c.map(f => f.tier)); c = c.filter(f => f.tier === top);
      out.push(c[Math.floor(Math.random() * c.length)]);
    }
    return out;
  }
  const angle0 = () => { let a = 0; while(a === 0) a = Math.floor(Math.random() * 25) - 12; return a; };
  function pickFree(){
    if(!POS) return;
    if(wardNG()){ outWard(); return; }
    const mode = MODES.find(m => m.free), start = { lat:POS.lat, lng:POS.lng };
    const picked = freePick(start, FREE_N, []);
    if(!picked.length){ toast('まわり約1kmに施設が見つかりませんでした（施設のデータを読み込み中かもしれません）', 3600); return; }
    CUR_MODE = mode;
    COURSE = { id:'c' + Date.now(), preview:true, order:false, free:true, pet:!!PET.has, picks:0, pickN:10, dest:'フリー探索', mode:'free', at:Date.now(), start, km:10, len:FREE_LEN, road:false, walked:0, line:null,
               cps:picked.map(f => ({ name:f.name, lat:f.lat, lng:f.lng, emoji:f.emoji, got:0, angle:angle0() })) };
    showPreview();
  }
  // スタンプをもらったら：ゲージの位置（歩いた距離）と番号を付けて、その先約1kmに新しいチェックポイント
  function freeAfterStamp(c){
    const got = COURSE.cps.filter(x => x.got).length;
    c.no = got; c.walkedAt = Math.min(FREE_LEN, COURSE.walked || 0);
    const open = COURSE.cps.filter(x => !x.got);
    const add = freePick(c, 1, COURSE.cps.concat(open));
    add.forEach(f => COURSE.cps.push({ name:f.name, lat:f.lat, lng:f.lng, emoji:f.emoji, got:0, angle:angle0() }));
  }

  // ---------- ルート ----------
  async function routeFoot(points){
    const coords = points.map(p => p.lng + ',' + p.lat).join(';');
    const urls = ['https://routing.openstreetmap.de/routed-foot/route/v1/foot/' + coords + '?overview=full&geometries=geojson',
                  'https://router.project-osrm.org/route/v1/foot/' + coords + '?overview=full&geometries=geojson'];
    for(const u of urls){
      try{
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(u, { signal:ctl.signal }); clearTimeout(t);
        if(!r.ok) continue;
        const j = await r.json(); const rt = j && j.routes && j.routes[0];
        if(rt && rt.geometry && Array.isArray(rt.geometry.coordinates) && rt.geometry.coordinates.length > 1) return { line:rt.geometry.coordinates, m:rt.distance, road:true };
      }catch(e){}
    }
    // 道路のルートが取れないときは、施設を順に結んだ線にします
    let m = 0; for(let i = 1; i < points.length; i++) m += dist(points[i - 1], points[i]);
    return { line:points.map(p => [p.lng, p.lat]), m:m * 1.25, road:false };
  }
  // 線上の位置（始点からの距離）と、線からの離れ具合
  function project(line, p){
    let best = { off:Infinity, at:0 }, acc = 0;
    for(let i = 1; i < line.length; i++){
      const a = { lng:line[i - 1][0], lat:line[i - 1][1] }, b = { lng:line[i][0], lat:line[i][1] };
      const seg = dist(a, b); if(!seg){ continue; }
      const kx = Math.cos(a.lat * rad);
      const ax = 0, ay = 0, bx = (b.lng - a.lng) * kx, by = b.lat - a.lat, px = (p.lng - a.lng) * kx, py = p.lat - a.lat;
      const t = Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1)));
      const q = { lng:a.lng + (b.lng - a.lng) * t, lat:a.lat + (b.lat - a.lat) * t };
      const off = dist(q, p);
      if(off < best.off) best = { off, at:acc + seg * t, q };
      acc += seg;
    }
    best.len = acc; return best;
  }
  async function makeCourse(mode, dest){
    const el = g('edo-sampo-panel'); if(!el || !POS || !dest) return;
    el.className = 'sp-panel mid'; el.innerHTML = '<div class="sp-wait">🗺️ ' + esc(dest.name) + ' までのコースを作っています…</div>';
    const start = { lat:POS.lat, lng:POS.lng };
    const first = await routeFoot([start, dest]);
    const N = mode.cps;
    const pool = facilities().filter(f => !(f.name === dest.name && dist(f, dest) < 30) && dist(f, start) > 40 && dist(f, dest) > 40);
    let buf = mode.ev || mode.q ? Math.min(260, 110 + mode.km * 15) : ({ 1:110, 3:160, 5:200, 10:260 }[mode.k] || 160), cand = [];
    for(let tries = 0; tries < 3; tries++){
      cand = pool.map(f => Object.assign({ pr:project(first.line, f) }, f)).filter(f => f.pr.off <= buf);
      if(cand.length >= N * 1.5) break;
      buf *= 1.8;
    }
    const len = Math.max(1, (cand[0] && cand[0].pr.len) || project(first.line, dest).len);
    const picked = [];
    const okGap = f => picked.every(p => dist(p, f) >= 60);
    for(let i = 1; i <= N; i++){
      const lo = len * (i - 0.5) / (N + 1), hi = len * (i + 0.5) / (N + 1);
      let inB = cand.filter(f => f.pr.at >= lo && f.pr.at < hi && okGap(f) && !picked.includes(f));
      if(!inB.length){ const mid = (lo + hi) / 2; inB = cand.filter(f => okGap(f) && !picked.includes(f) && Math.abs(f.pr.at - mid) <= len / (N + 1) * 1.5); }
      if(!inB.length) continue;
      const top = Math.min(...inB.map(f => f.tier)); const best = inB.filter(f => f.tier === top);
      picked.push(best[Math.floor(Math.random() * best.length)]);
    }
    picked.sort((a, b) => a.pr.at - b.pr.at);
    const pts = [start].concat(picked, [dest]);
    const full = pts.length > 2 ? await routeFoot(pts) : first;
    const angle = () => { let a = 0; while(a === 0) a = Math.floor(Math.random() * 25) - 12; return a; };
    COURSE = { id:'c' + Date.now(), preview:true, order:true, pet:!!PET.has, picks:0, pickN:mode.ev || mode.q ? Math.max(1, Math.round(mode.km)) : mode.k, dest:dest.name, event:dest.event || null, mode:mode.k, at:Date.now(), start, km:Math.round(full.m / 100) / 10, road:full.road, walked:0, line:full.line,
               cps:picked.map(f => ({ name:f.name, lat:f.lat, lng:f.lng, emoji:f.emoji, got:0, angle:angle() }))
                 .concat([{ name:dest.name, lat:dest.lat, lng:dest.lng, emoji:dest.emoji, got:0, angle:angle(), goal:true }]) };
    addSnaps(); addAt();
    COURSE.__fewer = picked.length < N ? picked.length : 0;
    showPreview();
  }
  // チェックポイントがルート（赤線）のどこにあるか（始点からの距離）
  function addAt(){
    if(!COURSE || !COURSE.line) return;
    COURSE.len = project(COURSE.line, COURSE.cps[COURSE.cps.length - 1]).len || COURSE.km * 1000;
    COURSE.cps.forEach(c => { if(c.at == null) c.at = project(COURSE.line, c.snap || c).at; });
  }

  // ---------- 【ver1.7.0】コースの確認：スタートからゴールまでを真上から → ◯戻る（目的地の一覧へ）／◯決定（スタート） ----------
  const PREVIEW = () => !!(COURSE && COURSE.preview);
  function showPreview(){
    const root = g('edo-sampo'); if(!root || !COURSE) return;
    const pn = g('edo-sampo-panel'); if(pn){ pn.className = 'sp-panel off'; pn.innerHTML = ''; }
    hideInfo(); paintFoot(); paintTitle();
    setFollow(false);
    drawCourse(true);
    g('edo-sampo-pv')?.classList.add('show');
    if(COURSE.event) setTimeout(showEventDetail, 300);   // イベントへGo！：お知らせのかわりにイベントの詳細
    else if(!isFree()) setTimeout(showFacDetail, 300);   // 【v1.8.1】1・3・5・10km・施設へGo！：選んだ施設（目的地）の詳細を下に
    if(isFree()) toast('🧭 まわりのチェックポイント' + COURSE.cps.length + 'か所。どこからでもスタンプがもらえます（ゴールはありません）', 4200);
    else if(COURSE.__fewer) toast('ℹ️ ルートの近くに施設が少ないため、チェックポイントは' + COURSE.__fewer + 'か所です', 4000);
    else if(!isFree() && COURSE.event) toast('🎪 約' + COURSE.km + 'km・スタンプ' + COURSE.cps.length + '個のコースです', 3200);
    paintDock();
  }
  function previewBack(){
    if(MY_EV){ myEvBack(); return; }   // マイページの「今日のイベント」から来たときは、マイページへ
    g('edo-sampo-pv')?.classList.remove('show');
    const mode = MODES.find(m => m.k === (COURSE && COURSE.mode)) || CUR_MODE;
    COURSE = null; drawCourse(); paintFoot(); paintDock();
    setFollow(true); center(true);
    hideEventDetail(); hideFacDetail();
    if(mode && mode.q){ CUR_MODE = null; close(); return; }   // 【v1.8.1】施設へGo！：トップページ（さがした結果の一覧）へ
    if(mode && mode.ev) pickEvent(); else if(mode && !mode.free) pickMode(mode); else paintPanel();
  }
  async function previewGo(){
    if(!COURSE) return;
    if(MY_EV){
      const old = MY_EV.old;
      if(old && old.cps && old.cps.some(c => !c.got) && !(await ask('コースを変更しますか？', 'いま歩いているコースを中止して、「イベントへGo！」のコースにします（もらったスタンプと宝くじは、そのまま残ります）。', '変更する', 'もどる'))) return;
      MY_EV = null;
      if(old){ try{ mgClearAll(); }catch(e){} }
    }
    g('edo-sampo-pv')?.classList.remove('show'); g('edo-sampo-toast')?.classList.remove('show'); hideEventDetail(); hideFacDetail();
    if(COURSE.mode === 'q'){ try{ qToggle(false); }catch(e){} }   // 【v1.8.1】施設へGo！で歩きはじめたら、さがす画面は閉じます
    delete COURSE.preview; delete COURSE.__fewer; COURSE.at = Date.now(); COURSE.walked = 0; COURSE.mgN = 0; MG_WALK = 0;
    saveCourse(); saveBook();
    paintCourse(); paintTitle();
    // 自分のアイコンへ、傾きのある近い地図でズームして「スタート」
    try{ const p = POS || COURSE.start; MAP && MAP.easeTo({ center:[p.lng, p.lat], zoom:ZOOM, pitch:pitchNow(), bearing:0, duration:1400 }); }catch(e){}
    setTimeout(() => { setFollow(true); syncPet(); }, 1400);
    setTimeout(showStart, 1300);
    LAST_MOVE = Date.now();
    setTimeout(() => { if(COURSE && !PREVIEW()) showInfo(); }, 1600);   // スタートのあと5秒、チェックポイントの枠
    keepAwake(true);
    checkStamp();
    if(!MP.role && (MP.want === 'host' || spRelease())) mpHost(MP.want !== 'host');   // コースを決めたら（ひとりのときは自動で）ホスト＝参加の受付に
    else if(MP.role === 'guest') mpSendSt(true);
  }

  // ---------- 地図にコースを描く ----------
  function drawCourse(fit, padBottom){
    if(!MAP) return;
    try{
      const src = MAP.getSource('route'); if(!src) return;
      src.setData(COURSE && COURSE.line && COURSE.line.length > 1 ? { type:'Feature', geometry:{ type:'LineString', coordinates:COURSE.line } } : { type:'FeatureCollection', features:[] });
    }catch(e){}
    MARKS.forEach(m => { try{ m.remove(); }catch(e){} }); MARKS = [];
    if(!COURSE || !window.maplibregl) return;
    COURSE.cps.forEach((c, i) => {
      const d = document.createElement('div');
      d.className = 'sp-cp' + (c.got ? ' got' : '') + (c.goal ? ' goal' : '');
      d.innerHTML = '<div class="sp-cp-b">' + (c.got ? '㊞' : c.goal ? '🎯' : isFree() ? '🧭' : (i + 1)) + '</div><div class="sp-cp-n">' + esc(c.name) + '</div>';
      d.onclick = ev => { ev.stopPropagation(); toast((c.goal ? '🎯 目的地：' : '📍 ' + (i + 1) + '：') + c.name + (POS ? '（ここから' + fmtM(dist(POS, c)) + '）' : '') + (c.got ? '　スタンプ済み' : '')); };
      MARKS.push(new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([c.lng, c.lat]).addTo(MAP));
    });
    if(fit){
      try{
        const ln = (COURSE.line || []).concat(COURSE.start ? [[COURSE.start.lng, COURSE.start.lat]] : []);
        const xs = ln.map(p => p[0]).concat(COURSE.cps.map(c => c.lng)), ys = ln.map(p => p[1]).concat(COURSE.cps.map(c => c.lat));
        const top = 110, bottom = padBottom || 130;   // ヘッダーと ◯戻る・◯決定（イベントの詳細）にかからないように
        MAP.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding:{ top, bottom, left:36, right:36 }, pitch:0, bearing:0, duration:900, maxZoom:17 });
      }catch(e){}
    }
  }
  function showStart(){
    const el = g('edo-sampo-start'); if(!el || !COURSE) return;
    const nx = nextCp();
    el.querySelector('small').textContent = nx ? (nx.goal ? '🎯 目的地 ' : '📍 まずは ') + nx.name + (POS ? '（' + fmtM(dist(POS, nx)) + '）' : '') : '';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(el.__t); el.__t = setTimeout(() => el.classList.remove('show'), 2600);
    el.onclick = () => el.classList.remove('show');
  }
  // 【ver1.7.0】施設の中に入れなくてもスタンプがもらえるよう、ルート（赤線）が施設にいちばん近づく所（赤線の端）でも判定します
  function addSnaps(){
    if(!COURSE || !COURSE.line) return;
    COURSE.cps.forEach(c => { if(!c.snap){ const pr = project(COURSE.line, c); if(pr.q && pr.off > 5) c.snap = { lat:pr.q.lat, lng:pr.q.lng }; } });
  }
  function cpDist(c){ if(!POS) return Infinity; const a = dist(POS, c); return c.snap ? Math.min(a, dist(POS, c.snap)) : a; }
  // 【ver1.7.0】確認はブラウザ標準の枠ではなく、この画面のデザインで出します
  function ask(title, sub, okLabel, ngLabel){
    return new Promise(res => {
      let m = g('edo-sampo-ask');
      if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-ask'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); }
      m.innerHTML = '<div class="sa-box"><div class="sa-t">' + esc(title) + '</div><div class="sa-s">' + esc(sub) + '</div>' +
        '<div class="sa-btns"><button type="button" class="sa-ng">' + esc(ngLabel || 'キャンセル') + '</button><button type="button" class="sa-ok">' + esc(okLabel || 'OK') + '</button></div></div>';
      m.classList.add('show');
      const done = v => { m.classList.remove('show'); res(v); };
      m.querySelector('.sa-ok').onclick = () => done(true);
      m.querySelector('.sa-ng').onclick = () => done(false);
      m.onclick = ev => { if(ev.target === m) done(false); };
    });
  }
  function nextCp(){
    if(!COURSE) return null;
    if(isFree()){ let b = null, bd = Infinity; COURSE.cps.forEach(c => { if(!c.got){ const d = cpDist(c); if(d < bd){ bd = d; b = c; } } }); return b; }   // フリー探索：いちばん近いチェックポイント
    return COURSE.cps.find(c => !c.got);
  }
  // 【ver1.7.0】歩いているあいだは、パネルは出さず、フッターのゲージと（止まったとき・タップしたとき）右上の枠で案内します
  function paintCourse(){
    const el = g('edo-sampo-panel'); if(!el || !COURSE) return;
    if(PREVIEW()) return;
    el.className = 'sp-panel off'; el.innerHTML = '';
    paintFoot(); paintTitle();
    const inf = g('edo-sampo-info'); if(inf && inf.classList.contains('show')) paintInfo();
    paintHead();
  }
  async function stopCourse(){
    g('edo-sampo-menu')?.classList.remove('show');
    const nx = nextCp();
    if(nx && !(await ask('このコースを中止しますか？', 'もらったスタンプと宝くじは、そのまま残ります。', '中止する', 'つづける'))) return;
    COURSE = null; saveCourse(); drawCourse(); hideInfo(); mgClearAll(); paintFoot(); paintPanel(); paintStat(); paintHead(); setFollow(true); center(true); keepAwake(false);
    mpLeave();
  }
  // 自分の位置がルートのどこまで進んだか（始点からの距離）。ルートから大きく離れているときは、前の値のまま
  function posAt(){
    if(!COURSE || !POS || !COURSE.line) return 0;
    const pr = project(COURSE.line, POS);
    if(pr.off <= 80) COURSE.prog = Math.max(COURSE.prog || 0, pr.at);
    return COURSE.prog || 0;
  }
  let MY_PC = 0;
  function paintFoot(){
    const el = g('edo-sampo-foot'); if(!el) return;
    if(PREVIEW()){ el.classList.remove('show'); return; }
    // コースが無いときも、歩きゲージの枠を出します（「終了」→ 散歩を終わる）
    if(!COURSE){
      if(el.__cid !== 'none'){ el.__cid = 'none'; el.innerHTML = '<div class="sf-main"><div class="sf-bar"><div class="sf-cps"></div><i style="width:0"></i><span class="sf-me" style="left:0">' + avatarHtml() + '</span></div><button type="button" class="sp-stop" aria-label="散歩を終わる">終了</button></div><div class="sf-stat"></div>'; el.querySelector('.sp-stop').onclick = openModeMenu; }
      const h0 = '今日 <b>' + fmtM(todayM()) + '</b>（約' + Math.round(todayM() / STEP_M).toLocaleString('ja-JP') + '歩）<span>このコース <b>0m</b></span>';
      const s0 = el.querySelector('.sf-stat'); if(s0.innerHTML !== h0) s0.innerHTML = h0;
      el.classList.add('show'); return;
    }
    const len = Math.max(1, COURSE.len || COURSE.km * 1000), done = !isFree() && !nextCp();
    const pc = done ? 100 : Math.max(0, Math.min(100, Math.max(posAt(), COURSE.walked || 0) / len * 100));
    if(!el.querySelector('.sf-bar') || el.__cid !== COURSE.id){
      el.__cid = COURSE.id;
      // ゲージの上にチェックポイントの番号（①②③…・最後が目的地）
      const nums = isFree() ? '' : COURSE.cps.map((c, i) => '<b class="sf-cp' + (c.goal ? ' goal' : '') + '" data-i="' + i + '" style="left:' + Math.max(0, Math.min(100, (c.at != null ? c.at : (i + 1) / COURSE.cps.length * len) / len * 100)) + '%">' + CIRC(i + 1) + '</b>').join('');
      el.innerHTML = '<div class="sf-main"><div class="sf-bar"><div class="sf-cps">' + nums + '</div><i></i><span class="sf-me">' + avatarHtml() + '</span></div><button type="button" class="sp-stop">中止</button></div><div class="sf-stat"></div>';
      el.querySelector('.sp-stop').onclick = openModeMenu;   // 中止・終了：コースの中止／散歩を終わる／とじる を選ぶ
    }
    if(isFree()){
      // フリー探索：ゲージは最大10km。スタンプをもらったときの位置に、もらった順の番号
      const cps = el.querySelector('.sf-cps'), got = COURSE.cps.filter(c => c.got).sort((a, b) => a.got - b.got);
      const sig = got.map(c => c.no + ':' + Math.round(c.walkedAt || 0)).join(',');
      if(cps && cps.__sig !== sig){ cps.__sig = sig; cps.innerHTML = got.map((c, i) => '<b class="sf-cp got" style="left:' + Math.max(0, Math.min(100, (c.walkedAt || 0) / FREE_LEN * 100)) + '%">' + CIRC(c.no || i + 1) + '</b>').join(''); }
    }else el.querySelectorAll('.sf-cp').forEach(b => { const c = COURSE.cps[+b.dataset.i]; b.classList.toggle('got', !!(c && c.got)); });
    el.querySelector('.sf-bar i').style.width = pc + '%';
    el.querySelector('.sf-me').style.left = pc + '%';
    MY_PC = pc; try{ mpGauge(el); }catch(e){}
    // ゲージの下：今日・このコースの距離（右上のチェックポイントの枠からはなくしました）
    const stH = '今日 <b>' + fmtM(todayM()) + '</b>（約' + Math.round(todayM() / STEP_M).toLocaleString('ja-JP') + '歩）<span>このコース <b>' + fmtM(COURSE.walked || 0) + '</b></span>';
    const stE = el.querySelector('.sf-stat'); if(stE.innerHTML !== stH) stE.innerHTML = stH;
    const st = el.querySelector('.sp-stop'); st.textContent = done ? '終了' : '中止'; st.setAttribute('aria-label', done ? 'コースを終える' : 'コースを中止する');
    el.classList.add('show');
  }

  // ---------- 【ver1.7.0】右上の枠：今日・このコースの距離と、チェックポイント（止まったとき・タップしたときに5秒） ----------
  let LAST_MOVE = Date.now(), STOP_SHOWN = false, INFO_T = 0;
  const STOP_MS = 6000, INFO_MS = 5000;
  function remainTo(c, at){
    if(c.at != null && COURSE.line){ const r = c.at - at; if(r > 0) return r; }
    return cpDist(c);
  }
  function paintInfo(){
    const el = g('edo-sampo-info'); if(!el || !COURSE) return;
    const at = posAt(), nx = nextCp();
    let h = '<div class="si-list">';
    // 楕円の間の行に「🔽 あと◯m」（その下のチェックポイントまでの残り）。いちばん上の行は「あと◯m」だけ（下詰め）
    const dist2 = c => c.got ? '' : (() => { const t = fmtM(remainTo(c, at)); const m = t.match(/^([\d.,]+)(\D+)$/); return '<small>あと</small>' + (m ? m[1] + '<u>' + m[2] + '</u>' : t); })();
    // フリー探索：もらったスタンプ（順番）→ まだのチェックポイント（近い順）
    const cl = isFree() ? COURSE.cps.filter(c => c.got).sort((a, b) => a.got - b.got).concat(COURSE.cps.filter(c => !c.got).sort((a, b) => cpDist(a) - cpDist(b))) : COURSE.cps;
    cl.forEach((c, i) => {
      h += '<div class="si-gap' + (i ? '' : ' first') + '"><span class="si-arw">' + (i ? '🔽' : '') + '</span><span class="si-d">' + dist2(c) + '</span></div>';
      h += '<div class="si-row' + (c.got ? ' got' : '') + (c === nx ? ' next' : '') + (c.goal ? ' goal' : '') + '"><span class="si-ov">' + (c.got ? '<i class="si-zumi" style="transform:rotate(' + (c.angle || -12) + 'deg)">済</i>' : '') +
        '<span class="si-nm">' + (c.goal ? '🎯' : '') + esc(c.name) + '</span></span></div>';
    });
    el.innerHTML = h + '</div>';
  }
  function showInfo(again){
    const el = g('edo-sampo-info'); if(!el || !COURSE || PREVIEW()) return;
    const first = !el.classList.contains('show') || again === true;   // ☑️ を押したときは、いまの状態で描きなおします
    if(first){ paintInfo(); el.classList.add('show'); }
    if(first){
      // 次のチェックポイントが、枠の上下のまん中にくるように
      const list = el.querySelector('.si-list'), nx = el.querySelector('.si-row.next');
      if(list && nx) list.scrollTop = Math.max(0, nx.offsetTop - list.offsetTop - (list.clientHeight - nx.offsetHeight) / 2);
    }
    clearTimeout(INFO_T); INFO_T = setTimeout(hideInfo, INFO_MS);
  }
  function hideInfo(){ clearTimeout(INFO_T); g('edo-sampo-info')?.classList.remove('show'); }
  // 【ver1.7.0】枠は、スタート後の5秒と、☑️ を押したときの5秒だけ表示します（歩く・止まるでは出したり消したりしません）

  // ---------- 【ver1.7.0】画面を消さない・戻ったら続きから ----------
  //   ブラウザは、画面が消えたり別のアプリに切りかえたりすると位置情報を止めてしまうので、
  //   コースを歩いているあいだは画面が自動で消えないようにします（Wake Lock）。戻ってきたら位置の取得とペットを立て直します。
  let WAKE = null;
  async function keepAwake(on){
    try{
      if(on && COURSE && !PREVIEW() && document.visibilityState === 'visible' && navigator.wakeLock){ if(!WAKE){ WAKE = await navigator.wakeLock.request('screen'); WAKE.addEventListener('release', () => { WAKE = null; }); } }
      else if(!on && WAKE){ const w = WAKE; WAKE = null; await w.release(); }
    }catch(e){ WAKE = null; }
  }
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState !== 'visible' || !g('edo-sampo')?.classList.contains('show')) return;
    keepAwake(true);
    stopWatch(); startWatch();
    try{ navigator.geolocation && navigator.geolocation.getCurrentPosition(pos => { if(!TEST_TAP) onPos({ lat:pos.coords.latitude, lng:pos.coords.longitude, acc:pos.coords.accuracy }); }, () => {}, { enableHighAccuracy:true, maximumAge:3000, timeout:15000 }); }catch(e){}
    resetPet();
    if(!PREVIEW()){ setFollow(true); center(false); }
  });
  function buzz(){ try{ navigator.vibrate && navigator.vibrate([250, 120, 250, 120, 500]); }catch(e){} }
  // 【ver1.7.0】プログレスバー＋✕：5秒で自動で閉じます（✕・枠の外のタップでもすぐ閉じる）
  const AUTO_MS = 5000;
  const autoBar = () => '<div class="ss-bar"><i style="animation-duration:' + AUTO_MS + 'ms"></i></div><div class="ss-hint">5秒後に自動で閉じます</div>';
  function autoClose(m, fn, onBox){
    const t = setTimeout(() => fn(false), AUTO_MS);
    m.onclick = ev => {
      if(ev.target.closest('.ss-x') || ev.target === m){ clearTimeout(t); fn(false); return; }
      if(onBox && ev.target.closest('.ss-box')){ clearTimeout(t); fn(true); }
    };
    return t;
  }
  function paintHead(){ const b = g('edo-sampo')?.querySelector('.sp-bk'); if(b) b.style.display = ''; }   // 📒・📍・✕ はいつも並べます（スタンプが無いときは「まだありません」）

  // ---------- スタンプ ----------
  function stampLabel(name){
    const base = String(name || '').replace(/\s*[（(][^）)]*[）)]\s*/g, '').replace(/\s+/g, '').trim();
    if(base.length <= 6) return base;
    for(const suf of ['駅', '公園', '小学校', '中学校', '図書館', '寺', '神社']){ if(base.endsWith(suf)){ const c = base.slice(0, -suf.length); if(c.length <= 6) return c + (suf.length <= 1 ? suf : ''); } }
    return base.slice(0, 6);
  }
  function stampHtml(c){
    const a = Array.from(stampLabel(c.name)); const lines = a.length <= 3 ? [a.join('')] : [a.slice(0, Math.ceil(a.length / 2)).join(''), a.slice(Math.ceil(a.length / 2)).join('')];
    const w = Math.max(...lines.map(l => Array.from(l).length)); const rot = 'rotate(' + (c.angle || 0) + 'deg)';
    return '<div class="edo-shuin n' + lines.length + ' w' + w + '" style="--rot:' + rot + ';transform:' + rot + '">' + lines.map(l => '<span>' + esc(l) + '</span>').join('') + '</div>';
  }
  function checkStamp(){
    if(!COURSE || !POS || PREVIEW()) return;
    const near = NEAR_M + Math.min(30, POS.acc || 0);
    const hit = COURSE.cps.find(c => !c.got && cpDist(c) <= near);
    if(!hit) { paintCourse(); return; }
    const inOrder = hit === nextCp();
    if(!inOrder) COURSE.order = false;
    hit.got = Date.now();
    if(isFree()) freeAfterStamp(hit);
    saveCourse(); saveBook();
    STATS.stamps = (STATS.stamps || 0) + 1;
    const all = !isFree() && COURSE.cps.every(c => c.got); if(all) STATS.courses = (STATS.courses || 0) + 1;
    saveStats(); drawCourse(); paintCourse();
    let later = true;
    try{ const r = app.__edoGiftLottery && app.__edoGiftLottery(GIFT, GIFT, (hit.goal ? '目的地' : 'チェックポイント') + 'のスタンプ！', 'さんぽスタンプ'); later = !r || r.later; }catch(e){}
    // 【ver1.7.0】順番どおりにスタンプを押して、最後に目的地をクリアしたら 連番・バラ各50枚
    const bonus = all && hit.goal && COURSE.order !== false;
    if(bonus){ COURSE.bonus = Date.now(); saveCourse(); saveBook(); try{ app.__edoGiftLottery && app.__edoGiftLottery(BONUS, BONUS, '順番どおりにクリア！', 'さんぽスタンプラリー完走'); }catch(e){} }
    // 【ver1.7.0】スタンプを押したとき、20%で アイテム（仕掛け系・自分移動系・他移動系・防御系のどれか）
    let item = null;
    if(Math.random() < ITEM_RATE){ const grp = ITEM_GROUPS[Math.floor(Math.random() * ITEM_GROUPS.length)]; const id = grp[1][Math.floor(Math.random() * grp[1].length)]; item = { id, grp:grp[0] }; addItem(id, 1); }
    // 【ver1.7.0】はじめて目的地までクリアしたら、アイテム「ペット」（次のコースから散歩についてきます）
    let pet = false;
    if(all && hit.goal && !PET.has){ PET.has = Date.now(); savePet(); addItem('pet', 1); pet = true; }
    // 宝くじのお知らせはスタンプの画面の中に出すので、別のお知らせは閉じます（スタンプが隠れないように）
    const luck = luckCheck(hit, all);
    hideGiftPop();
    showStamp(hit, all, later, bonus, item, pet, luck);
  }
  function hideGiftPop(){ try{ const pg = g('edo-post-gift'); if(pg){ clearTimeout(pg.__t); pg.classList.remove('show'); } }catch(e){} }
  function showStamp(c, all, later, bonus, item, pet, luck){
    let m = g('edo-sampo-stamp');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-stamp'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); }
    m.innerHTML = '<div class="ss-box"><button type="button" class="ss-x edo-x" aria-label="閉じる">✕</button><div class="ss-k">' + (c.goal ? '🎯 目的地に到着！' : '📍 チェックポイント') + '</div><div class="ss-paper">' + stampHtml(c) + '</div>' +
      '<div class="ss-n">' + esc(c.name) + '</div>' +
      '<div class="ss-gift">🎁 宝くじ 連番・バラ各' + GIFT + '枚プレゼント<small>' + (later ? '次に双六を遊ぶときに、次の購入・抽選の分に入ります' : '次の購入・抽選の分に入ります') + '</small></div>' + (all ? '<div class="ss-all">🎉 スタンプをすべて集めました！</div>' : '') +
      (bonus ? '<div class="ss-bonus"><span class="sb-tag">🏆 順番どおりにクリア！</span><b>宝くじ 連番・バラ各' + BONUS + '枚 プレゼント</b><small>' + (later ? '次に双六を遊ぶとき、自動で入ります' : '次の購入・抽選の分に、自動で入ります') + '</small></div>' : '') +
      (item ? '<div class="ss-item">✨ アイテムもゲット！<b>' + esc(itemLabel(item.id)) + '</b><small>' + esc(item.grp) + '・双六で使えます</small></div>' : '') +
      (pet ? '<div class="ss-item pet">🐶 はじめてのクリア記念に<b>ペット</b>をプレゼント！<small>次のコースから、散歩についてきて いろいろ拾ってきます</small></div>' : '') +
      (luck || []).map(x => '<div class="ss-item luck">' + x.ic + ' ' + esc(x.t) + '<b>＋' + yen(x.amount) + '</b><small>双六の所持金に入ります</small></div>').join('') +
      autoBar() + '</div>';
    m.classList.add('show');
    buzz();   // ポケットに入れていても気づくように
    let closed = false;
    const fin = () => { if(closed) return; closed = true; m.classList.remove('show'); m.onclick = null; setTimeout(tryPick, 500); };
    autoClose(m, fin);
  }
  // 【ver1.7.0】スタンプ帳：コースごとに「目的地　モード　日付」で残します（新しいコースが上）
  let BOOK = ld(BOOK_KEY, []);
  function saveBook(){
    if(!COURSE) return;
    const rec = { id:COURSE.id || ('c' + COURSE.at), dest:COURSE.dest || (COURSE.cps[COURSE.cps.length - 1] || {}).name || '', mode:COURSE.mode, at:COURSE.at, bonus:COURSE.bonus || 0,
                  cps:(isFree() ? COURSE.cps.filter(c => c.got).sort((a, b) => a.got - b.got) : COURSE.cps).map(c => ({ name:c.name, got:c.got || 0, angle:c.angle, goal:!!c.goal })) };
    const i = BOOK.findIndex(r => r.id === rec.id);
    if(i >= 0) BOOK[i] = rec; else BOOK.unshift(rec);
    BOOK = BOOK.slice(0, 200);
    sv(BOOK_KEY, BOOK);
  }
  const WDJ = ['日', '月', '火', '水', '木', '金', '土'];
  function dateLabel(t){ const d = new Date(t); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + '(' + WDJ[d.getDay()] + ')'; }
  // マイページから開いた画面（スタンプ帳・ペット実績・ミニゲーム順位・バッジ）が出ているあいだは、マイページを隠します
  function holdMyPage(m){
    m.classList.add('mp-hold'); clearInterval(m.__holdT);
    const vis = el => !!(el && el.getClientRects().length && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');
    let seen = false, n = 0;
    m.__holdT = setInterval(() => {
      const open = ['edo-sampo-book', 'edo-sampo-petlog', 'edo-rank-modal', 'edo-badge-screen', 'edo-kinen'].some(id => vis(g(id)));
      if(open) seen = true;
      if((seen && !open) || (!seen && ++n > 10)){ clearInterval(m.__holdT); m.classList.remove('mp-hold'); }
    }, 250);
  }
  function openBook(){
    // まだ1個もスタンプがないコースは、いま歩いているコース以外は出しません
    const list = BOOK.filter(r => (COURSE && r.id === COURSE.id) || r.cps.some(c => c.got));
    if(!list.length){ toast('📒 まだスタンプがありません'); return; }
    let m = g('edo-sampo-book');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-book'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    const total = BOOK.reduce((n, r) => n + r.cps.filter(c => c.got).length, 0);
    m.innerHTML = '<div class="gs-box"><div class="gs-head"><div class="gs-title">📒 さんぽスタンプ帳</div><div class="gs-count">全' + total + '個</div><button type="button" class="gs-x" aria-label="閉じる">✕</button></div>' +
      '<div class="sb-list">' + list.map(r => {
        const mode = MODES.find(x => x.k === r.mode) || MODES[0], got = r.cps.filter(c => c.got).length;
        return '<div class="sb-course' + (COURSE && r.id === COURSE.id ? ' now' : '') + '"><div class="sb-h"><b>' + esc(r.dest) + '</b><span>' + esc(mode.name) + '　' + dateLabel(r.at) + '</span>' +
          '<i>' + got + ' / ' + r.cps.length + (r.bonus ? '　🏆完走' : COURSE && r.id === COURSE.id ? '　歩いている途中' : '') + '</i></div>' +
          '<div class="sb-grid">' + r.cps.map((c, i) => '<div class="gs-slot' + (c.goal ? ' goal' : '') + '"><div class="gs-paper">' + (c.got ? stampHtml(c) : '<span class="gs-no">' + (c.goal ? '🎯' : (i + 1)) + '</span>') + '</div><div class="gs-name">' + esc(c.name) + '</div></div>').join('') + '</div></div>';
      }).join('') + '</div>' +
      (kinenCount() ? '<button type="button" class="sb-kinen">🎖️ 記念の品（' + kinenCount() + '個）</button>' : '') +
      '<div class="gs-foot">スタンプ1個ごとに 宝くじ 連番・バラ各' + GIFT + '枚／順番どおりに完走で各' + BONUS + '枚／ゲーム内の印です</div></div>';
    m.classList.add('show');
    m.querySelector('.gs-x').onclick = () => m.classList.remove('show');
    const kb = m.querySelector('.sb-kinen'); if(kb) kb.onclick = openKinen;
  }

  // ---------- 【ver1.7.0】アイテム（双六の持ち物へ。双六を遊んでいないときは、次に遊ぶときに入ります） ----------
  const ITEM_RATE = 0.2;
  const ITEM_GROUPS = [['仕掛け系', ['block', 'bomb', 'star', 'goalchange']], ['自分移動系', ['rocket', 'dice10', 'swap', 'taxi']], ['他移動系', ['reverse', 'magnet', 'arrest', 'pandemic']], ['防御系', ['vaccine', 'veto', 'sleep']]];
  const ITEM_NAMES = { block:'🚧 とおせんぼ', bomb:'💣 ばくだん', star:'🌠 ほしにねがいを', goalchange:'🔄 ゴールチェンジ', rocket:'🚀 ロケット', dice10:'🉐 サイコロ10ばい', swap:'👥 いばしょこうかん', taxi:'🚕 かしきりタクシー',
    reverse:'🧭 ほうこうおんち', magnet:'🧲 じしゃく', arrest:'🚔 きょうせいれんこう', pandemic:'🦠 パンデミック', vaccine:'💊 スーパーワクチン', veto:'🧑‍⚖️ きょひけんしっこう', sleep:'💤 こもりうた', pet:'🐶 ペット', coupon:'🎫 江戸川地域振興券' };
  const ITEM_CAP = { pet:1, coupon:100 };
  const itemLabel = id => ITEM_NAMES[id] || id;
  const PEND_KEY = 'edogawa_sampo_items_v1';
  function addItem(id, n){ const o = ld(PEND_KEY, {}); o[id] = (o[id] | 0) + (n || 1); sv(PEND_KEY, o); flushItems(); }
  let IN_GAME_AT = 0;
  function flushItems(){
    const o = ld(PEND_KEY, {}); if(!Object.keys(o).length && !ld(REWARD_KEY, []).length) return;
    const lob = g('lobby-screen'); if(!lob || !lob.classList.contains('hidden')){ IN_GAME_AT = 0; return; }
    // 双六を始めた直後（占い・ラッキーアイテムなど）が落ち着いてから入れます
    if(!IN_GAME_AT){ IN_GAME_AT = Date.now(); return; }
    if(Date.now() - IN_GAME_AT < 8000 || app.isRolling || app.miniGameActive) return;
    const ps = app.players || []; if(!ps.length || (app.isMultiplayer && !app.isHost && !app.myUid)) return;
    const p = ps.find(x => x && !x.isCpu && !x.remoteHuman && (!app.myUid || x.uid === app.myUid)); if(!p) return;
    p.items = p.items || {}; const got = [];
    Object.keys(o).forEach(id => { const cap = ITEM_CAP[id] || 10; const have = p.items[id] | 0; const add = Math.max(0, Math.min(o[id], cap - have)); if(add > 0){ p.items[id] = have + add; got.push(itemLabel(id) + (add > 1 ? '×' + add : '')); } });
    sv(PEND_KEY, {});
    try{ applyRewards(p).forEach(x => got.push(x)); }catch(e){}
    if(got.length){
      try{ app.addLog && app.addLog('👣 ' + p.name + '：さんぽスタンプラリーでもらったもの（' + got.join('・') + '）が入りました。'); }catch(e){}
      try{ app.__edoSnack && app.__edoSnack('👣', 'さんぽでもらったもの <strong>' + esc(got.join('・')) + '</strong> が入りました'); }catch(e){}
      try{ app.saveGameState && app.saveGameState(); app.updateHUD && app.updateHUD(); }catch(e){}
    }
  }
  setInterval(() => { try{ flushItems(); }catch(e){} }, 2000);

  // ---------- 【ver1.7.0】ペット：散歩についてきて、いろいろ拾ってきます（約1km 1回・3km 3回・5km 5回・10km 10回） ----------
  const PET_KEY = 'edogawa_sampo_pet_v1';
  let PET = ld(PET_KEY, { has:0, found:{} });
  const savePet = () => sv(PET_KEY, PET);
  // 拾ってくるもの：半分は「記念の品」、半分は双六のペットと同じ（お金・のりもの・御朱印・アイテム・不動産）
  const KINEN = [
    { id:'clover', ic:'🍀', n:'四つ葉のクローバー', d:'いいことがありそう！', w:16 },
    { id:'acorn',  ic:'🌰', n:'どんぐり',           d:'つやつやの どんぐり。', w:20 },
    { id:'leaf',   ic:'🍂', n:'落ち葉',             d:'きれいな色。しおりにできそう。', w:22 },
    { id:'ball',   ic:'🎾', n:'ボール',             d:'もう一回 投げてほしそう。', w:16 },
    { id:'bone',   ic:'🦴', n:'ほね',               d:'ペットのおやつ（自分用）。', w:12 },
    { id:'stone',  ic:'🪨', n:'小石',               d:'江戸川の河原の石かも？', w:14 }
  ];
  const VEH = { '🚲':['自転車', 2], '🚗':['自動車', 3], '🚃':['電車', 4], '🚅':['新幹線', 5], '🚁':['ヘリコプター', 0], '✈️':['飛行機', 0] };
  const yen = n => '￥' + Math.round(Number(n) || 0).toLocaleString('ja-JP');
  // 双六のペットと同じ確率：①￥1,000〜5,000・🚲が8割／②残りの乗り物・③御朱印・高いお金が1.5割／④アイテム0.4割／⑤不動産0.1割
  function gameRoll(){
    const r = Math.random();
    if(r < .8){ if(Math.random() < .62) return { kind:'money', amount:1000 + Math.floor(Math.random() * 41) * 100 }; return { kind:'veh', emoji:'🚲' }; }
    if(r < .95){
      const q = Math.random();
      if(q < .35){ const u = Math.random(); return { kind:'money', amount:Math.min(1e6, Math.round(1e4 * Math.pow(100, u * u) / 1e3) * 1e3) }; }
      if(q < .75){ const v = Math.random(); return { kind:'veh', emoji:v < .42 ? '🚗' : v < .72 ? '🚃' : v < .89 ? '🚅' : v < .97 ? '🚁' : '✈️' }; }
      return { kind:'goshuin' };
    }
    if(r < .99) return { kind:'item' };
    return { kind:'prop' };
  }
  function rollFind(){
    if(Math.random() < .5){
      const tot = KINEN.reduce((a, f) => a + f.w, 0); let r = Math.random() * tot, f = KINEN[0];
      for(const x of KINEN){ if((r -= x.w) < 0){ f = x; break; } }
      return { kind:'kinen', id:f.id, ic:f.ic, n:f.n, d:f.d + '（記念の品）', t:'ペットが「' + f.ic + ' ' + f.n + '」を拾ってきた！' };
    }
    const g0 = gameRoll();
    if(g0.kind === 'money') return Object.assign(g0, { ic:'💴', n:'＋' + yen(g0.amount), d:'双六の所持金に入ります', t:'ペットが「💴 お金」を拾ってきた！' });
    if(g0.kind === 'veh'){ const v = VEH[g0.emoji]; return Object.assign(g0, { ic:g0.emoji, n:v[0] + (v[1] ? '（次のサイコロ' + v[1] + '倍）' : '（空の旅）'), d:'双六の次の番で使えます', t:'ペットが「' + g0.emoji + ' のりもの」を拾ってきた！' }); }
    if(g0.kind === 'item'){ const grp = ITEM_GROUPS[Math.floor(Math.random() * ITEM_GROUPS.length)]; const id = grp[1][Math.floor(Math.random() * grp[1].length)]; const lb = itemLabel(id); return { kind:'item', id, ic:lb.split(' ')[0], n:lb.split(' ').slice(1).join(' '), d:grp[0] + '・双六で使えます', t:'ペットが「🎒 アイテム」を拾ってきた！' }; }
    if(g0.kind === 'prop') return { kind:'prop', ic:'🏠', n:'￥1,000万クラスの不動産', d:'双六の不動産が1件ふえます', t:'ペットが「🏠 不動産」を拾ってきた！' };
    return { kind:'goshuin', ic:'📿', n:'御朱印', d:'', t:'ペットが御朱印をもらってきた！' };
  }
  // 双六に入れるもの（お金・のりもの・不動産）は、双六を遊んでいるとき（いなければ次に遊ぶとき）に入れます
  const REWARD_KEY = 'edogawa_sampo_rewards_v1';
  function addReward(o){ const l = ld(REWARD_KEY, []); l.push(o); sv(REWARD_KEY, l); flushItems(); }
  function applyRewards(p){
    const l = ld(REWARD_KEY, []); if(!l.length) return [];
    sv(REWARD_KEY, []); const got = [], keep = [];
    l.forEach(o => {
      try{
        if(o.kind === 'veh' && p.wheelchairTurns > 0){ keep.push(o); return; }   // 車椅子🦽のあいだは、のりものはあとで
        if(o.kind === 'money'){ p.money = (Number(p.money) || 0) + o.amount; got.push('💴' + yen(o.amount)); }
        else if(o.kind === 'veh'){
          let em = o.emoji;
          if((em === '🚁' || em === '✈️') && (p.isFlying || !app.grantFlight)) em = '🚅';
          if(em === '🚁' || em === '✈️') app.grantFlight(p, em);
          else if(!p.vehicle || (Number(p.vehicle.mult) || 0) <= VEH[em][1]){ p.vehicle = { emoji:em, name:VEH[em][0], mult:VEH[em][1] }; try{ app.setPlayerIconState && app.setPlayerIconState(p, {}); }catch(e){} }
          else { p.money = (Number(p.money) || 0) + 3000; got.push('💴' + yen(3000) + '（' + em + 'の代わり）'); return; }   // もっと速い乗り物を持っているときは、お金にします
          got.push(em + VEH[em][0]);
        }
        else if(o.kind === 'prop'){ const pr = app.__edoGiftProperty ? app.__edoGiftProperty(p, 1e7, 'pet') : null; if(pr) got.push('🏠' + pr.name); }
      }catch(e){ console.warn('[sampo] reward', e); }
    });
    if(keep.length) sv(REWARD_KEY, ld(REWARD_KEY, []).concat(keep));
    return got;
  }
  function nearestTemple(){
    try{
      const have = new Set(((JSON.parse(localStorage.getItem('edogawa_goshuin_v1') || 'null') || {}).stamps || []).map(x => x.name));
      const list = (app.getTemplesShrines ? app.getTemplesShrines() : []).filter(t => t && t.name && !have.has(t.name) && isFinite(+t.lat));
      if(!list.length) return null;
      if(POS){ list.sort((a, b) => dist(POS, a) - dist(POS, b)); if(dist(POS, list[0]) <= 1500) return list[0]; }
      return list[Math.floor(Math.random() * list.length)];
    }catch(e){ return null; }
  }
  // ---------- 記念の品（ペットが拾ってきたもの） ----------
  const CIRC = n => n >= 1 && n <= 20 ? String.fromCharCode(0x2460 + n - 1) : n >= 21 && n <= 35 ? String.fromCharCode(0x3251 + n - 21) : n >= 36 && n <= 50 ? String.fromCharCode(0x32B1 + n - 36) : String(n);
  function kinenCount(){ const f = PET.found || {}; return KINEN.reduce((a, k) => a + (f[k.id] | 0), 0); }
  function openKinen(){
    let m = g('edo-kinen');
    if(!m){ m = document.createElement('div'); m.id = 'edo-kinen'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    const f = PET.found || {};
    m.innerHTML = '<div class="kn-box"><div class="kn-head"><b>🎖️ 記念の品</b><span>' + kinenCount() + '個</span><button type="button" class="kn-x" aria-label="閉じる">✕</button></div>' +
      '<div class="kn-grid">' + KINEN.map(k => { const n = f[k.id] | 0; return '<div class="kn-cell' + (n ? '' : ' none') + '"><div class="kn-ic">' + (n ? k.ic : '？') + (n ? '<span class="kn-n">' + CIRC(n) + '</span>' : '') + '</div><div class="kn-name">' + (n ? esc(k.n) : '？？？') + '</div></div>'; }).join('') + '</div>' +
      '<div class="kn-foot">さんぽスタンプラリーで、ペットが拾ってきたものです</div></div>';
    m.classList.add('show');
    m.querySelector('.kn-x').onclick = () => m.classList.remove('show');
  }
  app.openKinenHin = openKinen;
  // 双六の「🎒 アイテム」一覧の下に「🎖️ 記念の品」
  function addKinenRow(){
    const el = g('edo-item-list'); if(!el || el.querySelector('.edo-kinen-row') || !el.querySelector('.edo-il-head')) return;
    const n = kinenCount(); if(!n) return;
    const kinds = KINEN.filter(k => (PET.found || {})[k.id]).length;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edo-kinen-row';
    b.innerHTML = '<span class="ic">🎖️</span><span class="tx"><b>記念の品</b><small>' + kinds + '種類・' + n + '個（さんぽでペットが拾ったもの）</small></span><span class="ar">›</span>';
    b.onclick = ev => { ev.stopPropagation(); openKinen(); };
    el.appendChild(b);
  }
  new MutationObserver(() => { try{ addKinenRow(); }catch(e){} }).observe(document.body, { childList:true, subtree:true });

  // ---------- 【ver1.7.0】ペットのしぐさ：プレーヤーの周りを回る・顔をくるっと回す・飛び跳ねる・しっぽをふる・反対側へ走る ----------
  //   双六マップのペットでも使います（window.__EDO_PET_LIFE）
  function petLife(wrap, opt){
    let cur = [], timer = 0, alive = true;
    const pt = () => wrap.querySelector('.pt') || wrap;
    const stop = () => { cur.forEach(a => { try{ a.cancel(); }catch(e){} }); cur = []; };
    const next = () => { clearTimeout(timer); if(alive) timer = setTimeout(run, 1600 + Math.random() * 3000); };
    const track = a => { cur.push(a); a.onfinish = a.oncancel = () => { cur = cur.filter(x => x !== a); if(!cur.length) next(); }; return a; };
    function run(){
      if(!wrap.isConnected){ alive = false; return; }
      if((opt.busy && opt.busy()) || wrap.offsetParent === null || !wrap.animate){ next(); return; }
      const cx = opt.cx, cy = opt.cy, rx = opt.rx, ry = opt.ry, r = Math.random();
      if(r < .3){
        // プレーヤーの周りを時計回りに1周（奥では少し小さく）
        const K = [], N = 24;
        for(let i = 0; i <= N; i++){ const th = Math.PI + i / N * Math.PI * 2; const x = cx + rx * Math.cos(th), y = ry * Math.sin(th); const k = { transform:'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (0.86 + 0.14 * (Math.sin(th) + 1) / 2).toFixed(3) + ')' }; if(opt.backZ != null) k.zIndex = Math.sin(th) < -0.15 ? opt.backZ : opt.frontZ; K.push(k); }   // 奥を回るときはプレーヤーの後ろ
        track(wrap.animate(K, { duration:2600 + Math.random() * 900, easing:'linear' }));
      }else if(r < .5){
        // 顔を時計回りにくるっと
        track(pt().animate([{ transform:'rotate(0deg)' }, { transform:'rotate(360deg)' }], { duration:700, easing:'cubic-bezier(.4,0,.3,1)' }));
      }else if(r < .72){
        // ぴょんぴょん飛び跳ねる
        track(wrap.animate([{ transform:'translateY(0)' }, { transform:'translateY(-22px)', offset:.18 }, { transform:'translateY(0)', offset:.36 }, { transform:'translateY(-14px)', offset:.54 }, { transform:'translateY(0)', offset:.72 }, { transform:'translateY(-6px)', offset:.86 }, { transform:'translateY(0)' }], { duration:1000, easing:'ease-out' }));
      }else if(r < .87){
        // うれしくてふりふり
        track(pt().animate([{ transform:'rotate(0)' }, { transform:'rotate(-16deg)' }, { transform:'rotate(16deg)' }, { transform:'rotate(-12deg)' }, { transform:'rotate(12deg)' }, { transform:'rotate(0)' }], { duration:900, easing:'ease-in-out' }));
      }else{
        // プレーヤーの反対側まで（手前を通って）走っていき、戻りはいちばん手前のレイヤでプレーヤーの上側をぐるっと回って1周
        const x = cx * 2, FZ = opt.frontZ != null ? opt.frontZ : null;
        const K = [{ transform:'translate(0,0)', offset:0 }, { transform:'translate(' + (x / 2) + 'px,' + (ry * .9) + 'px) scale(1.05)', offset:.2 }, { transform:'translate(' + x + 'px,0)', offset:.38 }, { transform:'translate(' + x + 'px,0) rotate(-10deg)', offset:.44 }, { transform:'translate(' + x + 'px,0)', offset:.48 }];
        const top = ry + Math.abs(cy) + 10, N = 12;   // 上側はアイコンの上の端に少し重なるくらい
        for(let i = 1; i <= N; i++){ const th = -i / N * Math.PI; K.push({ transform:'translate(' + (cx + cx * Math.cos(th)).toFixed(1) + 'px,' + (top * Math.sin(th)).toFixed(1) + 'px) scale(' + (1 + 0.08 * Math.sin(i / N * Math.PI)).toFixed(3) + ')', offset:+(.48 + .52 * i / N).toFixed(4) }); }
        if(FZ != null) K.forEach(k => { k.zIndex = FZ; });
        const D = 2600, a = track(wrap.animate(K, { duration:D, easing:'linear' }));
        if(opt.onFront){
          const ft = setTimeout(() => { try{ opt.onFront(true); }catch(e){} }, D * .46);
          const off = () => { clearTimeout(ft); try{ opt.onFront(false); }catch(e){} };
          a.addEventListener('finish', off); a.addEventListener('cancel', off);
        }
      }
    }
    next();
    return { stop, kill:() => { alive = false; clearTimeout(timer); stop(); } };
  }
  window.__EDO_PET_LIFE = petLife;
  function petEl(){
    const root = g('edo-sampo'); if(!root) return null;
    let e = root.querySelector('.sp-pet');
    if(!e){
      e = document.createElement('div'); e.className = 'sp-pet'; e.innerHTML = '<span class="pt">🐶</span><span class="pq">⁉️</span>'; root.appendChild(e);
      // 散歩マップ：🐶の中心から、プレーヤーのアイコンの中心は 右へ約47px・上へ約25px
      e.__life = petLife(e, { cx:47, cy:-25, rx:54, ry:34, backZ:1, frontZ:3, busy:() => PICKING || e.classList.contains('run') || e.classList.contains('alert') });
    }
    return e;
  }
  function syncPet(){
    const e = petEl(); if(!e) return;
    const has = !!(COURSE && COURSE.pet && !PREVIEW() && POS);
    const on = has && meFixed();
    if(!e.classList.contains('run')) e.style.display = on ? '' : 'none';
    // 地図を手で動かしているあいだは、地図の上の自分のアイコンのそばに🐶
    const mp = ME && ME.getElement().querySelector('.sp-me-pet'); if(mp) mp.style.display = has && !meFixed() ? '' : 'none';
  }
  // 画面が消えて戻ったときなど、途中で止まった演出を元に戻し、🐶を必ず自分のアイコンのそばへ
  function resetPet(){
    const e = petEl(); if(!e) return;
    const busy = g('edo-sampo-stamp')?.classList.contains('show');
    if(!busy){ PICKING = false; e.classList.remove('run', 'alert', 'flip'); e.style.transition = ''; e.style.transform = ''; e.style.visibility = ''; }
    if(!e.__life || !e.isConnected){ try{ e.__life && e.__life.kill(); }catch(err){} e.__life = petLife(e, { cx:47, cy:-25, rx:54, ry:34, backZ:1, frontZ:3, busy:() => PICKING || e.classList.contains('run') || e.classList.contains('alert') }); }
    syncPet();
  }
  let PICKING = false;
  function tryPick(){
    syncPet();
    if(!COURSE || !COURSE.pet || PREVIEW() || PICKING || !g('edo-sampo')?.classList.contains('show')) return;
    if(g('edo-sampo-stamp')?.classList.contains('show') || g('edo-sampo-book')?.classList.contains('show')) return;
    const N = COURSE.pickN || 1, total = COURSE.cps.length, got = COURSE.cps.filter(c => c.got).length;
    const prog = Math.max((COURSE.walked || 0) / Math.max(1, COURSE.km * 1000), got / total);
    const due = Math.min(N, Math.floor(prog * (N + 1) + 1e-9));
    if((COURSE.picks || 0) >= due) return;
    if(!FOLLOW) return;                       // 地図を動かしているときは待ちます
    PICKING = true;
    try{ petEl().__life && petEl().__life.stop(); }catch(e){}
    const e = petEl(); const root = g('edo-sampo');
    e.style.display = ''; e.classList.add('alert');
    setTimeout(() => {
      // 画面の端（ランダム）まで急いで走って消える → 急いで帰ってくる
      const r = e.getBoundingClientRect(), W = root.clientWidth, H = root.clientHeight;
      const side = Math.floor(Math.random() * 4);
      let tx = 0, ty = 0;
      if(side === 0) tx = -(r.left + r.width + 20);
      else if(side === 1) tx = W - r.left + 20;
      else if(side === 2) ty = -(r.top + r.height + 20);
      else ty = H - r.top + 20;
      if(side < 2) ty = (Math.random() - 0.5) * H * 0.5; else tx = (Math.random() - 0.5) * W * 0.6;
      e.classList.remove('alert'); e.classList.add('run'); e.classList.toggle('flip', tx > 0);
      e.style.transition = 'transform .7s cubic-bezier(.5,0,.9,.6)'; e.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
      setTimeout(() => {
        e.style.visibility = 'hidden';
        setTimeout(() => {
          e.style.visibility = ''; e.classList.toggle('flip', tx < 0);
          e.style.transition = 'transform .7s cubic-bezier(.1,.4,.5,1)'; e.style.transform = 'translate(0,0)';
          setTimeout(() => {
            e.classList.remove('run', 'flip'); e.style.transition = ''; e.style.transform = '';
            const f = rollFind();
            COURSE.picks = (COURSE.picks || 0) + 1; saveCourse();
            let later = true;
            if(f.kind === 'kinen'){ PET.found = PET.found || {}; PET.found[f.id] = (PET.found[f.id] | 0) + 1; savePet(); f.cnt = PET.found[f.id]; }
            else if(f.kind === 'item') addItem(f.id, 1);
            else if(f.kind === 'money' || f.kind === 'veh' || f.kind === 'prop') addReward({ kind:f.kind, amount:f.amount, emoji:f.emoji });
            else if(f.kind === 'goshuin'){
              const t = nearestTemple(); let got = null;
              try{ got = t && app.__goshuin && app.__goshuin.gift ? app.__goshuin.gift({ name:'さんぽ', items:{} }, t) : null; }catch(err){}
              if(got){ f.n = got.name + 'の御朱印'; f.d = '御朱印帳に入りました'; f.after = () => { try{ app.openGoshuinBook && app.openGoshuinBook(); }catch(err){} }; }
              else { f.kind = 'money'; f.amount = 3000; f.ic = '💴'; f.n = '＋' + yen(3000); f.d = '双六の所持金に入ります'; f.t = 'ペットが「💴 お金」を拾ってきた！'; addReward({ kind:'money', amount:3000 }); }
            }
            showFind(f, later);
          }, 760);
        }, 1000);
      }, 760);
    }, 1100);
  }
  const PETLOG_KEY = 'edogawa_sampo_petlog_v1';
  function showFind(f, later){
    // ペット実績：拾ってきたものを記録（新しいものが先・最大300件）
    try{ const lg = ld(PETLOG_KEY, []); lg.unshift({ t:Date.now(), ic:f.ic || '', n:String(f.n || '').replace(/^＋/, '＋'), k:f.kind || '' }); sv(PETLOG_KEY, lg.slice(0, 300)); }catch(e){}
    let m = g('edo-sampo-stamp');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sampo-stamp'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); }
    const left = Math.max(0, (COURSE ? COURSE.pickN : 0) - (COURSE ? COURSE.picks : 0));
    const inGame = (() => { const lob = g('lobby-screen'); return !!(lob && lob.classList.contains('hidden') && (app.players || []).length); })();
    m.innerHTML = '<div class="ss-box"><button type="button" class="ss-x edo-x" aria-label="閉じる">✕</button><div class="ss-k">' + esc(f.t || '🐶 ペットが何か拾ってきた！') + '</div><div class="ss-find">' + esc(f.ic) + (f.cnt ? '<span class="ss-cnt">' + CIRC(f.cnt) + '</span>' : '') + '</div><div class="ss-n">' + esc(f.n) + '</div>' +
      '<div class="ss-gift">' + esc(f.d) + (f.kind === 'item' || f.kind === 'money' || f.kind === 'veh' || f.kind === 'prop' ? '<small>' + (inGame ? '双六に入りました' : '次に双六を遊ぶときに入ります') + '</small>' : '') + (f.kind === 'kinen' ? '<small>「🎖️ 記念の品」で見られます</small>' : '') + '</div>' +
      (left ? '<div class="ss-left">このコースで あと' + left + '回 拾ってきそう</div>' : '') + autoBar() + '</div>';
    m.classList.add('show');
    let closed = false;
    const fin = byUser => { if(closed) return; closed = true; m.classList.remove('show'); m.onclick = null; PICKING = false; if(byUser && f.after) f.after(); setTimeout(tryPick, 1500); };
    autoClose(m, fin, !!f.after);   // 御朱印のときは、枠をタップで御朱印帳を開きます
  }

  // ---------- 【ver1.7.0】町なかのミニゲーム：歩いていると、ミニゲームのアイコンが現れます ----------
  //   ・1kmコースで15個・3kmで45個・5kmで75個・10kmで150個（コースの長さに合わせて、歩いた距離ごとに1個ずつ）
  //   ・自分から約300m先（画面に見える所）に「🌪️」が1秒 → ◯のミニゲームアイコンが30秒 → 「💨」が1秒で消えます（どれもブルブル）
  //   ・アイコンをタップするとミニゲーム（双六と同じ短いバージョン）。もらえる賞金は双六の所持金に入ります（占いのラッキーカラーと同じ背景色のときは3倍）
  //   ・ミニゲームをしなくても、ふつうに散歩を楽しめます
  const MG_GAMES = [
    { k:'delivery', ic:'🛵', n:'江戸川出前ライダー' }, { k:'bus', ic:'🚌', n:'江戸川GoGoバス乗車' }, { k:'lunch', ic:'🍱', n:'えどがわ給食当番' },
    { k:'mart', ic:'🛒', n:'Edogawaマート' }, { k:'toilet', ic:'🚻', n:'公園トイレ脱出大作戦' }, { k:'hotel', ic:'🏨', n:'江戸川ホテル物語' },
    { k:'clinic', ic:'🏥', n:'江戸川診療所' }, { k:'hide', ic:'🕵️', n:'新庁舎かくれんぼ' }, { k:'quiz', ic:'🧠', n:'江戸川クイズ' },
    { k:'kingyo', ic:'🐟', n:'江戸川金魚すくい' }, { k:'kanken', ic:'✍️', n:'いきなり漢字書き取り' }, { k:'nuts', ic:'⚾️', n:'ガキんちょ木の実ドロボー' },
    { k:'archery', ic:'🏹', n:'ガキんちょ果実射撃' }, { k:'boat', ic:'🚤', n:'江戸川競艇' }, { k:'canoe', ic:'🚣', n:'新左近川カヌー' },
    { k:'wheel', ic:'🎡', n:'ダイヤと花の大観覧車' }, { k:'tower', ic:'🏗', n:'増築船堀タワー' }, { k:'bowling', ic:'🎳', n:'江戸川ボーリング部' },
    { k:'plane', ic:'✈️', n:'江戸川飛行隊' }, { k:'train', ic:'🚃', n:'電車シミュレーター', q:'&line=' + encodeURIComponent('東西線') + '&from=' + encodeURIComponent('西葛西') + '&to=' + encodeURIComponent('葛西') }
  ];
  // 【ver1.7.0】スペックが低い端末（Android 9 以前・iOS 14 以前・メモリ2GB以下 など）では、3Dのミニゲームは出さず、2Dのミニゲームだけにします（カクつき・メモリ不足の対策）
  const MG_3D = new Set(['bus', 'canoe', 'delivery', 'hide', 'mart', 'plane', 'toilet', 'train', 'bowling']);
  const lowQ = () => { try{ return !!(window.EdoQ && EdoQ.lowSpec && EdoQ.lowSpec()); }catch(e){ return false; } };
  // 【v1.8.0】3Dのミニゲームにも2D版ができたので、スペックが低い端末でも全部出します（その端末では2D版が開きます）
  const mgPool = () => MG_GAMES;
  const MG_COUNT = { 1:15, 3:45, 5:75, 10:150 }, MG_RADIUS = 300, MG_LIFE = 30000, MG_FX = 1000;
  // 【ver1.7.0】ミニゲームの賞金：占いのラッキーカラーと同じ背景色のときだけ3倍（それ以外は1倍）
  const luckyOn = () => { try{ return !!(app.fortuneLuckyThemeOn && app.fortuneLuckyThemeOn()); }catch(e){ return false; } };
  const mgMult = () => luckyOn() ? 3 : 1;
  let MG_WALK = 0, MG_MARKS = [], MG_PLAY = null;
  const mgCount = () => COURSE.mode === 'free' ? 150 : COURSE.mode === 'ev' || COURSE.mode === 'q' ? Math.max(5, Math.round(COURSE.km * EV_MG_PER_KM)) : (MG_COUNT[COURSE.mode] || 15);
  function mgEvery(){ return Math.max(25, (COURSE.len || COURSE.km * 1000) / mgCount()); }
  function mgTick(){
    if(!COURSE || PREVIEW() || !MAP || !POS || MG_PLAY || !window.maplibregl) return;
    const N = mgCount();
    if((COURSE.mgN || 0) >= N) { MG_WALK = 0; return; }
    if(MG_WALK < mgEvery()) return;
    MG_WALK = 0;
    mgSpawn();
  }
  // 自分から約300m先で、画面に見えている場所を選びます
  function mgSpot(){
    const W = MAP.getContainer().clientWidth, H = MAP.getContainer().clientHeight;
    for(let r = MG_RADIUS, k = 0; k < 5; k++, r *= 0.85){
      for(let i = 0; i < 24; i++){
        // 地図は北が上・手前に傾いているので、まずは前方（北の左右35度）から選び、だめなら全方向
        const th = i < 16 ? (Math.random() - 0.5) * (70 * rad) : Math.random() * Math.PI * 2;
        const lat = POS.lat + (r * Math.cos(th)) / 111320, lng = POS.lng + (r * Math.sin(th)) / (111320 * Math.cos(POS.lat * rad));
        // 地図が自分の位置へ動いている途中でも、自分が画面の中心に来たときの見え方で判定します
        try{ const c = MAP.getCenter(); const pt = MAP.project([lng + (c.lng - POS.lng), lat + (c.lat - POS.lat)]); if(pt.x > 40 && pt.x < W - 40 && pt.y > 130 && pt.y < H - 280) return { lat, lng }; }catch(e){}
      }
    }
    return null;
  }
  function mgSpawn(at){
    const spot = at || mgSpot(); if(!spot) return null;
    const pool = mgPool(), game = pool[Math.floor(Math.random() * pool.length)];
    COURSE.mgN = (COURSE.mgN || 0) + 1; saveCourse();
    const el = document.createElement('div'); el.className = 'sp-mg tw'; el.innerHTML = '<div class="sp-mg-in"><span class="fx">🌪️</span></div>';
    const mk = new maplibregl.Marker({ element:el, anchor:'center' }).setLngLat([spot.lng, spot.lat]).addTo(MAP);
    const o = { mk, el, game, state:'tw', t:[] };
    MG_MARKS.push(o);
    o.t.push(setTimeout(() => {
      o.state = 'on'; el.classList.remove('tw'); el.classList.add('on');   // 【ver1.7.0】className の置きかえで地図のマーカーの class（位置・重なり順）が消え、施設のアイコンの後ろに出ていたのを修正
      el.innerHTML = '<div class="sp-mg-in"><span class="ic">' + game.ic + '</span></div>'; el.title = game.n;
      el.onclick = ev => { ev.stopPropagation(); if(o.state === 'on') mgStart(o); };
      o.t.push(setTimeout(() => mgGone(o), MG_LIFE));
    }, MG_FX));
    return o;
  }
  function mgGone(o){
    if(!o || o.state === 'gone') return;
    o.state = 'gone'; o.el.onclick = null; o.el.classList.remove('tw', 'on'); o.el.classList.add('gone'); o.el.innerHTML = '<div class="sp-mg-in"><span class="fx">💨</span></div>';
    o.t.push(setTimeout(() => mgRemove(o), MG_FX));
  }
  function mgRemove(o){ o.t.forEach(clearTimeout); try{ o.mk.remove(); }catch(e){} MG_MARKS = MG_MARKS.filter(x => x !== o); }
  function mgClearAll(){ MG_MARKS.slice().forEach(mgRemove); MG_WALK = 0; }
  // ---- ミニゲームを遊ぶ（双六と同じ短いバージョン） ----
  const MG_START_IDS = { nuts:['start-modal'], archery:['uiOverlay'], delivery:['start-modal'], kanken:['start-modal'], plane:['modal-overlay'], mart:['start-modal'], clinic:['start-modal'],
    bus:['modal-intro'], toilet:['start-modal'], lunch:['start-modal'], hotel:['start-modal'], kingyo:['game-start-overlay', 'start-modal'], tower:['start-modal'], wheel:['start-modal'], canoe:['start-modal'] };
  // 自分の所持金：双六の自分 → 記録（プロフィール）の順。0 円やマイナス（借金）も そのまま（記録がまったくないときだけ ￥1,000,000）
  function myMoney(){
    try{ const ps = app.players || []; const me = ps.find(p => p && !p.isCpu && !p.remoteHuman); if(me && isFinite(Number(me.money))) return Number(me.money); }catch(e){}
    try{ const pr = (app.getUserProfile && app.getUserProfile()) || app._userProfile || {}; if(pr.money != null && pr.money !== '' && isFinite(Number(pr.money))) return Number(pr.money); }catch(e){}
    return 1000000;
  }
  function mgPost(m){ try{ MG_PLAY && MG_PLAY.frame.contentWindow && MG_PLAY.frame.contentWindow.postMessage(m, '*'); }catch(e){} }
  function mgLater(fn, ms){ const t = setTimeout(fn, ms); if(MG_PLAY) MG_PLAY.timers.push(t); return t; }
  function mgSendPlayer(){
    const nm = (app._userProfile && app._userProfile.nickname) || 'あなた', money = myMoney();
    mgPost({ type:'EDOGAWA_SET_MONEY', money, playerName:nm, avatar:'🙂' });
    mgPost({ type:'EDOGAWA_SET_PLAYER', playerName:nm, avatar:'🙂' });
    if(!MG_PLAY) return;
    if(MG_PLAY.g.k === 'boat') mgPost({ type:'EDOGAWA_BOAT_SETUP', role:'host', myId:0, speech:true, players:[{ id:0, name:nm, avatar:'🙂', money },
      { id:1, name:'アキラ先輩', avatar:'😎', cpu:true, auto:true, money:1000000 }, { id:2, name:'さくら隊長', avatar:'🌸', cpu:true, auto:true, money:1000000 }, { id:3, name:'お祭り娘', avatar:'🍧', cpu:true, auto:true, money:1000000 }] });
    if(MG_PLAY.g.k === 'canoe') mgPost({ type:'EDOGAWA_SET_CANOE_PLAYERS', playerId:0, players:[{ id:0, name:nm, avatar:'🚣', isCpu:false, money }] });
  }
  function mgVisible(ids){
    try{ const d = MG_PLAY.frame.contentDocument, w = MG_PLAY.frame.contentWindow;
      for(const id of ids){ const el = d.getElementById(id); if(!el) continue; const cs = w.getComputedStyle(el); if(cs.display !== 'none' && cs.visibility !== 'hidden' && !el.classList.contains('hidden') && cs.opacity !== '0') return true; } }catch(e){}
    return false;
  }
  function mgSendStart(){ const c0 = MG_PLAY; if(c0.g.k === 'delivery' && !c0.guideDone) mcHoldGuide(c0); else mcHide('start'); const k = MG_PLAY.g.k; [0, 250, 700].forEach(ms => mgLater(() => mgPost({ type:'EDOGAWA_COMMON_MINIGAME_START', game:k }), ms)); }
  function mgArmStart(){
    const my = MG_PLAY, k = my.g.k;
    if(k === 'hide'){ mgLater(() => { if(MG_PLAY === my && !my.started) mgPost({ type:'EDOGAWA_FORCE_HIDE_FALLBACK' }); }, 22000); return; }
    const ids = MG_START_IDS[k] || ['start-modal', 'modal-intro', 'modal-overlay', 'game-start-overlay']; let waited = 0;
    const poll = setInterval(() => {
      if(MG_PLAY !== my){ clearInterval(poll); return; }
      waited += 100;
      if(mgVisible(ids) || (my.rendered && waited >= 1200) || waited >= 5000){ clearInterval(poll); mgLater(() => { if(MG_PLAY === my){ my.started = true; mgSendStart(); } }, mgWait(my)); }
    }, 100);
    my.timers.push(poll);
  }
  function mgGain(k, d){
    if(d.delta != null || d.prize != null || d.reward != null) return Math.round(Number(d.delta != null ? d.delta : (d.prize != null ? d.prize : d.reward)) || 0);
    if(k === 'canoe' && Array.isArray(d.results)){ const r = d.results.find(x => x && String(x.id) === '0'); if(r) return Math.round(Number(r.reward != null ? r.reward : r.prize) || 0); }
    return 0;
  }
  function mgStart(o){
    if(MG_PLAY) return;
    mgRemove(o);
    let ov = g('edo-sampo-mg');
    if(!ov){ ov = document.createElement('div'); ov.id = 'edo-sampo-mg'; ov.setAttribute('data-edo-norc', '1'); document.body.appendChild(ov); }
    ov.innerHTML = '<div class="mg-bar"><span class="mg-t">' + o.game.ic + ' ' + esc(o.game.n) + (luckyOn() ? '<small>ラッキーカラーで賞金3倍</small>' : '') + '</span><button type="button" class="mg-x" aria-label="やめる">✕</button></div><div class="mg-body"></div>';
    const f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay; microphone; fullscreen; accelerometer; gyroscope');
    ov.querySelector('.mg-body').appendChild(f); ov.classList.add('show');
    MG_PLAY = { g:o.game, frame:f, timers:[], delta:null, started:false, rendered:false, ended:false, t0:Date.now() };
    try{ SBGM.duck(true); }catch(e){}
    mcStart(o.game);
    ov.querySelector('.mg-x').onclick = () => mgFinish();
    f.onload = mgSendPlayer;
    f.src = 'minigames.html?game=' + encodeURIComponent(o.game.k) + (o.game.q || '') + '&v=' + (window.__EDOGAWA_MINIGAMES_VER || Date.now());
    mgLater(mgSendPlayer, 600); mgLater(mgSendPlayer, 1500);
    mgArmStart();
  }

  // 【ver1.7.0】散歩のミニゲームの「開始」「結果発表」は、双六とまったく同じモーダル（双六の app._miniCommonStartShow / _miniCommonResultShow）を使います
  //   ・ゲーム名・ルール・「◯◯ の番」・コース図（出前・バス）・漢字テストの答え合わせ・カヌーの順位表・所持金なども双六と同じに出ます
  //   ・双六に開始モーダルがない「江戸川競艇」「電車シミュレーター」だけ、同じモーダルに散歩用の名前・ルールを入れます
  const MG_RULES = {
    boat:['１着と２着を当てる２連単ゲームです。', 'オッズ表のセルをタップして舟券を買おう。', '的中すると賞金がもらえます。'],
    train:['東西線 西葛西 → 葛西 を運転します。', '▲加速／▼減速でマスコン操作。あぶないときは非常EBボタン。', 'ホームの停止位置にぴったり止めよう！']
  };
  const MC_START = 3000, GUIDE_MS = 13000;
  let MC = null;
  const mcApi = () => !!(app._miniCommonStartShow && app._miniCommonResultShow);
  const mcBox = () => document.querySelector('#edo-mini-common .edo-mc-box');
  function mcMe(){
    try{ const p = (app.players || []).find(x => x && !x.isCpu && !x.remoteHuman); if(p) return p; }catch(e){}
    let pr = {}; try{ pr = app._userProfile || (app.getUserProfile && app.getUserProfile()) || {}; }catch(e){}
    return { id:0, name:pr.nickname || 'あなた', avatar:pr.avatar || app.selectedAvatar || '🚶', isCpu:false };
  }
  function mcDecorate(gm, kicker){
    try{ const M = app._edoMini; if(!M || !M.decorate) return;
      M.decorate(gm.ic, kicker, gm.n, null, kicker === 'ミニゲーム' ? MG_RULES[gm.k].map(x => '<li>' + esc(x) + '</li>').join('') : null); }catch(e){}
  }
  // 開始の合図は、開始モーダルを出してから3秒たってから（ゲームの準備ができるまでは最低2.2秒待ちます）
  const mgWait = c => Math.max(2200, MC_START - (Date.now() - (c.t0 || 0)));
  function mcStart(gm){
    if(!mcApi()) return;
    MC = 'start';
    try{ app._miniCommonStartShow(gm.k, mcMe()); }catch(e){ console.warn('[sampo mc]', e); }
    if(MG_RULES[gm.k]) mcDecorate(gm, 'ミニゲーム');
  }
  // 出前ライダーは双六と同じく、案内（音声）が終わるまで開始モーダルを出したまま
  function mcHoldGuide(c){
    const box = mcBox(); if(!box) return;
    const bar = box.querySelector('.edo-mc-bar'); if(bar) bar.style.display = 'none';
    const hint = box.querySelector('.edo-mc-hint'); if(hint) hint.textContent = '案内を聞いてからスタートします';
    c.hold = true; mgLater(() => { if(c.hold){ c.hold = false; mcHide('start'); } }, GUIDE_MS);
  }
  function mcHide(only){
    if(only && MC !== only) return;
    if(MC === 'start'){ try{ app._miniCommonStartHide && app._miniCommonStartHide(); }catch(e){} }
    MC = null;
  }
  // 漢字テストの答え合わせ（双六と同じ読み方。ゲームの画面を閉じる前に読みます）
  function mgKankenReview(f){
    try{
      const d = f && f.contentDocument; if(!d) return null;
      const body = d.getElementById('result-table-body'); if(!body) return null;
      const rows = [...body.querySelectorAll('tr')].map((tr, i) => { const tds = tr.querySelectorAll('td'); const ok = /◯/.test(tr.textContent || '');
        const ch = tds[2] ? ((tds[2].querySelector('span') || {}).textContent || '').trim() : ''; const word = tds[2] ? ((tds[2].textContent || '').match(/\(([^)]*)\)/) || [, ''])[1] : '';
        return { no:i + 1, ok, ch, word }; }).filter(r => r.ch);
      const sc = d.getElementById('final-score-display');
      return rows.length ? { rows, score:sc ? (sc.textContent || '').trim() : '' } : null;
    }catch(e){ return null; }
  }
  // カヌーの順位表（双六と同じ作り方）
  function mgCanoeRows(d, me){
    if(Array.isArray(d.ranking) && d.ranking.length)
      return d.ranking.slice().sort((a, b) => (Number(a.rank) || 0) - (Number(b.rank) || 0)).map(x => {
        const nm = String(x.id) === '0' ? me.name : (x.name || 'レーサー'); const tm = Number(x.time) > 0 ? '（' + Number(x.time).toFixed(2) + '秒）' : '';
        const row = { name:(Number(x.rank) || 0) + '位 ' + nm + tm };
        if(x.real && x.delta != null) row.delta = Number(x.delta) || 0; else row.text = '￥' + Math.round(Number(x.prize) || 0).toLocaleString('ja-JP');
        return row; });
    if(Array.isArray(d.results)) return d.results.map(x => { const nm = String(x.id) === '0' ? me.name : 'プレイヤー' + x.id; return { name:x.rank ? x.rank + '位 ' + nm : nm, delta:x.delta }; });
    return null;
  }
  function mcResult(c, amt, mult){
    if(!mcApi()){ snack('🎮', '<strong>' + esc(c.g.n) + '</strong>：賞金 <strong>＋' + yen(amt) + '</strong>'); return; }
    const me = mcMe(), d = c.data || {}, k = c.g.k;
    let money = null;
    try{ money = myMoney() + ld(REWARD_KEY, []).reduce((a, o) => a + (o && o.kind === 'money' ? Number(o.amount) || 0 : 0), 0); }catch(e){}
    let detail = c.quit ? '今回は賞金なしでした。' : String(d.detail || '').replace(/[<>]/g, '');
    if(k === 'kanken' && c.review) app._pendingMiniReview = c.review;
    MC = 'result';
    try{
      const rows = k === 'canoe' && !c.quit ? mgCanoeRows(d, me) : null;
      if(rows) app._miniCommonResultShow({ game:k, rows, money, playerName:null, detail });
      else app._miniCommonResultShow({ game:k, playerName:me.name, player:me, money, delta:amt, detail });
      if(MG_RULES[k]) mcDecorate(c.g, '結果発表');
      // ラッキーカラーで3倍：双六の「ターンボーナス」と同じ形（内容の下に小さく1行）で出します
      if(mult > 1 && amt > 0){
        const box = mcBox(); let det = box && box.querySelector('.edo-mc-detail');
        if(box && !det){ det = document.createElement('div'); det.className = 'edo-mc-detail one'; const ref = box.querySelector('.edo-mc-list, .edo-mc-reward'); box.insertBefore(det, ref); }
        if(det){ det.classList.add('one', 'edo-mc-tb'); det.setAttribute('data-edo-keep-center', ''); det.innerHTML = (det.innerHTML.trim() ? det.innerHTML.trim() + '<br>' : '') + '<span class="edo-mc-bonus">🍀 ラッキーカラーで賞金3倍</span>'; }
      }
    }catch(e){ console.warn('[sampo mc]', e); }
  }
  function mgFinish(){
    const c = MG_PLAY; if(!c || c.ended) return; c.ended = true;
    if(c.g.k === 'kanken' && c.delta != null) c.review = mgKankenReview(c.frame) || c.review;
    c.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    try{ c.frame.contentWindow.postMessage({ type:'EDOGAWA_MINIGAME_TEARDOWN' }, '*'); }catch(e){}
    try{ c.frame.src = 'about:blank'; }catch(e){}
    g('edo-sampo-mg')?.classList.remove('show');
    MG_PLAY = null;
    c.hold = false; mcHide('start');
    try{ SBGM.duck(false); }catch(e){}
    // 双六と同じく、始まってから4秒より後に途中でやめたときは「今回は賞金なしでした。」の結果発表
    if(c.delta == null && c.started && !c.failed && Date.now() - (c.t0 || 0) > MC_START + 4000){ c.delta = 0; c.quit = true; }
    if(c.delta != null){
      const mult = c.mult || mgMult(), amt = Math.max(0, c.delta) * mult;
      // 【ver1.7.0】結果は双六と同じ「結果発表」のモーダル（5秒で自動で閉じます）
      if(amt > 0) addReward({ kind:'money', amount:amt });
      mcResult(c, amt, mult);
      bumpMini();
      COURSE && (COURSE.mgPlayed = (COURSE.mgPlayed || 0) + 1, COURSE.mgYen = (COURSE.mgYen || 0) + amt, saveCourse());
    }
  }
  window.addEventListener('message', e => {
    const c = MG_PLAY; if(!c || e.source !== c.frame.contentWindow) return;
    const d = e.data || {}, t = d.type;
    if(t === 'EDOGAWA_MINIGAME_RENDERED'){ c.rendered = true; return; }
    if(t === 'EDOGAWA_HIDE_START_READY'){ mgLater(() => { if(MG_PLAY === c){ c.started = true; mgSendStart(); } }, mgWait(c)); return; }
    if(t === 'EDOGAWA_MINIGAME_RESULT'){
      if(c.delta != null) return;
      c.delta = mgGain(c.g.k, d); if(d.kind === 'buy') c.delta = 0;
      c.mult = mgMult(); c.data = d;
      if(c.g.k === 'kanken') c.review = mgKankenReview(c.frame);
      // 【ver1.7.0】双六と同じく、結果を受け取ったらすぐに「結果発表」を出します（ゲームの中の結果画面が一瞬見えないように）
      mgFinish();
      return;
    }
    if(t === 'EDOGAWA_MINIGAME_CLOSE' || t === 'EDOGAWA_MINIGAME_QUIT'){ setTimeout(() => { if(MG_PLAY === c) mgFinish(); }, 60); return; }
    if(t === 'EDOGAWA_MINI_GUIDE_END'){ c.guideDone = true; if(c.hold){ c.hold = false; mcHide('start'); } return; }
    if(t === 'EDOGAWA_MINIGAME_START_FAILED'){ c.failed = true; toast('⚠️ ' + c.g.n + ' を始められませんでした（この端末では動かないことがあります）', 3500); setTimeout(() => { if(MG_PLAY === c) mgFinish(); }, 300); }
  });

  // ==== EDO_SAMPO_BGM_BEGIN ====
  // 【v1.8.0】散歩のBGM：新曲「江戸川歩けば」に近い形（MP3は使わず、ブラウザの中で音を作ります）
  //   ・曲の解析から：変ニ長調（D♭）、テンポ 76（8分音符 ＝ 約0.395秒）、演歌らしいヨナ抜きの音階
  //   ・イントロ（篠笛のフレーズ 4小節）→ サビ「観覧車 くるり廻れば…」の4行（8小節）を くり返します（約38秒）
  //   ・音色：篠笛（メロディ）・三味線（8分のはじき）・ベース・太鼓（ドン／カッ）
  //   ・コードはサビの低音の解析から：A♭ D♭ C F ／ F B♭ E♭ G♭ ／ A♭ D♭ C B♭ ／ F G♭ A♭ D♭（半小節ずつ）
  function edoSampoBgm(){
    const STEP = 60 / 76 / 2;          // 8分音符の長さ（秒）
    const M = n => 440 * Math.pow(2, (n - 69) / 12);
    const NT = { Ab3:56, Bb3:58, C4:60, Db4:61, Eb4:63, F4:65, Gb4:66, Ab4:68, Bb4:70, C5:72, Db5:73, Eb5:75, F5:77, Gb5:78, Ab5:80 };
    // コード（根音・和音の3音）
    const CH = { Db:[49,[61,65,68]], C:[48,[60,65,68]], Gb:[54,[61,66,70]], Fm:[53,[60,65,68]], Ebm:[51,[63,66,70]], Ab:[56,[60,63,68]], Bbm:[46,[61,65,70]] };
    // イントロ（篠笛）とサビのメロディ：8分音符ごと（'-' はのばす、'.' は休み）
    const INTRO_CH = ['Db','Db','Gb','Gb','Fm','Fm','Ebm','Ab'];
    const INTRO = 'Ab4 - Db5 - F5 - - - | F5 - - - Eb5 Db5 Bb4 - | Ab4 - F5 - Eb5 - - - | Eb5 - Db5 - Bb4 - Ab4 -';
    const CHO_CH = ['Ab','Db','C','Fm', 'Fm','Bbm','Ebm','Gb', 'Ab','Db','C','Bbm', 'Fm','Gb','Ab','Db'];
    const CHO = 'Ab4 Bb4 Db5 Eb5 | F5 - F5 Gb5 | F5 Db5 Eb5 Db5 | Ab4 - - - |'
              + ' Ab4 C5 Eb5 Bb4 | Bb4 - Bb4 - | Eb5 - Gb4 Eb5 | Gb4 Ab4 Ab4 - |'
              + ' Eb5 Db5 Eb5 Eb5 | F5 - F5 Eb5 | F5 - Db5 Db5 | Db5 C5 Bb4 - |'
              + ' F5 Eb5 Eb5 Bb4 | Bb4 Gb4 F4 Eb4 | Ab4 F4 Eb5 Db5 | Db5 - - .';
    const toks = s => s.split(/\s+/).filter(x => x && x !== '|');
    const mel = toks(INTRO).concat(toks(CHO));          // 96 ステップ（12小節）
    const chords = INTRO_CH.concat(CHO_CH);             // 半小節（4ステップ）ごと
    const LEN = mel.length;
    // メロディを「音の長さ」つきに
    const notes = [];
    for(let i = 0; i < LEN; i++){
      const t = mel[i]; if(t === '-' || t === '.') continue;
      let d = 1; while(i + d < LEN && mel[i + d] === '-') d++;
      notes[i] = { m:NT[t], d };
    }
    let ctx = null, out = null, noise = null, timer = null, t0 = 0, step = 0, loop = 0;
    function noiseBuf(){
      if(noise) return noise;
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0);
      for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return (noise = b);
    }
    function env(g, t, a, peak, dec){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
    // 篠笛：やわらかい音＋少し遅れてかかるビブラート
    function fue(t, m, dur, v){
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = M(m); o2.frequency.value = M(m) * 2; g2.gain.value = 0.12;
      lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(M(m) * 0.006, t + Math.min(0.5, dur * 0.6));
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      o2.connect(g2); g2.connect(g); o.connect(g); g.connect(out);
      const end = t + dur;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.05);
      g.gain.setValueAtTime(v * 0.85, Math.max(t + 0.06, end - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.06);
      [o, o2, lfo].forEach(x => { x.start(t); x.stop(end + 0.1); });
    }
    // 三味線：はじく音（はじめが明るく、すぐに丸くなる）
    function shami(t, m, v){
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(M(m) * 1.012, t); o.frequency.exponentialRampToValueAtTime(M(m), t + 0.03);
      f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.18);
      o.connect(f); f.connect(g); g.connect(out); env(g, t, 0.004, v, 0.32);
      o.start(t); o.stop(t + 0.4);
    }
    function bass(t, m, dur, v){
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = M(m);
      o.connect(g); g.connect(out); env(g, t, 0.02, v, dur); o.start(t); o.stop(t + dur + 0.1);
    }
    // 太鼓：ドン（低い音が下がる）とカッ（ふちを打つ音）
    function don(t, v){
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.22);
      o.connect(g); g.connect(out); env(g, t, 0.005, v, 0.45); o.start(t); o.stop(t + 0.55);
    }
    function ka(t, v){
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 3;
      s.connect(f); f.connect(g); g.connect(out); env(g, t, 0.002, v, 0.05); s.start(t); s.stop(t + 0.08);
    }
    function play(i, t){
      const s = i % LEN, half = Math.floor(s / 4), c = CH[chords[half]], inBar = s % 8, intro = s < 32;
      // メロディ（2回目のくり返しは1オクターブ下で、少しおだやかに）
      const n = notes[s]; if(n) fue(t, n.m - (loop % 2 ? 12 : 0), n.d * STEP * 0.96, loop % 2 ? 0.09 : 0.11);
      // 三味線：根音→5度→オクターブ→5度（イントロは うすく）
      const pat = [c[1][0] - 12, c[1][1] - 12, c[1][2] - 12, c[1][1] - 12];
      shami(t, pat[s % 4] + (s % 4 === 2 ? 12 : 0), intro ? 0.035 : 0.05);
      if(s % 2 === 0) bass(t, c[0], STEP * 1.8, 0.07);
      if(inBar === 0) don(t, 0.32); else if(inBar === 4) don(t, 0.18);
      if(inBar === 3 || inBar === 7) ka(t, 0.05);
      if(s === LEN - 1) loop++;
    }
    function tick(){
      if(!ctx) return;
      const ahead = ctx.currentTime + 0.35;
      while(t0 + step * STEP < ahead){ play(step, t0 + step * STEP); step++; }
    }
    return {
      // ac：AudioContext（双六と同じもの）
      start(ac, vol){
        if(timer) return; ctx = ac; if(!ctx) return;
        out = ctx.createGain(); out.gain.value = vol == null ? 0.55 : vol; out.connect(ctx.destination);
        t0 = ctx.currentTime + 0.12; step = 0; loop = 0;
        tick(); timer = setInterval(tick, 90);
      },
      stop(){
        if(timer){ clearInterval(timer); timer = null; }
        if(out && ctx){ const o = out; try{ o.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); }catch(e){} setTimeout(() => { try{ o.disconnect(); }catch(e){} }, 600); }
        out = null;
      },
      duck(on){ if(out && ctx){ try{ out.gain.setTargetAtTime(on ? 0.15 : 0.55, ctx.currentTime, 0.2); }catch(e){} } },
      playing:() => !!timer,
      // 試聴用：OfflineAudioContext に指定の小節数を書き出します
      render(ac, bars){ ctx = ac; out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination); loop = 0; for(let i = 0; i < bars * 8; i++) play(i, 0.05 + i * STEP); },
      loopSec: LEN * STEP
    };
  }
  // ==== EDO_SAMPO_BGM_END ====

  // ==== EDO_POP_BGM_BEGIN ====
  // 【v1.8.0】トップページ（lobby）と双六の地図（map）のBGM
  //   ・メロディはこれまでのBGMのまま（Aの部分）に、続き（B）と終わり（A'）を足して3倍の長さに
  //   ・散歩のBGMと同じく、音を重ねてしっかりした音に（メロディ・和音・ベース・リズム）
  //     lobby：ゆったり（オルゴール風のメロディ・やわらかい和音・ベース・小さなシェイカー）
  //     map  ：元気に（明るいメロディ・あと打ちのギター風の和音・はずむベース・軽いドラム）
  function edoPopBgm(kind){
    const LOBBY = kind === 'lobby';
    const STEP = LOBBY ? 0.30 : 0.18;      // これまでと同じ速さ（1音の長さ）
    const M = n => 440 * Math.pow(2, (n - 69) / 12);
    const NM = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
    const midi = t => { const m = /^([A-G])(b|#)?(\d)$/.exec(t); return m ? 12 * (Number(m[3]) + 1) + NM[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) : null; };
    // コード（根音・和音）
    const CH = { C:[48,[60,64,67]], G:[43,[59,62,67]], Am:[45,[60,64,69]], F:[41,[60,65,69]], Em:[40,[59,64,67]], Dm:[50,[62,65,69]], G7:[43,[59,62,65]] };
    let MEL, CHS;
    if(LOBBY){
      // A：これまでのメロディ（C Am F G）
      const A = 'C4 E4 G4 A4 G4 E4 C4 D4  E4 G4 A4 C5 A4 G4 E4 D4  C4 D4 F4 A4 G4 F4 D4 C4  E4 G4 B4 C5 B4 G4 E4 C4';
      // B：続き（F G Em Am → Dm G Em Am）
      const B = 'A4 C5 A4 F4 G4 A4 C5 A4  G4 B4 D5 B4 A4 G4 F4 D4  E4 G4 B4 G4 A4 B4 G4 E4  A4 C5 E5 C5 B4 A4 G4 E4'
              + '  F4 A4 D5 C5 A4 F4 E4 D4  D4 G4 B4 D5 C5 B4 A4 G4  G4 B4 E5 D5 B4 G4 E4 G4  A4 C5 E5 - D5 - C5 B4';
      // A'：はじめのメロディにもどって、ドで終わります
      const A2 = 'C4 E4 G4 A4 G4 E4 C4 D4  E4 G4 A4 C5 A4 G4 E4 D4  C4 D4 F4 A4 G4 F4 D4 C4  D4 G4 B4 D5 C5 - - -';
      MEL = (A + '  ' + B + '  ' + A2).split(/\s+/);
      CHS = ['C','Am','F','G', 'F','G','Em','Am', 'Dm','G','Em','Am', 'C','Am','F','G'];
    } else {
      const A = 'C5 E5 G5 E5 A5 G5 E5 C5  D5 E5 G5 A5 G5 E5 D5 C5  E5 G5 C6 G5 A5 G5 F5 D5  C5 E5 F5 G5 E5 D5 C5 B4';
      const B = 'A5 G5 F5 A5 C6 A5 G5 F5  G5 F5 E5 G5 B5 A5 G5 D5  E5 G5 B5 A5 G5 E5 D5 E5  A5 G5 E5 C5 D5 E5 G5 -'
              + '  F5 A5 C6 A5 G5 F5 E5 F5  D5 F5 A5 G5 F5 E5 D5 B4  C5 E5 G5 C6 B5 G5 E5 G5  A5 - G5 - F5 E5 D5 B4';
      const A2 = 'C5 E5 G5 E5 A5 G5 E5 C5  D5 E5 G5 A5 G5 E5 D5 C5  E5 G5 C6 G5 A5 G5 F5 D5  E5 F5 G5 B4 C5 - - -';
      MEL = (A + '  ' + B + '  ' + A2).split(/\s+/);
      CHS = ['C','G','Am','F', 'F','G','Em','Am', 'F','G7','C','Am', 'C','G','Am','G7'];
      // 最後の小節（ドで終わる）は C
    }
    const LEN = MEL.length;               // 128 ステップ（8ステップ＝1小節 × 16小節）
    const notes = [];
    for(let i = 0; i < LEN; i++){
      const t = MEL[i]; if(t === '-' || t === '.') continue;
      let d = 1; while(i + d < LEN && MEL[i + d] === '-') d++;
      notes[i] = { m:midi(t), d };
    }
    let ctx = null, out = null, noise = null, timer = null, t0 = 0, step = 0;
    function noiseBuf(){
      if(noise) return noise;
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0);
      for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return (noise = b);
    }
    function env(g, t, a, peak, dec){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
    // オルゴール／ベル風（lobby のメロディ）
    function bell(t, m, dur, v){
      const f = M(m);
      [[1, 1], [2, 0.32], [3.01, 0.12]].forEach(([k, a]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * k;
        o.connect(g); g.connect(out); env(g, t, 0.006, v * a, Math.max(0.5, dur * 1.4) / (k > 1 ? 2 : 1)); o.start(t); o.stop(t + dur * 1.6 + 0.6);
      });
    }
    // 明るいリード（map のメロディ）：三角波＋少し矩形波、やわらかくフィルター
    function lead(t, m, dur, v){
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
      o.type = 'triangle'; o2.type = 'square'; o.frequency.value = M(m); o2.frequency.value = M(m) * 1.003; g2.gain.value = 0.22;
      f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 0.7;
      o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
      const end = t + dur;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.setValueAtTime(v * 0.7, Math.max(t + 0.02, end - 0.04)); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.05);
      o.start(t); o2.start(t); o.stop(end + 0.08); o2.stop(end + 0.08);
    }
    // 和音のパッド（lobby）
    function pad(t, ms, dur, v){
      ms.forEach(m => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = M(m - 12);
        o.connect(g); g.connect(out);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.35);
        g.gain.setValueAtTime(v, t + dur - 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
        o.start(t); o.stop(t + dur + 0.3);
      });
    }
    // ギター風のあと打ち（map）
    function strum(t, ms, v){
      ms.forEach((m, i) => {
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), tt = t + i * 0.008;
        o.type = 'sawtooth'; o.frequency.value = M(m);
        f.type = 'lowpass'; f.frequency.setValueAtTime(2400, tt); f.frequency.exponentialRampToValueAtTime(600, tt + 0.12);
        o.connect(f); f.connect(g); g.connect(out); env(g, tt, 0.004, v, 0.16); o.start(tt); o.stop(tt + 0.22);
      });
    }
    function bass(t, m, dur, v, pluck){
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = pluck ? 'triangle' : 'sine'; o.frequency.value = M(m); f.type = 'lowpass'; f.frequency.value = 900;
      o.connect(f); f.connect(g); g.connect(out); env(g, t, 0.01, v, dur); o.start(t); o.stop(t + dur + 0.1);
    }
    function kick(t, v){
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      o.connect(g); g.connect(out); env(g, t, 0.003, v, 0.22); o.start(t); o.stop(t + 0.3);
    }
    function hiss(t, v, freq, dec, type){
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf(); f.type = type || 'highpass'; f.frequency.value = freq; if(type === 'bandpass') f.Q.value = 1.2;
      s.connect(f); f.connect(g); g.connect(out); env(g, t, 0.002, v, dec); s.start(t); s.stop(t + dec + 0.05);
    }
    function play(i, t){
      const s = i % LEN, bar = Math.floor(s / 8), inBar = s % 8, last = bar === 15;
      const c = CH[last ? 'C' : CHS[bar]];
      const n = notes[s];
      if(LOBBY){
        if(n) bell(t, n.m, n.d * STEP, 0.12);
        if(inBar === 0) pad(t, c[1], STEP * 8, 0.022);
        if(inBar === 0 || inBar === 4) bass(t, c[0], STEP * 3.6, 0.10, false);
        if(inBar % 2 === 1) hiss(t, 0.012, 7000, 0.05);
      } else {
        if(n) lead(t, n.m, n.d * STEP * 0.92, 0.075);
        if(inBar % 2 === 1) strum(t, c[1], 0.018);
        if(inBar % 2 === 0) bass(t, c[0] + (inBar === 2 || inBar === 6 ? 7 : 0), STEP * 1.6, 0.11, true);
        if(inBar === 0 || inBar === 4) kick(t, 0.22);
        if(inBar === 2 || inBar === 6) hiss(t, 0.06, 1800, 0.12, 'bandpass');
        hiss(t, inBar % 2 ? 0.018 : 0.01, 8000, 0.03);
      }
    }
    function tick(){
      if(!ctx) return;
      const ahead = ctx.currentTime + 0.35;
      while(t0 + step * STEP < ahead){ play(step, t0 + step * STEP); step++; }
    }
    return {
      start(ac, vol){
        if(timer) return; ctx = ac; if(!ctx) return;
        out = ctx.createGain(); out.gain.value = vol == null ? (LOBBY ? 0.72 : 0.6) : vol; out.connect(ctx.destination);
        t0 = ctx.currentTime + 0.1; step = 0;
        tick(); timer = setInterval(tick, 90);
      },
      stop(){
        if(timer){ clearInterval(timer); timer = null; }
        if(out && ctx){ const o = out; try{ o.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06); }catch(e){} setTimeout(() => { try{ o.disconnect(); }catch(e){} }, 500); }
        out = null;
      },
      playing:() => !!timer,
      render(ac, steps){ ctx = ac; out = ctx.createGain(); out.gain.value = LOBBY ? 0.72 : 0.6; out.connect(ctx.destination); for(let i = 0; i < steps; i++) play(i, 0.05 + i * STEP); },
      loopSec: LEN * STEP, len: LEN
    };
  }
  // ==== EDO_POP_BGM_END ====

  const SBGM = edoSampoBgm();
  // 【v1.8.0】トップページ・双六の地図のBGMも、しっかりした音の版に（ゴール・ミニゲームのBGMはこれまでどおり）
  const POP = { lobby:edoPopBgm('lobby'), map:edoPopBgm('map') };
  const BGM_ENG = { sampo:SBGM, lobby:POP.lobby, map:POP.map };
  const bgmStopAll = except => Object.keys(BGM_ENG).forEach(k => { if(k !== except) BGM_ENG[k].stop(); });
  let SBGM_ON = false, SBGM_PREV = null;
  function sbgmSound(){ try{ return typeof sound !== 'undefined' ? sound : null; }catch(e){ return null; } }
  // 双六の音（SoundEngine）に「sampo」という種類のBGMを足します（♫ボタンのON/OFF・ミュートもそのまま効きます）
  function sbgmInstall(){
    const s = sbgmSound(); if(!s || typeof s.playBGM !== 'function') return null;
    if(s.__edoSampoBgm) return s; s.__edoSampoBgm = true;
    const op = s.playBGM, os = s.stopBGM;
    s.playBGM = function(type){
      // 散歩の画面を開いているあいだは、双六側がBGMを切りかえても散歩のBGMのまま（閉じたらそのBGMにもどします）
      if(SBGM_ON && type !== 'sampo'){ SBGM_PREV = type; type = 'sampo'; }
      const eng = BGM_ENG[type];
      if(eng){
        try{ os.call(this); }catch(e){}
        bgmStopAll(type);
        this.currentBgmType = type;
        if(this.isMuted){ eng.stop(); return; }
        try{ this.init(); }catch(e){}
        eng.start(this.ctx);
        return;
      }
      bgmStopAll();
      return op.apply(this, arguments);
    };
    s.stopBGM = function(){ bgmStopAll(); return os.apply(this, arguments); };
    // すでに鳴っているBGM（トップページなど）があれば、新しい音に入れかえます
    try{ if(s.bgmTimer && BGM_ENG[s.currentBgmType] && !s.isMuted) s.playBGM(s.currentBgmType); }catch(e){}
    return s;
  }
  sbgmInstall();
  function sbgmEnter(){
    const s = sbgmInstall(); if(!s) return;
    if(!SBGM_ON){ SBGM_PREV = s.currentBgmType && s.currentBgmType !== 'sampo' ? s.currentBgmType : null; }
    SBGM_ON = true;
    try{ s.playBGM('sampo'); }catch(e){ console.warn('[sampo bgm]', e); }
  }
  function sbgmLeave(){
    const s = sbgmSound(); if(!SBGM_ON) return; SBGM_ON = false;
    try{
      if(s && SBGM_PREV) s.playBGM(SBGM_PREV);
      else if(s){ s.stopBGM(); s.currentBgmType = null; }
    }catch(e){ console.warn('[sampo bgm]', e); }
  }
  window.__EDO_SAMPO_BGM = { engine:SBGM, pop:POP, edoPopBgm, on:() => SBGM_ON, prev:() => SBGM_PREV, playing:() => SBGM.playing() };


  // 【v1.8.0】画面が自動で消えないように（Screen Wake Lock。使えない端末は、音なしの小さな動画をくり返し流す方法で）
  function edoWake(wantFn){
    let lock = null, vid = null, busy = false;
    const supported = 'wakeLock' in navigator;
    const vidOn = () => !!(vid && !vid.paused);
    function startVideo(){
      try{
        if(!vid){
          vid = document.createElement('video');
          vid.setAttribute('playsinline', ''); vid.setAttribute('webkit-playsinline', ''); vid.setAttribute('aria-hidden', 'true');
          vid.muted = true; vid.loop = true; vid.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAANJbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAnN0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAHrbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAUABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABlm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAVZzdGJsAAAAtnN0c2QAAAAAAAAAAQAAAKZhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAALGF2Y0MBQsAK/+EAFWdCwAraewEQAAADABAAAAMAoPEiagEABGjOPIAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAALhAAAC4QAAAAYc3R0cwAAAAAAAAABAAAACgAACAAAAAAUc3RzcwAAAAAAAAABAAAAAQAAABxzdHNjAAAAAAAAAAEAAAABAAAACgAAAAEAAAA8c3RzegAAAAAAAAAAAAAACgAAApAAAAAJAAAACQAAAAkAAAAJAAAACQAAAAkAAAAJAAAACQAAAAkAAAAUc3RjbwAAAAAAAAABAAADeQAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjAuMTYuMTAwAAAACGZyZWUAAALpbWRhdAAAAnoGBf//dtxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0xIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDE6MHgxIG1lPWhleCBzdWJtZT0yIHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTAgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0wIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PTAgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBzdGl0Y2hhYmxlPTEgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj01IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9MTAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAADmWIhAU///8PRQABKr+AAAAABUGaIBT1AAAABUGaQBT1AAAABUGaYBT1AAAABUGagBT1AAAABUGaoBT1AAAABUGawBT1AAAABUGa4BT1AAAABUGbABP1AAAABUGbIBL1';
          vid.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1';
          document.body.appendChild(vid);
        }
        const p = vid.play(); if(p && p.catch) p.catch(() => {});
      }catch(e){}
    }
    function stopVideo(){ try{ vid && vid.pause(); }catch(e){} }
    async function acquire(){
      if(busy) return; busy = true;
      try{
        if(supported){
          if(!lock){ lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
        } else startVideo();
      }catch(e){ lock = null; startVideo(); }
      busy = false;
    }
    async function release(){
      try{ if(lock){ const l = lock; lock = null; await l.release(); } }catch(e){}
      stopVideo();
    }
    function tick(){
      let want = false; try{ want = document.visibilityState === 'visible' && !!wantFn(); }catch(e){}
      if(want && !lock && !vidOn()) acquire();
      else if(!want && (lock || vidOn())) release();
    }
    setInterval(tick, 2000);
    document.addEventListener('visibilitychange', tick);
    // iPhone の古い Safari などは、タップの中でないと動画を流せないので、タップのたびに確かめます
    ['pointerdown', 'touchend', 'click'].forEach(k => document.addEventListener(k, () => { try{ if(!lock && !vidOn() && wantFn()) tick(); }catch(e){} }, { passive:true, capture:true }));
    return { tick, state:() => ({ lock:!!lock, video:vidOn(), supported }) };
  }
  //   双六：ゲーム中（トップページ以外）・ミニゲーム中・競艇・新曲「江戸川歩けば」を開いているあいだ
  const EDO_WAKE = edoWake(() => {
    const lob = g('lobby-screen');
    const inGame = !!(lob && lob.classList.contains('hidden') && (app.players || []).length);
    return inGame || app.miniGameActive || app.boatRaceActive || !!g('edo-karaoke') || !!g('edo-sampo-mg')?.classList.contains('show') || (g('edo-sampo')?.classList.contains('show') && !!COURSE);
  });
  window.__EDO_WAKE = EDO_WAKE;
  // ---------- 開く・閉じる ----------
  let FS_BEFORE = false;
  function goFull(){
    FS_BEFORE = !!document.fullscreenElement;
    try{ const d = document.documentElement; if(!document.fullscreenElement){ if(d.requestFullscreen) d.requestFullscreen({ navigationUI:'hide' }).catch(() => {}); else if(d.webkitRequestFullscreen) d.webkitRequestFullscreen(); } }catch(e){}
  }
  function open(){
    goFull();
    const el = ensureUI(); el.classList.add('show'); document.body.classList.add('edo-sampo-on');
    el.classList.toggle('sp-dev', !!DEV_GPS);   // 「🧪」は検証用メニューから開いたときだけ（本番の散歩モードでは出しません）
    if(!DEV_GPS && TEST_TAP){ TEST_TAP = false; el.querySelector('.sp-test')?.classList.remove('on'); }
    quickPos();
    buildMap();
    setTimeout(() => { try{ MAP && MAP.resize(); }catch(e){} }, 60);
    // 【v1.8.1】3Dの地図（maplibre）は、さんぽを開いたときに読みこみます（トップページでは読みこみません）
    if(!window.maplibregl && window.EdoLib){
      EdoLib.load('maplibre').then(() => {
        if(!document.body.classList.contains('edo-sampo-on') || MAP) return;
        buildMap(); try{ MAP && MAP.resize(); }catch(e){}
        if(POS){ placeMe(); center(false); }
        if(COURSE) drawCourse(false);
        paintRoute(); paintHere(true); resetPet();
      }).catch(e => console.warn('[sampo] maplibre', e));
    }
    paintStat(); paintPanel();
    if(POS){ placeMe(); center(false); }
    startWatch();
    if(COURSE) drawCourse(false);
    paintRoute(); SM_AT = null;
    paintHead(); paintFoot(); paintTitle(); paintHere(true); resetPet(); keepAwake(true);
    g('edo-sampo-back')?.classList.remove('show'); document.body.classList.remove('edo-sampo-paused');
    sbgmEnter();
    sampoFortune();
  }
  // 【ver1.7.0】その日はじめて散歩を開いたとき、散歩用の「今日の占い」を出します（1日1回。双六の占いとは別）
  //   地図が出て ほかの画面が出ていないときに。ラッキーアイテムは 記念の品（双六のラッキーアイテムは 双六の占いで）
  let SP_FT_TM = null;
  const SP_FT_SEEN = 'edogawa_sampo_fortune_seen_v1';   // 散歩の占い（双六の占いとは別に 1日1回）
  function sampoFortune(){
    clearTimeout(SP_FT_TM);
    let tries = 0;
    const tick = () => {
      try{
        if(!document.body.classList.contains('edo-sampo-on') || ld(SP_FT_SEEN, '') === ymdLocal(new Date())) return;
        const busy = document.querySelector('#edo-fortune.show, #edo-mini-common.show, #edo-sampo-stamp.show, #edo-sampo-book.show, #edo-update-notice.show, #edo-theme-modal.show, #edo-sampo-menu.show, #edo-sp-unlock.show');
        if(!busy && MAP && app.openFortune){ sv(SP_FT_SEEN, ymdLocal(new Date())); app.openFortune(true); return; }
      }catch(e){ return; }
      if(++tries < 40) SP_FT_TM = setTimeout(tick, 700);
    };
    SP_FT_TM = setTimeout(tick, 1200);
  }
  function close(){
    clearTimeout(SP_FT_TM);
    sbgmLeave();
    try{ mpLeave(); MP.want = null; }catch(e){}
    const el = g('edo-sampo'); if(el) el.classList.remove('show');
    document.body.classList.remove('edo-sampo-on'); stopWatch(); keepAwake(false); hideInfo();
    g('edo-sampo-back')?.classList.remove('show'); document.body.classList.remove('edo-sampo-paused'); g('edo-sampo-menu')?.classList.remove('show'); closePost(); hideEventDetail(); hideFacDetail();
    ['edo-sampo-stamp', 'edo-sampo-book'].forEach(id => g(id)?.classList.remove('show'));
    // 開く前が全画面でなければ、全画面を終わります
    try{ if(!FS_BEFORE && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }catch(e){}
  }
  app.openSampoRally = open;

  // ---------- 検証用メニュー（管理）にボタンを追加 ----------
  function addDevBtn(){
    const m = g('edo-dev-menu-modal'); if(!m) return;
    const box = m.querySelector('.edo-dev-box'); if(!box || box.querySelector('#edo-dev-sampo')) return;
    const ttl = box.querySelector('.edo-dev-ttl'); if(!ttl || !/検証用メニュー/.test(ttl.textContent)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'edo-dev-btn'; b.id = 'edo-dev-sampo';
    b.innerHTML = '👣 江戸川さんぽスタンプラリー<span class="sub">現在地から歩いてスタンプを集めます（検証中・本番前）</span>';
    b.onclick = () => { m.classList.remove('show'); DEV_GPS = true; DEV_ANCHOR = null; DEV_TOLD = false; open(); };
    ttl.insertAdjacentElement('afterend', b);
    const r = document.createElement('button'); r.type = 'button'; r.className = 'edo-dev-btn'; r.id = 'edo-dev-taprank';
    r.innerHTML = '📊 施設タップランキング<span class="sub">地図の施設アイコンがタップされた回数（多い順）・レビュー数</span>';
    r.onclick = () => { m.classList.remove('show'); openTapRanking(); };
    b.insertAdjacentElement('afterend', r);
    const mpb = document.createElement('button'); mpb.type = 'button'; mpb.className = 'edo-dev-btn'; mpb.id = 'edo-dev-sampo-mp';
    mpb.innerHTML = '👥 マルチプレイ散歩モード<span class="sub">歩いている人がいれば飛び入り参加・いなければホストとして始めます（検証中）</span>';
    mpb.onclick = () => { m.classList.remove('show'); DEV_GPS = true; DEV_ANCHOR = null; DEV_TOLD = false; mpStart(); };
    b.insertAdjacentElement('afterend', mpb);
  }
  new MutationObserver(() => { try{ addDevBtn(); }catch(e){} }).observe(document.body, { childList:true, subtree:true });

  // 【ver1.7.0】ページを読みなおしたら、コース選びから（歩いていたコースはスタンプ帳に残します）
  if(COURSE){ try{ saveBook(); }catch(e){} COURSE = null; saveCourse(); }

  // ---------- 【ver1.7.0】今日の日時（日本時間・24時間）：双六の地図・散歩の地図の左上（地図の出典の下） ----------
  const CLOCK_FMT = (() => { try{ return new Intl.DateTimeFormat('ja-JP', { timeZone:'Asia/Tokyo', hour:'2-digit', minute:'2-digit', month:'numeric', day:'numeric', weekday:'short', hourCycle:'h23' }); }catch(e){ return null; } })();
  function clockText(d){
    d = d || new Date();
    let o = {};
    try{ CLOCK_FMT.formatToParts(d).forEach(x => { o[x.type] = x.value; }); }catch(e){ const j = new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000); o = { hour:String(j.getHours()).padStart(2, '0'), minute:String(j.getMinutes()).padStart(2, '0'), month:j.getMonth() + 1, day:j.getDate(), weekday:WD[j.getDay()] }; }
    return String(o.hour).padStart(2, '0') + ':' + o.minute + '\u2002' + o.month + '/' + o.day + '(' + String(o.weekday).replace(/曜.*$/, '') + ')';
  }
  function paintClock(){
    let gc = g('edo-clock-game');
    if(!gc){ gc = document.createElement('div'); gc.id = 'edo-clock-game'; gc.className = 'edo-clock'; gc.setAttribute('data-edo-norc', '1'); document.body.appendChild(gc); }
    const lob = g('lobby-screen');
    const inGame = !!(lob && lob.classList.contains('hidden'));
    gc.style.display = inGame ? '' : 'none';
    const t = clockText(), m = /^(.*)(\(.\))$/.exec(t);
    const h = m ? esc(m[1]) + '<small>' + esc(m[2]) + '</small>' : esc(t);   // （曜日）は小さめ
    document.querySelectorAll('.edo-clock').forEach(e => { if(e.innerHTML !== h) e.innerHTML = h; });
  }
  setInterval(paintClock, 1000);
  setTimeout(paintClock, 300);


  // ---------- 【ver1.7.0】マルチプレイ散歩モード（検証中：管理 → 検証用メニュー） ----------
  //   ・ホスト：コースを決めると、マルチプレイ散歩のホストになります（ヘッダーの「シェア」で、この散歩に参加できるURL）
  //   ・参加：検証用メニューで歩いている人がいれば一覧から飛び入り参加（何人でも）。ホストと同じコースを歩きます
  //   ・歩きゲージは、参加している人のアイコン（自分がいちばん前、そのあとは参加した順）。「トークを送信」でメッセージ（双六と同じ）
  //   ・CPUはいません。通信は Supabase の Realtime（双六のマルチプレイの中継と同じしくみ）
  //   【ver1.8.0】ひとりで歩いている人は、だれでも自動でホスト（参加の受付）になります。参加したい人はトップページの「みんなでマルチプレイ」から。
  //   ホストの画面に「参加希望」の確認が出て、OKすると参加できます（双六のマルチプレイと同じ。人数の制限はありません）。
  //   散歩の部屋のチャンネル名には、OKされた人だけに伝える合言葉（key）を付けます（OK前の人には、コース・現在地は届きません）
  const MP = { want:null, role:null, room:null, key:null, ch:null, lobby:null, req:null, auto:false, askQ:[], asking:false, okAt:new Map(), autoFailAt:0, members:new Map(), beatT:0, beatN:0, joinedAt:0, hostUid:null, uid:'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4) };
  const mpSleep = ms => new Promise(r => setTimeout(r, ms));
  const mpOn = () => MP.role === 'host' || MP.role === 'guest';
  const mpWith = () => mpOn() && MP.members.size > 1;   // ほかの人といっしょに歩いているとき（ひとりで受付中のときは、ふだんの表示）
  function mpMe(){
    let av = '🙂', name = 'プレーヤー';
    try{ const p = app._userProfile || (app.getUserProfile && app.getUserProfile()) || {}; av = p.avatar || app.selectedAvatar || av; name = p.nickname || name; }catch(e){}
    try{ const pr = JSON.parse(localStorage.getItem('edogawa_sugoroku_profile_v1') || '{}') || {}; if(name === 'プレーヤー' && pr.nickname) name = pr.nickname; }catch(e){}
    av = String(av || '🙂'); if(av.length > 60000) av = '🙂';   // 大きすぎる写真は送りません
    return { uid:MP.uid, name:String(name).slice(0, 12), av };
  }
  async function rtClient(){
    if(window.__EDOGAWA_SP_RT === 'fake') return 'fake';
    try{
      const r = app.checkVisitedSupabase ? await Promise.race([app.checkVisitedSupabase(), mpSleep(6000).then(() => null)]) : null;
      if(r && r.ok && app.visitedSupabase && app.visitedSupabase.channel) return app.visitedSupabase;
    }catch(e){}
    return null;
  }
  async function rtChannel(name, onMsg){
    const cl = await rtClient(); if(!cl) return null;
    if(cl === 'fake'){   // テスト用（同じブラウザのタブどうし）
      const bc = new BroadcastChannel(name); bc.onmessage = ev => { try{ onMsg(ev.data); }catch(e){} };
      return { ready:Promise.resolve(true), send:p => { try{ bc.postMessage(p); }catch(e){} }, leave:() => { try{ bc.close(); }catch(e){} } };
    }
    const ch = cl.channel(name, { config:{ broadcast:{ self:false, ack:false } } });
    ch.on('broadcast', { event:'m' }, msg => { try{ onMsg(msg && msg.payload); }catch(e){} });
    const ready = new Promise(res => { let ok = false; const t = setTimeout(() => res(false), 8000); ch.subscribe(st => { if(st === 'SUBSCRIBED' && !ok){ ok = true; clearTimeout(t); res(true); } else if((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && !ok){ clearTimeout(t); res(false); } }); });
    return { ready, send:p => { try{ ch.send({ type:'broadcast', event:'m', payload:p }); }catch(e){} }, leave:() => { try{ cl.removeChannel(ch); }catch(e){} } };
  }
  const roomCh = (room, key) => 'edo-sampo-r-' + room + (key ? '-' + key : '');
  const MP_ASK_MS = 10000, MP_OK_KEEP = 30 * 60 * 1000, MP_JOIN_MS = 60000;
  const mpJoinMs = () => +window.__EDOGAWA_SP_JOIN_MS || MP_JOIN_MS;   // テストでは短く
  // 歩いている人（ホスト）をさがします
  async function mpRooms(ms){
    const found = new Map();
    const L = await rtChannel('edo-sampo-lobby', m => { if(m && m.t === 'room' && m.room && Date.now() - (m.at || 0) < 30000) found.set(m.room, m); });
    if(!L) return null;
    await L.ready; L.send({ t:'who' }); await mpSleep(ms || 2500); L.leave();
    return [...found.values()].filter(r => r.room !== MP.room).sort((a, b) => b.at - a.at);
  }
  function mpCourse(){
    const c = COURSE;
    return { dest:c.dest, mode:c.mode, free:!!c.free, order:c.order, km:c.km, len:c.len, road:c.road, line:c.line, start:c.start, event:c.event || null, pickN:c.pickN,
      cps:c.cps.map(x => { const o = Object.assign({}, x); delete o.got; delete o.no; delete o.walkedAt; return o; }) };
  }
  const mpPub = x => ({ uid:x.uid, name:x.name, av:x.av, pc:x.pc || 0, joinedAt:x.joinedAt || 0 });
  const mpConfirm = () => ask('マルチプレイ散歩', 'いっしょに歩いている人の画面に、あなたのニックネーム・アイコン・進み具合と、歩いているあいだの現在地が表示されます（散歩を終えると表示されなくなります）。知らない人と会う約束はしないでください。', 'はじめる', 'やめる');
  async function mpStart(){
    if(!(await mpConfirm())) return;
    spWait('参加できる散歩をさがしています', 'しばらくお待ちください…', 2600);
    const rooms = await mpRooms(2500);
    spWaitHide();
    if(rooms === null){ snack('⚠️', 'マルチプレイの通信ができませんでした。通信の状態をご確認ください', 4200); return; }
    SPL.rooms = rooms; SPL.at = Date.now(); try{ spLobbyPaint(); }catch(e){}
    if(!rooms.length){ snack('👥', 'いま参加できる散歩はありません。散歩を始めると、ほかの人があなたの散歩に参加できるようになります', 4600); return; }
    let m = g('edo-sp-rooms');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sp-rooms'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); }
    const mode = r => { const x = MODES.find(y => y.k === r.mode); return x ? x.ic + ' ' + x.name : '👣 散歩'; };
    m.innerHTML = '<div class="spr-box"><div class="spr-h">👥 マルチプレイ散歩</div><div class="spr-s">いま歩いている人の散歩に、飛び入りで参加できます</div><div class="spr-list">' +
      rooms.map((r, i) => '<button type="button" class="spr-row" data-i="' + i + '"><b>' + esc(r.host || 'ホスト') + 'さんの散歩 <small>' + esc(r.room) + '</small></b><span>' + mode(r) + '</span><span>' + (r.n || 1) + '人で歩いています</span></button>').join('') +
      '</div><div class="spr-s" style="margin:10px 0 0">参加をお願いすると、ホストの人の画面に確認が出ます。OKされると参加できます</div><div class="spr-btns"><button type="button" class="spr-x">キャンセル</button></div></div>';
    m.classList.add('show');
    m.querySelectorAll('.spr-row').forEach(b => b.onclick = () => { m.classList.remove('show'); const r = rooms[+b.dataset.i]; mpJoin(r.room, r.host); });
    m.querySelector('.spr-x').onclick = () => m.classList.remove('show');
  }
  function mpAsHost(){
    MP.want = 'host';
    open();
    setTimeout(() => snack('👥', 'コースを決めると、マルチプレイ散歩のホストになります', 4200), 900);
  }
  const mpKey = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8);
  function mpLobbyMsg(m){
    if(!m || MP.role !== 'host') return;
    if(m.t === 'who') mpBeacon();
    else if(m.t === 'req' && String(m.room) === MP.room && m.uid && m.uid !== MP.uid) mpAskPush(m);
  }
  async function mpHost(auto){
    if(MP.role || !COURSE) return;
    MP.role = 'host'; MP.auto = !!auto; MP.room = String(Math.floor(1000 + Math.random() * 9000)); MP.key = mpKey(); MP.joinedAt = Date.now(); MP.hostUid = MP.uid;
    MP.askQ = []; MP.asking = false;
    MP.members.clear(); MP.members.set(MP.uid, Object.assign(mpMe(), { pc:MY_PC, joinedAt:MP.joinedAt, seen:Date.now() }));
    const room = MP.room;
    const ch = await rtChannel(roomCh(MP.room, MP.key), mpOnMsg);
    const lobby = ch ? await rtChannel('edo-sampo-lobby', mpLobbyMsg) : null;
    if(MP.role !== 'host' || MP.room !== room){ ch && ch.leave(); lobby && lobby.leave(); return; }   // 待っているあいだに終えたとき
    MP.ch = ch; MP.lobby = lobby;
    if(!MP.ch || !MP.lobby){ MP.ch && MP.ch.leave(); MP.lobby && MP.lobby.leave(); MP.ch = MP.lobby = null; MP.role = null; MP.room = null; MP.autoFailAt = Date.now(); if(!auto) snack('⚠️', 'マルチプレイの通信ができませんでした。ひとりで歩けます', 4200); return; }
    await MP.ch.ready; await MP.lobby.ready;
    mpBeacon(); mpBeat(); paintMp();
    if(!auto) snack('👥', 'マルチプレイ散歩 <b>' + MP.room + '</b> を始めました。シェアボタンで友だちをさそえます', 4600);
  }
  // ひとりで歩いているときは、自動でホスト（参加の受付）に
  function mpAutoHost(){
    if(MP.role || !COURSE || PREVIEW() || !spRelease()) return;
    if(!g('edo-sampo')?.classList.contains('show')) return;
    if(Date.now() - MP.autoFailAt < 60000) return;
    mpHost(MP.want !== 'host');
  }
  setInterval(() => { try{ mpAutoHost(); }catch(e){} }, 3000);
  // 参加希望の確認（ホストの画面の上に。10秒で答えが無ければNG）
  function mpAskPush(m){
    const uid = String(m.uid);
    if(MP.members.has(uid) || (MP.okAt.get(uid) && Date.now() - MP.okAt.get(uid) < MP_OK_KEEP)){ mpAnswer(m, true); return; }   // 一度OKした人（つなぎ直し）はそのまま
    if(MP.askQ.some(x => x.uid === uid) || (MP.asking && MP.asking.uid === uid)) return;
    MP.askQ.push({ uid, name:String(m.name || 'プレーヤー').slice(0, 12), av:m.av || '🙂' });
    mpAskNext();
  }
  function mpAnswer(m, ok){
    if(!MP.lobby || MP.role !== 'host') return;
    if(ok){ MP.okAt.set(String(m.uid), Date.now()); MP.lobby.send({ t:'ok', to:m.uid, room:MP.room, key:MP.key, uid:MP.uid }); }
    else MP.lobby.send({ t:'ng', to:m.uid, room:MP.room, uid:MP.uid });
  }
  function mpAskNext(){
    if(MP.asking || MP.role !== 'host') return;
    if(document.hidden) return;   // 画面を見ていないときは、見たときに確認します
    const it = MP.askQ.shift(); if(!it) return;
    MP.asking = it;
    let el = g('edo-sp-join-ask');
    if(!el){ el = document.createElement('div'); el.id = 'edo-sp-join-ask'; el.setAttribute('data-edo-norc', '1'); document.body.appendChild(el); }
    el.innerHTML = '<div class="ja-box"><div class="ja-row"><div class="ja-av">' + mpAv(it.av) + '</div><div class="ja-t">この散歩に<strong>' + esc(it.name) + '</strong>さんが参加希望しています' +
      '<small>OKすると、いっしょに歩く人どうしで ニックネーム・アイコン・進み具合・現在地が表示されます</small></div></div>' +
      '<div class="ja-bar"><i style="animation-duration:' + MP_ASK_MS + 'ms"></i></div><div class="ja-btns"><button type="button" class="ja-ng">NGする</button><button type="button" class="ja-ok">OKする</button></div></div>';
    el.classList.add('show');
    let done = false;
    const fin = ok => { if(done) return; done = true; clearTimeout(tm); el.classList.remove('show'); el.innerHTML = ''; MP.asking = false; try{ mpAnswer(it, ok); }catch(e){} setTimeout(mpAskNext, 300); };
    const tm = setTimeout(() => fin(false), MP_ASK_MS);
    el.querySelector('.ja-ok').onclick = ev => { ev.stopPropagation(); fin(true); };
    el.querySelector('.ja-ng').onclick = ev => { ev.stopPropagation(); fin(false); };
  }
  document.addEventListener('visibilitychange', () => { if(!document.hidden) try{ mpAskNext(); }catch(e){} });
  function mpAskClear(){
    MP.askQ = []; MP.asking = false;
    const el = g('edo-sp-join-ask'); if(el){ el.classList.remove('show'); el.innerHTML = ''; }
  }
  function mpBeacon(){
    if(MP.role !== 'host' || !MP.lobby || !COURSE || PREVIEW()) return;
    MP.lobby.send({ t:'room', room:MP.room, host:mpMe().name, mode:COURSE.mode, n:MP.members.size, at:Date.now() });   // 目的地・現在地は、OKされた人にだけ
  }
  function mpJoin(room, hostName){
    mpLeave(true);
    MP.role = 'joining'; MP.room = String(room); MP.key = null; MP.members.clear();
    const title = (hostName ? hostName + 'さんの' : '') + '散歩 ' + MP.room + ' に参加をお願いしています';
    MP.onWelcome = m => { clearInterval(MP.helloT); spWaitHide(); if(MP.req){ const L = MP.req; MP.req = null; setTimeout(() => L.leave(), 300); } mpBecomeGuest(m); };
    // ホストのOK：合言葉つきの散歩の部屋につないで、コースを受け取ります
    const onLobby = async m => {
      if(!m || m.to !== MP.uid || String(m.room) !== MP.room || MP.role !== 'joining') return;
      if(m.t === 'ng'){
        clearInterval(MP.reqT); spWaitHide(); mpLeave(true);
        snack('👥', (hostName ? '<strong>' + esc(hostName) + '</strong>さんの' : '') + '散歩には参加できませんでした', 4200); return;
      }
      if(m.t !== 'ok' || !m.key || MP.key) return;
      clearInterval(MP.reqT); MP.key = String(m.key);
      spWait(title, 'OKされました。ホストの人の画面につないでいます…', 10000, () => run(), () => mpLeave(true));
      const ch = await rtChannel(roomCh(MP.room, MP.key), mpOnMsg);
      if(!ch || MP.role !== 'joining'){ ch && ch.leave(); if(MP.role === 'joining'){ spWaitHide(); mpLeave(true); snack('⚠️', 'マルチプレイの通信ができませんでした', 4200); } return; }
      MP.ch = ch; await MP.ch.ready;
      const hello = Object.assign({ t:'hello' }, mpMe()); let n = 0;
      clearInterval(MP.helloT); MP.ch.send(hello);
      MP.helloT = setInterval(() => { if(MP.role !== 'joining' || ++n > 4){ clearInterval(MP.helloT); return; } MP.ch && MP.ch.send(hello); }, 2000);
    };
    const run = async () => {
      if(MP.role !== 'joining') return;
      if(MP.key){ MP.key = null; if(MP.ch){ const c = MP.ch; MP.ch = null; c.leave(); } }
      spWait(title, 'ホストの人の画面に「参加希望」の確認が出ます。<br>OKされると、ホストの人と同じコースが出ます', mpJoinMs(), () => run(), () => mpLeave(true));
      if(!MP.req){ const L = await rtChannel('edo-sampo-lobby', onLobby); if(MP.role !== 'joining'){ L && L.leave(); return; } if(!L){ spWaitHide(); MP.role = null; snack('⚠️', 'マルチプレイの通信ができませんでした', 4200); return; } MP.req = L; await L.ready; }
      if(MP.role !== 'joining') return;
      const req = Object.assign({ t:'req', room:MP.room }, mpMe()); const t0 = Date.now();
      clearInterval(MP.reqT); MP.req.send(req);
      MP.reqT = setInterval(() => { if(MP.role !== 'joining' || MP.key || Date.now() - t0 > mpJoinMs()){ clearInterval(MP.reqT); return; } MP.req && MP.req.send(req); }, 3000);
    };
    run();
  }
  function mpBecomeGuest(m){
    if(MP.role !== 'joining') return;
    MP.role = 'guest'; MP.hostUid = m.uid; MP.joinedAt = m.joinedAt || Date.now();
    MP.members.clear(); (m.members || []).forEach(x => { if(x && x.uid) MP.members.set(x.uid, Object.assign({}, x, { seen:Date.now() })); });
    MP.members.set(MP.uid, Object.assign(mpMe(), { pc:0, joinedAt:MP.joinedAt, seen:Date.now() }));
    if(!g('edo-sampo')?.classList.contains('show')) open();
    g('edo-sampo-menu')?.classList.remove('show');
    const c = m.course || {};
    CUR_MODE = MODES.find(x => x.k === c.mode) || (c.free ? MODES.find(x => x.free) : MODES[0]);
    COURSE = Object.assign({}, c, { id:'c' + Date.now(), preview:true, pet:!!PET.has, picks:0, at:Date.now(), walked:0, mp:MP.room,
      cps:(c.cps || []).map(x => Object.assign({}, x, { got:0, angle:angle0() })) });
    showPreview(); mpBeat(); paintMp();
    snack('👥', 'マルチプレイ散歩 <b>' + MP.room + '</b> に参加しました。「決定」で歩きはじめます', 4600);
  }
  function mpOnMsg(m){
    if(!m || !m.t || m.uid === MP.uid) return;
    if(m.t === 'hello' && MP.role === 'host'){
      const ja = Date.now(), had = MP.members.has(m.uid);
      if(!had && !MP.okAt.has(String(m.uid))) return;   // OKしていない人は入れません
      MP.members.set(m.uid, { uid:m.uid, name:String(m.name || 'プレーヤー').slice(0, 12), av:m.av || '🙂', pc:0, joinedAt:(MP.members.get(m.uid) || {}).joinedAt || ja, seen:ja });
      MP.ch.send({ t:'welcome', to:m.uid, uid:MP.uid, joinedAt:MP.members.get(m.uid).joinedAt, course:mpCourse(), members:[...MP.members.values()].map(mpPub) });
      MP.ch.send({ t:'roster', uid:MP.uid, members:[...MP.members.values()].map(mpPub) });
      if(!had) snack('👥', '<strong>' + esc(m.name || 'プレーヤー') + '</strong>さんがマルチプレイ散歩に参加しました');
      paintMp(); mpBeacon(); return;
    }
    if(m.t === 'welcome'){ if(m.to === MP.uid && MP.role === 'joining' && MP.onWelcome) MP.onWelcome(m); return; }
    if(!mpOn()) return;
    if(m.t === 'st'){
      const o = MP.members.get(m.uid), first = !o;
      MP.members.set(m.uid, Object.assign(o || {}, { uid:m.uid, name:m.name || (o && o.name) || 'プレーヤー', av:m.av || (o && o.av) || '🙂', pc:Math.max(0, Math.min(100, +m.pc || 0)), joinedAt:m.joinedAt || (o && o.joinedAt) || Date.now(), seen:Date.now(),
        lat:isFinite(m.lat) && m.lat !== null ? +m.lat : null, lng:isFinite(m.lng) && m.lng !== null ? +m.lng : null }));
      if(m.host && m.uid !== MP.hostUid && MP.role === 'guest') MP.hostUid = m.uid;
      if(first && MP.role === 'guest') snack('👥', '<strong>' + esc(m.name || 'プレーヤー') + '</strong>さんが参加しています');
      paintMp(); return;
    }
    if(m.t === 'roster' && MP.role === 'guest'){
      (m.members || []).forEach(x => { if(!x || !x.uid || x.uid === MP.uid) return; const o = MP.members.get(x.uid); if(!o) snack('👥', '<strong>' + esc(x.name || 'プレーヤー') + '</strong>さんがマルチプレイ散歩に参加しました'); MP.members.set(x.uid, Object.assign(o || {}, x, { seen:Date.now() })); });
      paintMp(); return;
    }
    if(m.t === 'bye'){
      const o = MP.members.get(m.uid); MP.members.delete(m.uid);
      if(o) snack('👥', '<strong>' + esc(o.name) + '</strong>さんが散歩を終えました');
      if(m.uid === MP.hostUid) mpNewHost();
      paintMp(); if(MP.role === 'host') mpBeacon(); return;
    }
    if(m.t === 'host'){   // ホストを引き継いだ人のお知らせ
      if(m.uid !== MP.hostUid){ MP.hostUid = m.uid; if(MP.role === 'host') MP.role = 'guest'; }
      return;
    }
    if(m.t === 'talk'){ talkIn(m); return; }
  }
  // ホストが抜けたら：残った人のうち、いちばん先に参加した人がホストを引き継ぎます（みんな同じ人を選びます）
  function mpNewHost(){
    if(!mpOn()) return;
    const next = [...MP.members.values()].filter(x => x.uid !== MP.hostUid).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0) || String(a.uid).localeCompare(String(b.uid)))[0];
    if(!next) return;
    MP.hostUid = next.uid;
    if(next.uid === MP.uid){
      MP.role = 'host';
      MP.members.forEach((x, uid) => MP.okAt.set(String(uid), Date.now()));   // いっしょに歩いている人は、OKずみ
      rtChannel('edo-sampo-lobby', mpLobbyMsg).then(L => { if(MP.role !== 'host'){ L && L.leave(); return; } MP.lobby = L; if(L) L.ready.then(() => mpBeacon()); });
      MP.ch.send({ t:'host', uid:MP.uid });
      MP.ch.send({ t:'roster', uid:MP.uid, members:[...MP.members.values()].map(mpPub) });
      snack('👥', 'ホストが散歩を終えたので、<b>あなたがホスト</b>を引き継ぎました。シェアボタンで友だちをさそえます', 4600);
    }else snack('👥', 'ホストが散歩を終えたので、<strong>' + esc(next.name) + '</strong>さんがホストを引き継ぎました', 4200);
    paintMp();
  }
  // 地図：いっしょに歩いている人のアイコン（名前つき）
  const MP_MARKS = new Map();
  function mpMarks(){
    const on = mpOn() && MAP && window.maplibregl;
    const keep = new Set();
    if(on) MP.members.forEach((x, uid) => {
      if(uid === MP.uid || x.lat == null || x.lng == null) return;
      keep.add(uid);
      let mk = MP_MARKS.get(uid);
      if(!mk){
        const d = document.createElement('div'); d.className = 'sp-mpm';
        d.innerHTML = '<span class="av"></span><span class="nm"></span>';
        ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(k => d.addEventListener(k, ev => ev.stopPropagation()));
        mk = new maplibregl.Marker({ element:d, anchor:'bottom' }).setLngLat([x.lng, x.lat]).addTo(MAP); MP_MARKS.set(uid, mk);
      }
      const el = mk.getElement();
      const av = el.querySelector('.av'); if(av.__v !== x.av){ av.__v = x.av; av.innerHTML = mpAv(x.av); }
      const nm = el.querySelector('.nm'); const t = x.name + (uid === MP.hostUid ? '（ホスト）' : ''); if(nm.textContent !== t) nm.textContent = t;
      mk.setLngLat([x.lng, x.lat]);
    });
    MP_MARKS.forEach((mk, uid) => { if(!keep.has(uid)){ try{ mk.remove(); }catch(e){} MP_MARKS.delete(uid); } });
  }
  function mpSendSt(withAv){
    if(!mpOn() || !MP.ch) return;
    const me = mpMe(); const self = MP.members.get(MP.uid); if(self){ self.pc = MY_PC; self.name = me.name; self.av = me.av; self.seen = Date.now(); }
    const at = POS && COURSE && !PREVIEW() ? { lat:Math.round(POS.lat * 1e5) / 1e5, lng:Math.round(POS.lng * 1e5) / 1e5 } : null;   // 地図に出す位置（歩いているあいだだけ）
    MP.ch.send({ t:'st', uid:MP.uid, name:me.name, av:withAv ? me.av : undefined, pc:Math.round(MY_PC * 10) / 10, joinedAt:MP.joinedAt, lat:at ? at.lat : null, lng:at ? at.lng : null, host:MP.role === 'host' });
  }
  function mpBeat(){
    clearInterval(MP.beatT); MP.beatN = 0;
    mpSendSt(true);
    MP.beatT = setInterval(() => {
      if(!mpOn()){ clearInterval(MP.beatT); return; }
      MP.beatN++;
      mpSendSt(MP.beatN % 5 === 0);
      if(MP.role === 'host'){ if(MP.beatN % 2 === 0) MP.ch.send({ t:'roster', uid:MP.uid, members:[...MP.members.values()].map(mpPub) }); mpBeacon(); }
      // 30秒、通信の無い人は外します
      const now = Date.now(); let gone = false;
      let hostGone = false;
      MP.members.forEach((x, uid) => { if(uid !== MP.uid && now - (x.seen || 0) > 30000){ MP.members.delete(uid); gone = true; if(uid === MP.hostUid) hostGone = true; } });
      if(hostGone) mpNewHost();
      if(gone) paintMp();
    }, 4000);
  }
  function mpLeave(silent){
    clearInterval(MP.beatT); clearInterval(MP.helloT); clearInterval(MP.reqT); mpAskClear();
    if(MP.req){ const L = MP.req; MP.req = null; setTimeout(() => L.leave(), 300); }
    if(MP.ch){ try{ if(mpOn()) MP.ch.send({ t:'bye', uid:MP.uid }); }catch(e){} const ch = MP.ch; setTimeout(() => ch.leave(), 300); }
    if(MP.lobby){ const L = MP.lobby; setTimeout(() => L.leave(), 300); }
    const was = mpOn();
    MP.ch = null; MP.lobby = null; MP.role = null; MP.room = null; MP.key = null; MP.auto = false; MP.hostUid = null; MP.members.clear(); MP.onWelcome = null;
    spWaitHide(); talkClose();
    if(was && !silent) snack('👥', 'マルチプレイ散歩を終えました');
    paintMp();
  }
  function mpShare(){
    const sb = app.__edoShortBase && app.__edoShortBase();   // 【v1.8.1】短いURL（/s/?m=番号）
    const url = sb ? sb + '?m=' + MP.room : location.origin + location.pathname + '?sampo=' + MP.room;
    const text = '江戸川さんぽスタンプラリーを、いっしょに歩こう！👣 散歩 ' + MP.room + (COURSE ? '（目的地：' + COURSE.dest + '）' : '') + 'に参加できます。';
    try{ if(navigator.share){ navigator.share({ title:'江戸川さんぽスタンプラリー（マルチプレイ）', text, url }).catch(() => {}); return; } }catch(e){}
    try{ navigator.clipboard.writeText(text + '\n' + url); toast('🔗 参加用のURLをコピーしました。LINEなどに貼りつけて送ってください', 3600); }catch(e){ toast('🔗 ' + url, 5000); }
  }
  // 参加用のURL（?sampo=番号）で開いたら、その散歩に参加します
  (function urlJoin(){
    let room = ''; try{ const m = /[?&]sampo=(\d{4})/.exec(location.search); if(m) room = m[1]; }catch(e){}
    if(!room) return;
    try{ history.replaceState(null, '', location.pathname); }catch(e){}
    let n = 0; const t = setInterval(() => {
      const lob = g('lobby-screen'); const setup = g('edogawa-user-setup');
      if(++n > 60){ clearInterval(t); return; }
      if(!lob || setup && setup.classList.contains('show')) return;
      clearInterval(t); setTimeout(async () => { if(await mpConfirm()) mpJoin(room, ''); }, 800);
    }, 500);
  })();
  // 歩きゲージ：参加している人のアイコン（自分がいちばん前、そのあとは参加した順に前から）
  function mpAv(v){ try{ if(app.avatarMarkup) return app.avatarMarkup(v, 'sp-av-img'); }catch(e){} return esc(v || '🙂'); }
  function mpGauge(el){
    el = el || g('edo-sampo-foot'); if(!el) return;
    const bar = el.querySelector('.sf-bar'); if(!bar) return;
    let box = bar.querySelector('.sf-pls');
    const on = mpWith() && !PREVIEW();
    el.classList.toggle('sp-mp', on);
    if(!on){ if(box) box.remove(); return; }
    if(!box){ box = document.createElement('div'); box.className = 'sf-pls'; bar.appendChild(box); }
    const self = MP.members.get(MP.uid); if(self) self.pc = MY_PC;
    const list = [...MP.members.values()].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    const others = list.filter(x => x.uid !== MP.uid);
    const sig = list.map(x => x.uid + ':' + (x.av || '').length).join('|');
    if(box.__sig !== sig){
      box.__sig = sig;
      box.innerHTML = list.map(x => '<span class="sf-pl' + (x.uid === MP.uid ? ' me' : '') + '" data-u="' + esc(x.uid) + '" title="' + esc(x.name) + '">' + mpAv(x.av) + '</span>').join('');
    }
    box.querySelectorAll('.sf-pl').forEach(sp => {
      const x = MP.members.get(sp.dataset.u); if(!x) return;
      const i = others.indexOf(x);
      sp.style.left = Math.max(0, Math.min(100, x.uid === MP.uid ? MY_PC : (x.pc || 0))) + '%';
      sp.style.zIndex = x.uid === MP.uid ? 60 : String(50 - Math.max(0, i));   // 自分がいちばん前、そのあとは参加した順
    });
  }
  function paintMp(){
    try{ mpGauge(); }catch(e){}
    try{ mpMarks(); }catch(e){}
    const st = document.querySelector('#edo-sampo .sd-st');
    if(st){ const t = mpWith() ? 'マルチ散歩中（' + MP.members.size + '人）' : MP.role === 'joining' ? '参加をお願いしています…' : (SP_TOP ? 'マイページ' : '現在散歩中です'); if(st.textContent !== t) st.textContent = t; st.classList.toggle('edo-my-label', t === 'マイページ'); }
    talkPaint();
  }
  setInterval(() => { if(mpOn()) paintMp(); }, 1500);

  // ---------- 参加をお願いしている画面（はじめの10秒はプログレスバーだけ → そのあと「もう一度探す」「キャンセル」） ----------
  function spWait(title, sub, ms, onRetry, onCancel){
    let el = g('edo-sp-wait');
    if(!el){ el = document.createElement('div'); el.id = 'edo-sp-wait'; el.setAttribute('data-edo-norc', '1'); document.body.appendChild(el); }
    clearTimeout(el.__t);
    el.innerHTML = '<div class="jw-box"><div class="jw-e">👥</div><div class="jw-t">' + esc(title) + '</div><div class="jw-s">' + sub + '</div>' +
      '<div class="jw-bar"><i style="animation-duration:' + ms + 'ms"></i></div>' +
      (onRetry ? '<div class="jw-row" hidden><button type="button" class="jw-b2">もう一度探す</button><button type="button" class="jw-b1">キャンセル</button></div>' : '') + '</div>';
    el.classList.add('show');
    if(onRetry){
      el.__t = setTimeout(() => { const bar = el.querySelector('.jw-bar'), row = el.querySelector('.jw-row'); if(bar) bar.remove(); if(row) row.hidden = false; }, ms);
      el.querySelector('.jw-b2').onclick = () => { try{ onRetry(); }catch(e){} };
      el.querySelector('.jw-b1').onclick = () => { spWaitHide(); try{ onCancel && onCancel(); }catch(e){} };
    }
  }
  function spWaitHide(){ const el = g('edo-sp-wait'); if(el){ clearTimeout(el.__t); el.classList.remove('show'); el.innerHTML = ''; } }

  // ---------- 「トークを送信」（双六のトークと同じ見た目・同じ動き。届くのは同じ散歩に参加している人） ----------
  // 【ver1.7.0】トークの履歴は、双六のマルチプレイのトークと1本にまとめます（同じ保存先 edogawa_talk_v1・同じ一覧）
  const TALK_OLD_KEY = 'edogawa_sampo_talk_v1';
  let TALK_UNREAD = 0, TALK_CLOSE_T = 0;
  const talkStore = () => window.__EDO_TALK || null;
  const talkAll = () => { const st = talkStore(); return st ? st.all() : []; };
  const talkHas = id => talkAll().some(x => x.id === id);
  const talkAdd = m => { const st = talkStore(); if(st) st.add(m); };
  // 前の版で散歩のトークだけ別に保存していた分は、1本の履歴に入れて消します
  (function talkMigrate(){
    const t = setInterval(() => {
      if(!talkStore()) return; clearInterval(t);
      try{ const old = JSON.parse(localStorage.getItem(TALK_OLD_KEY) || '[]'); if(Array.isArray(old) && old.length){ old.sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(m => { const o = Object.assign({}, m, { type:'talk' }); delete o.t; delete o.room; if(m.uid === MP.uid) o.mine = true; talkAdd(o); }); } localStorage.removeItem(TALK_OLD_KEY); }catch(e){}
    }, 500);
  })();
  const gameUid = () => { try{ return app._peer && app._peer.me ? app._peer.me() : ''; }catch(e){ return ''; } };
  const talkMine = m => m.mine === true || m.uid === MP.uid || (!!gameUid() && m.uid === gameUid());
  function talkCss(){
    if(g('edo-sp-talk-css')) return;
    const src = g('edogawa-v202-style'); if(!src) return;
    const st = document.createElement('style'); st.id = 'edo-sp-talk-css';
    st.textContent = src.textContent.replace(/#edo-talk-btn/g, '#edo-sp-talk-btn').replace(/#edo-talk(?![-\w])/g, '#edo-sp-talk');
    document.head.appendChild(st);
  }
  function talkEnsure(){
    const row = document.querySelector('#edo-sampo .sd-row1'); if(!row) return null;
    talkCss();
    let b = g('edo-sp-talk-btn');
    if(!b){ b = document.createElement('button'); b.id = 'edo-sp-talk-btn'; b.type = 'button'; b.innerHTML = '🗨️ トークを送信<span class="n">0</span>'; b.addEventListener('click', e => { e.stopPropagation(); talkIsOpen() ? talkClose() : talkOpen(); }); row.appendChild(b); }
    let t = g('edo-sp-talk');
    if(!t){
      t = document.createElement('div'); t.id = 'edo-sp-talk'; t.setAttribute('data-edo-norc', '1');
      t.innerHTML = '<div class="tk-head"><span>🗨️ トーク</span><button type="button" class="tk-x" aria-label="閉じる">✕</button></div><div class="tk-list"></div>' +
        '<div class="tk-in"><div class="tk-box"><input type="text" enterkeyhint="send" autocomplete="off" placeholder="メッセージを入力"><button type="button" class="tk-send" aria-label="送信">📨</button></div></div>';
      document.body.appendChild(t);
      const inp = t.querySelector('input'), sb = t.querySelector('.tk-send');
      inp.addEventListener('input', () => sb.classList.toggle('on', !!inp.value.trim()));
      inp.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.isComposing && e.keyCode !== 229){ e.preventDefault(); talkSend(); } });
      sb.addEventListener('click', e => { e.stopPropagation(); talkSend(); });
      t.querySelector('.tk-x').addEventListener('click', e => { e.stopPropagation(); talkClose(); });
      t.addEventListener('click', e => e.stopPropagation());
    }
    return b;
  }
  const talkIsOpen = () => { const t = g('edo-sp-talk'); return !!(t && t.classList.contains('show')); };
  const hhmm = t => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function talkRender(){
    const t = g('edo-sp-talk'); if(!t) return;
    const box = t.querySelector('.tk-list');
    const list = talkAll().slice().sort((a, b) => (a.at || 0) - (b.at || 0));
    if(!list.length){ box.innerHTML = '<div class="tk-empty">まだトークはありません。<br>同じ散歩（双六）に参加している人に届きます。</div>'; return; }
    let html = '', last = '';
    list.forEach(m => {
      const d = new Date(m.at), day = (d.getMonth() + 1) + '/' + d.getDate();
      if(day !== last){ html += '<div class="tk-sep"><span>' + esc(day) + '</span></div>'; last = day; }
      if(talkMine(m)) html += '<div class="tk-row me"><span class="tk-t">' + hhmm(m.at) + '</span><div class="tk-col"><div class="tk-b">' + esc(m.text) + '</div></div></div>';
      else html += '<div class="tk-row"><span class="tk-av">' + mpAv(m.av) + '</span><div class="tk-col"><span class="tk-name">' + esc(m.name) + '</span><div class="tk-b">' + esc(m.text) + '</div></div><span class="tk-t">' + hhmm(m.at) + '</span></div>';
    });
    box.innerHTML = html; box.scrollTop = box.scrollHeight;
  }
  function talkPlace(){
    const t = g('edo-sp-talk'), foot = g('edo-sampo-foot'); if(!t) return;
    const top0 = foot ? foot.getBoundingClientRect().top : innerHeight - 240;
    const vv = window.visualViewport, bottom = vv ? vv.height + vv.offsetTop : innerHeight;
    let top = Math.max(60, Math.min(top0, innerHeight - 230)), h = Math.max(220, innerHeight - top - 10);
    if(top + h > bottom - 10){ h = Math.max(160, Math.round(bottom - 10 - top)); if(top + h > bottom - 10) top = Math.max(8, Math.round(bottom - 10 - h)); }
    t.style.top = Math.round(top) + 'px'; t.style.height = Math.round(h) + 'px';
  }
  function talkOpen(){ talkEnsure(); const t = g('edo-sp-talk'); if(!t) return; clearTimeout(TALK_CLOSE_T); TALK_UNREAD = 0; talkRender(); talkPlace(); t.classList.add('show'); talkPaint(); }
  function talkClose(){ clearTimeout(TALK_CLOSE_T); const t = g('edo-sp-talk'); if(t){ t.classList.remove('show'); try{ t.querySelector('input').blur(); }catch(e){} } talkPaint(); }
  function talkSend(){
    const t = g('edo-sp-talk'); if(!t || !mpOn() || !MP.ch) return;
    const inp = t.querySelector('input'); const text = String(inp.value || '').replace(/\r?\n/g, ' ').trim(); if(!text) return;
    const me = mpMe();
    const m = { t:'talk', id:MP.uid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), uid:MP.uid, name:me.name, av:me.av.length > 3000 ? '🙂' : me.av, text:text.slice(0, 300), at:Date.now() };
    talkAdd({ type:'talk', id:m.id, uid:m.uid, name:m.name, av:m.av, text:m.text, at:m.at, mine:true }); talkRender();
    inp.value = ''; t.querySelector('.tk-send').classList.remove('on');
    MP.ch.send(m);
    clearTimeout(TALK_CLOSE_T); TALK_CLOSE_T = setTimeout(talkClose, 1000);
  }
  function talkIn(m){
    if(typeof m.text !== 'string' || !m.id || talkHas(String(m.id))) return;
    const o = MP.members.get(m.uid);
    talkAdd({ type:'talk', id:String(m.id), uid:String(m.uid || ''), name:String(o && o.name || m.name || 'プレーヤー').slice(0, 40), av:o && o.av || m.av || '🙂', text:String(m.text).slice(0, 300), at:Number(m.at) || Date.now() });
    if(talkIsOpen()) talkRender(); else TALK_UNREAD++;
    talkPaint();
  }
  function talkPaint(){
    const b = g('edo-sp-talk-btn') || (mpOn() ? talkEnsure() : null); if(!b) return;
    const on = mpOn() && MP.members.size > 1 && !PREVIEW();
    b.classList.toggle('show', on);
    if(!on && talkIsOpen()) talkClose();
    b.classList.toggle('unread', TALK_UNREAD > 0 && !talkIsOpen());
    const n = b.querySelector('.n'); if(n) n.textContent = TALK_UNREAD > 99 ? '99+' : String(TALK_UNREAD);
  }
  document.addEventListener('pointerdown', ev => { if(!talkIsOpen()) return; const t = ev.target; if(t && t.closest && (t.closest('#edo-sp-talk') || t.closest('#edo-sp-talk-btn'))) return; talkClose(); }, true);
  addEventListener('resize', () => { if(talkIsOpen()) talkPlace(); });

  // ---------- 【ver1.7.0】歩数を主なステータスに：トップページ（所持金の右に今日の距離・歩数、ゴールの右にスタンプ数）・双六の「あなたの番です」の枠（今日の歩数） ----------
  const fmtKm = m => (Math.floor(m / 100) / 10).toFixed(1) + 'km';
  const todaySteps = () => Math.round(todayM() / STEP_M);
  function paintWalkStats(){
    const panel = g('edogawa-account-panel');
    if(panel){
      const goals = panel.querySelector('.edo-account-goals');
      if(goals){
        const n = app.__edoSampoBadge ? app.__edoSampoBadge('stamp') : 0;
        let st = goals.querySelector('.edo-goal-stamp');
        if(n > 0){
          if(!st){ st = document.createElement('span'); st.className = 'edo-goal-word edo-goal-stamp'; const w = goals.querySelector('.edo-goal-word'); w ? w.insertAdjacentElement('afterend', st) : goals.appendChild(st); }
          const h = '（<span class="edo-goal-num">' + n.toLocaleString('ja-JP') + '</span>スタンプ）'; if(st.innerHTML !== h) st.innerHTML = h;   // 数字は「763」と同じ大きさ・色
        }else if(st) st.remove();
      }
      const money = panel.querySelector('.edo-account-money');
      if(money){
        // 1行で：所持金：￥31,696,731　今日 約2,735歩（「￥」「今日」「約」「歩」は「所持金：」と同じ大きさ、数字は所持金の数字と同じ大きさ）
        const val = money.querySelector('.edo-account-money-value');
        if(val && !val.querySelector('.edo-yen')){ const raw = val.textContent.trim(), neg = /^[￥¥]?\s*[-−]|^[-−]/.test(raw), tx = raw.replace(/^[-−￥¥\s]+/, ''); val.innerHTML = (neg ? '-' : '') + '<span class="edo-yen">￥</span>' + esc(tx); }   // マイナスは「-￥12,345」
        let w = money.querySelector('.edo-walk');
        if(!w){ w = document.createElement('span'); w.className = 'edo-walk edo-account-money-value'; money.appendChild(w); }
        const h = '<span class="edo-sm">今日 約</span>' + todaySteps().toLocaleString('ja-JP') + '<span class="edo-sm">歩</span>';
        if(w.innerHTML !== h) w.innerHTML = h;
        const lb = money.querySelector('.edo-account-money-label');
        const fs = lb ? getComputedStyle(lb).fontSize : '';
        money.querySelectorAll('.edo-yen,.edo-sm').forEach(e => { if(fs && e.style.fontSize !== fs) e.style.fontSize = fs; });
        // はみ出すときは、行全体を小さくして1行に収めます
        money.style.zoom = '';
        const over = money.scrollWidth - money.clientWidth;
        if(over > 1) money.style.zoom = String(Math.max(0.6, Math.floor(money.clientWidth / money.scrollWidth * 100) / 100));
      }
    }
    // 双六：「あなたの番です」の枠は、所持金のかわりに今日の歩数（所持金は下の4人の枠に出ています）
    const am = g('active-player-money'), badge = g('active-player-status-badge');
    // 【v1.8.0】「江戸川さんぽ」のメニューが出た人は、「あなたの番です」→「👤 マイページ」（枠をタップでマイページ）
    const myTurn = () => { const b = g('active-player-status-badge'); const t = (b && b.textContent || '').trim(); return /あなたの番です/.test(t) || t === 'マイページ'; };
    if(badge){
      const fix = () => { if(SP_TOP && /^\s*あなたの番です\s*$/.test(badge.textContent || '')) badge.textContent = 'マイページ'; badge.classList.toggle('edo-my-label', (badge.textContent || '').trim() === 'マイページ'); };   // 【v1.8.1】「👤」はなしで、右揃え
      fix();
      if(!badge.__edoObs){ badge.__edoObs = true; new MutationObserver(fix).observe(badge, { childList:true, characterData:true, subtree:true }); }
    }
    if(am){
      const mine = myTurn();
      const t = mine ? '今日 ' + todaySteps().toLocaleString('ja-JP') + '歩' : '';
      if(am.textContent !== t) am.textContent = t;
      am.classList.toggle('edo-walk-steps', mine);
      if(!am.__edoObs){ am.__edoObs = true; new MutationObserver(() => { const tt = am.classList.contains('edo-walk-steps') || myTurn() ? '今日 ' + todaySteps().toLocaleString('ja-JP') + '歩' : ''; if(am.textContent !== tt) am.textContent = tt; }).observe(am, { childList:true, characterData:true, subtree:true }); }
    }
  }
  const lobbyShown = () => { const l = g('lobby-screen'); return !!(l && !l.classList.contains('hidden')); };
  setInterval(paintWalkStats, 1000);
  (function watchPanel(){
    const t = setInterval(() => { const p = g('edogawa-account-panel'); if(!p || p.__edoWalk) return; p.__edoWalk = true; clearInterval(t); new MutationObserver(() => { if(!p.querySelector('.edo-walk') || (!p.querySelector('.edo-goal-stamp') && (app.__edoSampoBadge ? app.__edoSampoBadge('stamp') : 0) > 0)) paintWalkStats(); }).observe(p, { childList:true, subtree:true }); paintWalkStats(); }, 500);
  })();

  // ---------- 【v1.8.0 で公開】トップページの「江戸川さんぽ」メニュー ----------
  //   ・v1.8.0（window.__EDOGAWA_VERSION が 1.8.0 以上）から有効。それまでは何も変わりません（検証用：localStorage edogawa_sampo_release_test=1）
  //   ・双六で、メトロセブンが全線開通してから区役所の新庁舎の建設が始まるまでの、ちょうど間のターンに「江戸川さんぽが使えるようになりました」（プログレスバー5秒）
  //     すでにそのターンを過ぎている人は、双六の地図を開いたときに出します。次に起動したときから、トップページに「江戸川さんぽ」のメニュー
  //   ・メニューを出した人だけ：双六の地図の「👤 マイページ」→「🚶 江戸川さんぽ」、散歩の地図の「👤 マイページ」→「🎲 江戸川双六」
  const SP_UNLOCK_KEY = 'edogawa_sampo_unlocked_v1';
  const spRelease = () => {
    try{ if(localStorage.getItem('edogawa_sampo_release_test') === '1') return true; }catch(e){}
    const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(window.__EDOGAWA_VERSION || '')); if(!m) return false;
    return (+m[1] * 10000 + +m[2] * 100 + +m[3]) >= 10800;
  };
  const SP_TOP = (() => { try{ return spRelease() && !!localStorage.getItem(SP_UNLOCK_KEY); }catch(e){ return false; } })();   // 起動したときに決めます（解放した回は、次の起動から）
  // ---------- 【v1.8.0】トップページ：ヘッダーの「シェア」と、「江戸川歩けば」のバナー ----------
  //   ・ヘッダーの 📌 と ≡ のあいだに「シェア」：このゲーム（江戸川双六）を友だちに紹介（スマホの共有メニュー → だめなら LINE）
  //   ・江戸川さんぽを解放した人（トップページに「江戸川さんぽ」が出る人）は、「💬 LINEで紹介」のかわりに「江戸川歩けば」のバナー
  //     （新曲のページ games/karaoke.html へのリンク。ただのリンクなので、賞金は所持金に入りません）
  const SHARE_ICON = { white:'https://shulavan.github.io/img/shareWhite.png', black:'https://shulavan.github.io/img/shareBlack.png' };
  const KARAOKE_ICON = 'https://shulavan.github.io/img/karaoke-192.png';
  async function shareGame(){
    const url = (() => { const u = 'https://shulavan.github.io/games/sugoroku.html'; try{ return app.__edoWithRef ? app.__edoWithRef(u) : u; }catch(e){ return u; } })();
    const text = '江戸川双六🎲 江戸川区のリアルな地図の上をサイコロで進むスマホすごろく！ 江戸川さんぽ・新曲「江戸川歩けば」も楽しめます。';
    try{ if(navigator.share){ await navigator.share({ title:'江戸川双六', text, url }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
    try{ if(app.shareGameViaLine){ app.shareGameViaLine(); return; } }catch(e){}
    try{ await navigator.clipboard.writeText(text + '\n' + url); toast('🔗 URLをコピーしました'); }catch(e){}
  }
  app.__edoShareGame = shareGame;
  // シェアを足してもヘッダーが画面からはみ出さないように：すき間を詰め → ボタンを少し小さく → それでも無理なら「江戸川区限定」の札を隠す
  function fitLobbyHeader(grp){
    const row = grp.parentElement; if(!row || !row.offsetWidth) return;
    const badge = grp.firstElementChild && grp.firstElementChild.tagName !== 'BUTTON' && grp.firstElementChild.id !== 'lobby-visited-pin-top' ? grp.firstElementChild : null;
    const btns = [...grp.querySelectorAll(':scope > button')];
    grp.style.gap = ''; if(badge) badge.style.display = ''; btns.forEach(x => { x.style.width = x.style.height = ''; });
    const over = () => grp.getBoundingClientRect().right > row.getBoundingClientRect().right + 0.5;
    if(over()) grp.style.gap = '4px';
    if(over()) btns.forEach(x => { x.style.width = x.style.height = '34px'; });
    if(over() && badge){ badge.style.display = 'none'; btns.forEach(x => { x.style.width = x.style.height = ''; }); if(over()) btns.forEach(x => { x.style.width = x.style.height = '34px'; }); }
  }
  addEventListener('resize', () => { try{ const m = g('lobby-menu-btn'); if(m) fitLobbyHeader(m.parentElement); }catch(e){} });
  function paintLobbyExtras(){
    const menu = g('lobby-menu-btn');
    if(menu && menu.parentElement){
      let b = g('lobby-share-btn');
      if(!b){ b = document.createElement('button'); b.id = 'lobby-share-btn'; b.type = 'button'; b.title = '江戸川双六を友だちに紹介'; b.setAttribute('aria-label', 'シェア'); b.innerHTML = '<img alt="" referrerpolicy="no-referrer">'; b.onclick = shareGame; }
      if(!b.__edoBound){ b.__edoBound = true; b.onclick = shareGame; }   // はじめから HTML にあるとき
      if(b.nextElementSibling !== menu) menu.parentElement.insertBefore(b, menu);
      if(b.className !== menu.className) b.className = menu.className;
      const want = /^(yellow|white)$/.test(themeKey()) ? SHARE_ICON.black : SHARE_ICON.white, img = b.querySelector('img');
      if(img && img.getAttribute('src') !== want) img.setAttribute('src', want);
      fitLobbyHeader(menu.parentElement);
    }
    if(SP_TOP){
      const line = document.querySelector('#lobby-screen button[onclick="EdogawaSugoroku.shareGameViaLine()"]');
      const ban0 = g('lobby-karaoke-banner');
      if(ban0 && !ban0.__edoBound){ ban0.__edoBound = true; ban0.onclick = ev => { ev.preventDefault(); leaveToKaraoke(ban0.href); }; if(line) line.remove(); }   // はじめから HTML にあるとき
      if(line && !g('lobby-karaoke-banner')){
        const a = document.createElement('a'); a.id = 'lobby-karaoke-banner'; a.href = 'karaoke.html';
        a.className = line.className.replace(/bg-\[#06C755\]|hover:bg-\[#05b34c\]|shadow-\[#06C755\]\/20/g, '');
        a.innerHTML = '<img src="' + KARAOKE_ICON + '" alt="" width="34" height="34"><span>江戸川歩けば</span>';
        a.onclick = ev => { ev.preventDefault(); leaveToKaraoke(a.href); };
        line.replaceWith(a);
      }
    }
  }
  // 「江戸川歩けば」へ：双六の音（BGM・効果音・読み上げ）をぜんぶ止めてから、双六を閉じて（履歴に残さず）「江戸川歩けば」を開きます。
  //   ホーム画面のアプリなどで、双六のページが裏に残る開き方になっても、BGMが重ならないように、もどってくるまで双六の音は止めたまま
  const LEAVE = { on:false, at:0, play:null };
  function leaveMute(){
    LEAVE.on = true; LEAVE.at = Date.now();
    window.__EDOGAWA_BGM_HOLD = { game:'karaoke', resume:null };
    const snd = sbgmSound();
    if(snd){
      if(!LEAVE.play){ LEAVE.play = snd.playBGM; snd.playBGM = function(t){ this.currentBgmType = t; }; }   // 止めているあいだは鳴らさない（もどったときの曲だけ覚えておく）
      try{ snd.stopBGM(); }catch(e){}
      try{ snd.ctx && snd.ctx.state === 'running' && snd.ctx.suspend(); }catch(e){}
    }
    try{ bgmStopAll(); }catch(e){}
    try{ speechSynthesis.cancel(); }catch(e){}
    document.querySelectorAll('audio,video').forEach(m => { try{ if(!m.muted) m.pause(); }catch(e){} });
  }
  function leaveBack(){
    if(!LEAVE.on) return;
    LEAVE.on = false;
    if(window.__EDOGAWA_BGM_HOLD && window.__EDOGAWA_BGM_HOLD.game === 'karaoke') window.__EDOGAWA_BGM_HOLD = null;
    const snd = sbgmSound(); if(!snd) return;
    if(LEAVE.play){ snd.playBGM = LEAVE.play; LEAVE.play = null; }
    try{ snd.ctx && snd.ctx.state === 'suspended' && snd.ctx.resume(); }catch(e){}
    try{ if(!snd.isMuted && snd.currentBgmType) snd.playBGM(snd.currentBgmType); }catch(e){}
  }
  function leaveToKaraoke(href){
    leaveMute();
    // 双六を遊んでいるときだけ保存します（トップページで保存すると、空のゲームで「前回の続き」を上書きしてしまっていました）
    try{ const lob = document.getElementById('lobby-screen'); if(lob && lob.classList.contains('hidden') && app.saveGameState) app.saveGameState(); }catch(e){}
    setTimeout(() => { try{ location.replace(href || 'karaoke.html'); }catch(e){ location.href = href || 'karaoke.html'; } }, 150);
  }
  // もどってきたら（履歴からもどる・裏から表に出る・画面をタップ）、双六の音を元にもどします
  addEventListener('pageshow', ev => { if(ev.persisted) leaveBack(); });
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && LEAVE.on && Date.now() - LEAVE.at > 1500) leaveBack(); });
  document.addEventListener('pointerdown', () => { if(LEAVE.on && Date.now() - LEAVE.at > 1500) leaveBack(); }, true);
  app.__edoLeaveToKaraoke = leaveToKaraoke; app.__edoLeave = { mute:leaveMute, back:leaveBack, on:() => LEAVE.on };
  setInterval(() => { try{ if(lobbyShown()) paintLobbyExtras(); }catch(e){} }, 1000);   // 【v1.8.1】トップページが見えているときだけ
  try{ paintLobbyExtras(); }catch(e){}
  // 解放のターン：メトロセブン全線開通と新庁舎の建設開始の、ちょうど間
  function spUnlockTurn(){
    try{
      const L = app.RAIL_LINES.metro7.stations.length; let full = 160;
      for(let t = 0; t <= 2000; t++){ if(app.metro7OpenCount(t) >= L){ full = t; break; } }
      const ch = app.cityHallStart ? Number(app.cityHallStart()) : full + 10;
      return Math.floor((full + Math.max(full, ch)) / 2);
    }catch(e){ return Infinity; }
  }
  function spUnlockCheck(){
    try{
      if(!spRelease() || localStorage.getItem(SP_UNLOCK_KEY)) return;
      const lob = g('lobby-screen'); if(!lob || !lob.classList.contains('hidden') || app.isMultiplayer || !(app.players || []).length) return;
      if(g('edo-sampo')?.classList.contains('show')) return;
      if((Number(app.turnCount) || 0) < spUnlockTurn()) return;
      if(app.isRolling || app.miniGameActive || app.boatRaceActive || g('edo-karaoke')) return;
      localStorage.setItem(SP_UNLOCK_KEY, String(Date.now()));
      try{ localStorage.setItem(KR_GIFT_KEY, 'pending'); }catch(e){}
      spUnlockModal();
    }catch(e){}
  }
  // 【v1.8.0】リリース記念の「江戸川歩けば」：お知らせを出したのに聴かないまま閉じた（再読み込みなど）ときは、次に双六の地図を開いたときにもう一度出します（聴いたら終わり）
  const KR_GIFT_KEY = 'edogawa_karaoke_gift_v1';
  let KR_ASKED = false;
  function krGiftCheck(){
    try{
      if(KR_ASKED || !spRelease() || localStorage.getItem(KR_GIFT_KEY) !== 'pending') return;
      const lob = g('lobby-screen'); if(!lob || !lob.classList.contains('hidden') || app.isMultiplayer || !(app.players || []).length) return;
      if(g('edo-sampo')?.classList.contains('show') || g('edo-sp-unlock')?.classList.contains('show')) return;
      if(app.isRolling || app.miniGameActive || app.boatRaceActive || g('edo-karaoke')) return;
      spUnlockModal();
    }catch(e){}
  }
  setInterval(krGiftCheck, 4000);
  function spUnlockModal(){
    let m = g('edo-sp-unlock');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sp-unlock'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); }
    // 【v1.8.0】プログレスバーで閉じるのはやめ、リリース記念の新曲「江戸川歩けば」のボタンに（枠の外をタップしても閉じません・背景はぼかし）
    m.innerHTML = '<div class="spu-box"><div class="spu-e">🚶</div><div class="spu-t">「江戸川さんぽ」が<br>ご利用いただける<br>ようになりました</div>'
      + '<button type="button" class="spu-go"><small>「江戸川さんぽ」リリース記念</small><b>♪新曲「江戸川歩けば」を聴く</b></button></div>';
    m.classList.add('show'); KR_ASKED = true;
    m.onclick = null;
    m.querySelector('.spu-go').onclick = ev => { ev.stopPropagation(); m.classList.remove('show'); karaokeOpen(); };
  }

  // ---------- 【v1.8.0】新曲「江戸川歩けば」（karaoke.html）：音ゲーで遊ぶ・曲を聴く・歌う ----------
  //   双六の上に karaoke.html?embed=sugoroku を重ねて開きます。karaoke.html からは postMessage で
  //   EDOGAWA_KARAOKE_RESULT（score・maxCombo・played・listened）→ EDOGAWA_KARAOKE_CLOSE が届きます。
  //   音ゲーで遊んだときは、いちばん良かった得点 100点 ＝ ￥1（￥100単位・最大 ￥100,000）を所持金に足し、双六と同じ「結果発表」を出します。
  const KR_MAX = 100000;
  let KR = null;
  const krPrize = sc => Math.min(KR_MAX, Math.floor((Math.max(0, Number(sc) || 0) / 100) / 100) * 100);
  function krSound(){ try{ return typeof sound !== 'undefined' ? sound : null; }catch(e){ return null; } }
  function karaokeOpen(){
    if(KR) return;
    const ov = document.createElement('div'); ov.id = 'edo-karaoke'; ov.setAttribute('data-edo-norc', '1');
    const f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay; fullscreen; microphone'); f.setAttribute('allowfullscreen', ''); f.title = '江戸川歩けば';
    ov.appendChild(f); document.body.appendChild(ov);
    KR = { ov, f, res:null, active:!!app.miniGameActive, bgm:null, play:null };
    app.miniGameActive = true;
    try{ app.cancelAutoRoll && app.cancelAutoRoll(); }catch(e){}
    // 双六のBGMは止めておき、閉じたら元にもどします
    const s = krSound();
    if(s && typeof s.playBGM === 'function'){
      KR.bgm = s.currentBgmType || null; KR.play = s.playBGM;
      s.playBGM = function(t){ if(KR) KR.bgm = t; try{ this.stopBGM(); }catch(e){} this.currentBgmType = t; };
      try{ s.stopBGM(); }catch(e){}
    }
    let nm = ''; try{ nm = mcMe().name || ''; }catch(e){}
    f.src = 'karaoke.html?embed=sugoroku&name=' + encodeURIComponent(nm) + '&v=' + encodeURIComponent(window.__EDOGAWA_MINIGAMES_VER || '1');
  }
  function karaokeClose(){
    const k = KR; if(!k) return; KR = null;
    try{ k.f.src = 'about:blank'; }catch(e){}
    k.ov.remove();
    app.miniGameActive = k.active;
    const s = krSound();
    if(s && k.play){ s.playBGM = k.play; if(k.bgm){ try{ s.playBGM(k.bgm); }catch(e){} } }
    try{ localStorage.setItem(KR_GIFT_KEY, 'done'); }catch(e){}
    const r = k.res || {};
    // 賞金・プレゼント：音ゲー（100点＝￥1・最大￥100,000）／カラオケ採点（100点ちょうどは￥1,000,000、ほかは 点数×￥5,000）／じっくり聴く（宝くじ 連番10枚・バラ10枚）
    let me = null; try{ me = (app.players || []).find(p => p && !p.isCpu && !p.remoteHuman && (!app.myUid || !p.uid || p.uid === app.myUid)); }catch(e){}
    const rows = []; let total = 0;
    if(r.played){
      const score = Math.max(0, Math.round(Number(r.score) || 0)), prize = krPrize(score);
      rows.push({ name:'🎮 音ゲー SCORE ' + score.toLocaleString('ja-JP') + '点', delta:prize }); total += prize;
    }
    if(r.sang){
      const sc = Math.max(0, Math.min(100, Number(r.singScore) || 0));
      const prize = sc >= 100 ? 1000000 : Math.floor(sc * 5000);
      rows.push({ name:'🎤 カラオケ採点 ' + sc.toFixed(3) + '点', delta:prize }); total += prize;
    }
    let gotLottery = false;
    if(r.heard && me && app.lotteryStore){
      try{
        const L = app.lotteryStore(me);
        const pick5 = () => String(Math.floor(100000 + Math.random() * 899990)).padStart(6, '0').slice(0, 5);
        const base = pick5();
        for(let j = 0; j < 10; j++) L.tickets.push({ type:'連番', number:base + j });
        for(let j = 0; j < 10; j++) L.tickets.push({ type:'バラ', number:pick5() + j });
        L.renban = (Number(L.renban) || 0) + 10; L.bara = (Number(L.bara) || 0) + 10;
        if(!L.buyTurn) L.buyTurn = Math.max(0, Number(app.turnCount) || 0);
        gotLottery = true;
        rows.push({ name:'🎧 じっくり聴く 参加賞', text:'宝くじ 連番10枚・バラ10枚' });
        try{ app.addLog && app.addLog('🎫 ' + me.name + '：新曲「江戸川歩けば」の参加賞で 宝くじ（連番10枚・バラ10枚）をもらいました'); }catch(e){}
      }catch(e){ console.warn('[karaoke lottery]', e); }
    }
    if(total > 0){
      if(me){ me.money = (Number(me.money) || 0) + total; }
      else addReward({ kind:'money', amount:total });
      try{ app.addLog && app.addLog('🎤 ' + (me ? me.name : 'あなた') + '：新曲「江戸川歩けば」 ＋' + yen(total)); }catch(e){}
    }
    if(total > 0 || gotLottery){ try{ app.updateHUD && app.updateHUD(); app.saveGameState && app.saveGameState(); me && app.scheduleProfilePersist && app.scheduleProfilePersist(me); }catch(e){} }
    if(rows.length){
      try{
        const who = me || mcMe();
        app._miniCommonResultShow({ game:'karaoke', playerName:who.name, player:who, money:me ? me.money : null, delta:total, rows:rows.concat([{ name:'合計', delta:total }]) });
        app._edoMini && app._edoMini.decorate('🎤', '結果発表', '江戸川歩けば', null, null);
      }catch(e){ console.warn('[karaoke]', e); }
    } else if(r.listened){
      snack('🎵', '新曲「江戸川歩けば」をお聴きいただき、ありがとうございました');
    }
  }
  window.addEventListener('message', e => {
    const k = KR; if(!k || e.source !== k.f.contentWindow) return;
    const d = e.data || {};
    if(d.type === 'EDOGAWA_KARAOKE_RESULT'){ k.res = d; return; }
    if(d.type === 'EDOGAWA_KARAOKE_CLOSE'){ karaokeClose(); return; }
  });
  setInterval(spUnlockCheck, 3000);

  // 江戸川さんぽを始める：散歩の画面を開いて、現在地が取れたら そのモードへ
  function spLaunch(kind){
    LAUNCH = true;
    open();
    if(preFresh() && (!POS || POS.cached)) onPos({ lat:PRE.lat, lng:PRE.lng, acc:PRE.acc || 30 });   // 【v1.8.1】ボタンを押したときに確かめた位置
    paintPanel();
    let n = 0;
    const t = setInterval(() => {
      if(++n > 80){ clearInterval(t); LAUNCH = false; paintPanel(); return; }
      if(!POS) return;
      clearInterval(t);
      if(wardNG()){ outWard(); return; }
      LAUNCH = false; paintPanel();
      try{
        if(kind === 'ev') pickEvent();
        else if(kind === 'free'){ pickFree(); if(COURSE && COURSE.preview) previewGo(); }   // おでかけフリー探索は、確認なしで すぐスタート
        else { const md = MODES.find(x => x.k === kind); if(md) pickMode(md); }
      }catch(e){}
    }, 250);
  }
  // モードの選択画面（江戸川さんぽモード）
  let SEL_SEQ = 0;
  async function spSelect(){
    let m = g('edo-sp-sel');
    if(!m){ m = document.createElement('div'); m.id = 'edo-sp-sel'; m.setAttribute('data-edo-norc', '1'); document.body.appendChild(m); m.addEventListener('click', ev => { if(ev.target === m) m.classList.remove('show'); }); }
    // 【v1.8.1】まず現在地を確かめます。江戸川区の外なら、選択画面を出さずに「江戸川区内の場所でご利用ください」
    if(!DEV_GPS){
      const my = ++SEL_SEQ;
      m.innerHTML = '<div class="sps-box"><div class="sps-h"><b>🚶 江戸川さんぽ</b><button type="button" class="sps-x edo-x" aria-label="閉じる">✕</button></div><div class="sps-wait">📍 現在地を確認しています…</div></div>';
      m.classList.add('show');
      m.querySelector('.sps-x').onclick = () => { SEL_SEQ++; m.classList.remove('show'); };
      const p = await getPosOnce();
      if(my !== SEL_SEQ) return;   // とちゅうで閉じたとき
      if(p && !inWard(p)){ m.classList.remove('show'); showOutWard(); return; }
    }
    const km = [[1, 'ちょい散歩<br>モード', 'c1'], [3, 'お気楽散歩<br>モード', 'c3'], [5, '定番コース<br>モード', 'c5'], [10, 'ガッツリ<br>どんどん', 'c10']];
    m.innerHTML = '<div class="sps-box"><div class="sps-h"><b>🚶 江戸川さんぽ</b><button type="button" class="sps-x edo-x" aria-label="閉じる">✕</button></div>' +
      '<button type="button" class="sps-link" data-k="ev">🎪 イベントへGo！</button>' +
      '<div class="sps-grid">' + km.map(x => '<button type="button" class="sps-km ' + x[2] + '" data-k="' + x[0] + '"><b>' + x[0] + '<small>km</small></b><span>' + x[1] + '</span></button>').join('') + '</div>' +
      '<button type="button" class="sps-link" data-k="free">🧭 おでかけフリー探索</button></div>';
    m.classList.add('show');
    m.querySelector('.sps-x').onclick = () => m.classList.remove('show');
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { m.classList.remove('show'); const k = b.dataset.k; spLaunch(k === 'ev' || k === 'free' ? k : +k); });
  }
  // 【v1.8.1】トップページの2週間イベントで「今日のイベント」をタップしたとき：江戸川さんぽが使えて、江戸川区の中にいれば「イベントへGo！」（その会場へのコース）
  //   江戸川区の外・今日の一覧にないイベント（座標なし・終わったもの）は、これまでどおりイベントの詳細（false を返します）
  app.__edoEventGo = async function(ev){
    try{
      if(!SP_TOP || COURSE && !COURSE.preview) return false;
      const lob = g('lobby-screen'); if(!lob || lob.classList.contains('hidden')) return false;
      const list = app.__edoTodayEvents ? await app.__edoTodayEvents() : null;
      const e = (list || []).find(x => x.uid === (ev.uid || ev.summary)); if(!e || !inWard(e)) return false;
      const p = await getPosOnce(); if(!p || !inWard(p)) return false;
      open();
      onPos({ lat:p.lat, lng:p.lng, acc:p.acc || 30 });
      CUR_MODE = MODES.find(x => x.ev); paintTitle();
      goEvent(Object.assign({ d:dist(p, e) }, e));
      return true;
    }catch(err){ console.warn('[sampo] eventGo', err); return false; }
  };
  // 双六 ⇄ 散歩 の切りかえ
  function spToSampo(){
    try{ app.saveGameState && app.saveGameState(); }catch(e){}
    spSelect();
  }
  async function spToGame(){
    if(COURSE && !PREVIEW()){
      if(!(await ask('江戸川すごろくに切り替えますか？', 'いま歩いているコースは中止します（もらったスタンプと宝くじは、そのまま残ります）。', '切り替える', 'つづける'))) return;
      try{ saveBook(); }catch(e){}
      COURSE = null; saveCourse(); drawCourse(); hideInfo(); mgClearAll(); paintFoot(); paintPanel(); paintStat(); paintHead(); keepAwake(false); mpLeave(true);
    }
    close();
    const lob = g('lobby-screen');
    if(lob && !lob.classList.contains('hidden')){   // トップページから散歩を始めたとき：双六の続き（無ければ新しく）
      try{ if(app._readSave && app._readSave('edogawa_sugoroku_state')) app.resumeGame(); else app.startGame(); }catch(e){ try{ app.startGame(); }catch(x){} }
    }
  }
  function spSwapButtons(){
    if(!SP_TOP) return;
    const gb = g('edo-game-menu-tool');
    if(gb && !gb.__spSwap){ gb.__spSwap = true; gb.textContent = '🚶 江戸川さんぽ'; gb.onclick = ev => { ev.stopPropagation(); spToSampo(); }; }
    const st = document.querySelector('#edo-sampo .sd-st');   // 「現在散歩中です」→「👤 マイページ」（枠をタップでマイページ）
    if(st && !mpWith() && MP.role !== 'joining' && st.textContent !== 'マイページ'){ st.textContent = 'マイページ'; st.classList.add('edo-my-label'); }   // 【v1.8.1】「👤」はなしで、右揃え
    const sb = document.querySelector('#edo-sampo .sd-my');
    if(sb && !sb.__spSwap){ sb.__spSwap = true; sb.textContent = '🎲 江戸川すごろく'; sb.onclick = ev => { ev.stopPropagation(); spToGame(); }; }
  }
  // トップページのメニュー（ゲームの枠の下）
  function spLobby(){
    document.body.classList.toggle('edo-sampo-top', SP_TOP);
    if(!SP_TOP) return;
    const game = g('start-game-btn') && g('start-game-btn').closest('.relative.z-10.max-w-3xl');
    if(!game) return;
    // 【v1.8.0】起動を速く：枠・見出し・ボタンは、はじめから HTML に入れてあります（ここでは、押したときの動きをつなぐだけ）
    let box = g('edo-sp-lobby');
    if(box && box.__spBound) return;
    if(!box){
    box = document.createElement('div'); box.id = 'edo-sp-lobby'; box.className = game.className.replace(/\bmt-\S+/g, '').replace(/\bsm:mt-\S+/g, '');
    const mp = g('edo-mp-panel'), rb = g('recruit-btn');
    box.innerHTML = '<div class="grid grid-cols-2 gap-3 pt-1"><div class="spl-col">' +
      '<button type="button" class="spl-b ev">🎪 イベントへGo！</button><button type="button" class="spl-b free">🧭 おでかけフリー探索</button><button type="button" class="spl-b mode">🚶 江戸川さんぽモード</button></div>' +
      '<div class="spl-mp ' + (mp ? mp.className.replace(/\bedo-mp-\S+/g, '') : '') + '"><span class="text-[11px] font-bold text-slate-300">みんなでマルチプレイ</span>' +
      '<button type="button" class="spl-rb ' + (rb ? rb.className : '') + '" disabled tabindex="-1"><span class="text-lg">👥</span><span class="spl-rl text-[9px] font-extrabold leading-tight px-1">読み込み中</span></button>' +
      '<p class="edo-mp-note spl-note">散歩している人をさがしています</p></div></div>';
    game.insertAdjacentElement('afterend', box);
    }
    box.__spBound = true;
    // それぞれの枠の上に見出し「江戸川すごろく」「江戸川さんぽ」（はじめから HTML にあれば、そのまま）
    if(!g('edo-sp-h-game')){ const h1 = document.createElement('div'); h1.className = 'spl-head'; h1.id = 'edo-sp-h-game'; h1.textContent = '江戸川すごろく'; game.insertAdjacentElement('beforebegin', h1); }
    if(!g('edo-sp-h-sampo')){ const h2 = document.createElement('div'); h2.className = 'spl-head'; h2.id = 'edo-sp-h-sampo'; h2.textContent = '江戸川さんぽ'; box.insertAdjacentElement('beforebegin', h2); }
    box.querySelector('.spl-b.ev').onclick = () => spLaunch('ev');
    box.querySelector('.spl-b.free').onclick = () => spLaunch('free');
    box.querySelector('.spl-b.mode').onclick = spSelect;
    box.querySelector('.spl-rb').onclick = () => { if(!(SPL.rooms && SPL.rooms.length)) return; DEV_GPS = false; mpStart(); };
    spLobbyPaint(); spLobbyProbe();
  }
  const SPL = { rooms:null, at:0, busy:false };
  async function spLobbyProbe(){
    const lob = g('lobby-screen'), box = g('edo-sp-lobby');
    if(!box || SPL.busy || !lob || lob.classList.contains('hidden') || mpOn()) return;
    SPL.busy = true;
    let rooms = null; try{ rooms = await mpRooms(2500); }catch(e){}
    SPL.busy = false; SPL.rooms = rooms || []; SPL.err = rooms === null; SPL.at = Date.now();
    spLobbyPaint();
  }
  // 「みんなでマルチプレイ」：ふだんはグレー（募集なし）。ひとりで歩いている人がいると、参加できるように（双六と同じ）
  function spLobbyPaint(){
    const box = g('edo-sp-lobby'); if(!box) return;
    const mp = box.querySelector('.spl-mp'), rb = box.querySelector('.spl-rb'), lb = box.querySelector('.spl-rl'), nt = box.querySelector('.spl-note');
    const loading = !SPL.at, n = (SPL.rooms || []).length, on = !loading && n > 0;
    mp.classList.toggle('edo-mp-off', !on); mp.classList.toggle('spl-live', on);
    if(on){ mp.removeAttribute('aria-disabled'); rb.disabled = false; rb.removeAttribute('tabindex'); }
    else{ mp.setAttribute('aria-disabled', 'true'); rb.disabled = true; rb.setAttribute('tabindex', '-1'); }
    const L = loading ? '読み込み中' : on ? '散歩に<br>参加する' : SPL.err ? '通信<br>できません' : '募集なし';
    const T = loading ? '散歩している人をさがしています' : on ? '歩いている人の散歩に参加できます（' + n + '件）' : '歩いている人がいると、ここから参加できます';
    if(lb && lb.innerHTML !== L) lb.innerHTML = L;
    if(nt && nt.textContent !== T) nt.textContent = T;
  }
  setInterval(() => { try{ spLobby(); spSwapButtons(); if(SP_TOP && Date.now() - SPL.at > 15000) spLobbyProbe(); }catch(e){} }, 1000);
  try{ spLobby(); }catch(e){}   // 1秒待たずに、すぐ

  // ---------- 【ver1.7.0】フッターのボタンはいつも見えるように固定 ----------
  //   プログレスバーが無い（自動で閉じない）モーダルで、いちばん下にボタンの列があるときは、
  //   中身だけをスクロールして、ボタンの列は枠の下に固定します（全部のモーダルが対象。画面いっぱいの遊ぶ画面は除く）
  const PF_SKIP = /^(edo-sampo|lobby-screen|game-screen|map|edo-mg-|edo-tt|edo-tutorial)/;
  function pfVisible(el){ if(!el || !el.getClientRects().length) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }
  function pfBg(el){
    for(let e = el; e && e !== document.body; e = e.parentElement){
      const cs = getComputedStyle(e);
      if(cs.backgroundImage && cs.backgroundImage !== 'none' && !/url\(/.test(cs.backgroundImage)) return { c:cs.backgroundColor, i:cs.backgroundImage };
      if(cs.backgroundColor && !/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor)){
        const m = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(cs.backgroundColor);
        if(m && +m[4] < 0.9) continue;   // 半分すけている色はさらに外側で
        return { c:cs.backgroundColor, i:'none' };
      }
    }
    return { c:'#0f172a', i:'none' };
  }
  function pfFooter(card){
    const btns = [...card.querySelectorAll('button')].filter(b => pfVisible(b) && b.offsetHeight >= 28 && !b.closest('.edo-x,[aria-label="閉じる"],[aria-label="シェア"]') && !/^[✕×]$/.test((b.textContent || '').trim()));
    const last = btns[btns.length - 1]; if(!last) return null;
    let row = last.parentElement;
    if(row === card) return null;
    // ボタンだけの列（入力欄・文章の段落が入っていない）
    const isRow = r => !r.querySelector('input:not([type=hidden]),textarea,select,img,canvas,ul,ol,table,p') && [...r.children].filter(pfVisible).every(c => c.tagName === 'BUTTON' || c.tagName === 'A' || (c.querySelector('button,a') && !c.querySelector('input,textarea')));
    if(!isRow(row)) return null;
    // フッターは「短いボタンの列」だけ（ボタンが縦に何段も並ぶ一覧〈設定のメニューなど〉は固定しません）
    const rbtns = [...row.querySelectorAll('button,a')].filter(pfVisible);
    if(rbtns.length > 4 || row.offsetHeight > Math.min(140, card.clientHeight * 0.35)) return null;
    const tops = new Set(rbtns.map(b => Math.round(b.getBoundingClientRect().top / 8)));
    if(tops.size > 2) return null;
    // 列のうしろに、見えている中身が無い（＝いちばん下）
    const rb = row.getBoundingClientRect().bottom;
    for(let e = row; e && e !== card; e = e.parentElement){
      for(let n = e.nextElementSibling; n; n = n.nextElementSibling){ if(pfVisible(n) && n.offsetHeight > 6 && n.getBoundingClientRect().top >= rb - 2 && (n.textContent || '').trim().length > 0) return null; }
      // 祖先が列だけを包む入れ物のあいだは、外側を固定します（固定の範囲を枠いっぱいにするため）
      const p = e.parentElement; if(p && p !== card && [...p.children].filter(pfVisible).length === 1 && !p.matches('form')) row = p;
    }
    return row;
  }
  function pfScroller(row, top){
    for(let e = row.parentElement; e; e = e.parentElement){
      const oy = getComputedStyle(e).overflowY;
      if(oy === 'auto' || oy === 'scroll' || oy === 'hidden') return e;
      if(e === top) break;
    }
    return null;
  }
  function pinFooters(){
    const vw = innerWidth, vh = innerHeight;
    const tops = new Set([...document.body.children].concat([...document.querySelectorAll('[id$="-modal"],[id^="visited-"],[id^="edo-"]')]));
    tops.forEach(ov => {
      try{
        if(!ov || ov.nodeType !== 1 || PF_SKIP.test(ov.id || '') || ov.tagName === 'SCRIPT' || ov.tagName === 'STYLE') return;
        const cs = getComputedStyle(ov); if(cs.position !== 'fixed' || !pfVisible(ov)) return;
        const r = ov.getBoundingClientRect(); if(r.width < vw * 0.9 || r.height < vh * 0.9) return;   // 画面いっぱいの外側（モーダルの背景）だけ
        // 枠（カード）：画面より小さい、いちばん大きな子
        let card = null, best = 0;
        [...ov.children].forEach(c => { if(!pfVisible(c)) return; const b = c.getBoundingClientRect(); const a = b.width * b.height; if(a > best){ best = a; card = c; } });
        if(!card) return;
        const cb = card.getBoundingClientRect(); if(cb.width >= vw * 0.98 && cb.height >= vh * 0.98) return;   // 画面いっぱいの遊ぶ画面
        if([...card.querySelectorAll('i[style*="animation-duration"]')].some(pfVisible)) return;   // プログレスバー（自動で閉じる）
        const row = pfFooter(card); if(!row) return;
        let sc = pfScroller(row, ov);
        if(sc === ov) sc = null;
        if(!sc){
          // どこもスクロールしない枠で、下が画面からはみ出すときは、枠をスクロールできるようにします
          if(cb.bottom > vh + 1 || cb.top < -1){ card.classList.add('edo-pincard'); sc = card; }
          else if(getComputedStyle(ov).overflowY === 'auto' || getComputedStyle(ov).overflowY === 'scroll'){ sc = ov; }
          else return;
        }
        if(!row.classList.contains('edo-pinfoot')){
          const bg = pfBg(row.parentElement), sp = getComputedStyle(sc);
          // 枠の余白のところまで背景をのばします（下・左右の余白から、うしろの中身が見えないように）
          let l = parseFloat(sp.paddingLeft) || 0, rr = parseFloat(sp.paddingRight) || 0;
          if(row.parentElement !== sc){ const pb = row.parentElement.getBoundingClientRect(), sb = sc.getBoundingClientRect(); l = Math.max(0, pb.left - sb.left); rr = Math.max(0, sb.right - pb.right); }
          row.classList.add('edo-pinfoot'); row.style.setProperty('--pf-c', bg.c); row.style.setProperty('--pf-i', bg.i);
          row.style.setProperty('--pf-b', (parseFloat(sp.paddingBottom) || 0) + 'px'); row.style.setProperty('--pf-l', l + 'px'); row.style.setProperty('--pf-r', rr + 'px');
        }
      }catch(e){}
    });
  }
  // 【v1.8.1】画面が変わったときだけ調べます（0.35秒ごとの見張りをやめました）
  EdoU.onDom(pinFooters, 250, 5000);
  addEventListener('resize', () => setTimeout(pinFooters, 60));
  // ---------- 【v1.8.1】施設をさがす：トップページ「江戸川さんぽ」の右の🔍 ----------
  //   ・見出しの上に、横いっぱいの入力欄。右はしの「≡」でカテゴリ（ゴール達成一覧と同じ：全・飲食・買い物・公園・駅・公共・学校/寺社・宿泊・病院）
  //   ・あいまい検索：ひらがな/カタカナ・全角/半角を区別しない。「耳鼻科」→「耳鼻咽喉科」「耳鼻いんこう科」のような言いかえ、
  //     文字が順に入っているもの（耳…鼻…科）も見つけます。施設名のほか、詳細の説明（診療科目・百景の説明・住所など）もさがします
  //   ・結果は現在地から近い順。タップすると、散歩モードと同じく その施設までのコースと、施設の詳細
  const Q_CATS = [{ k:'all', ic:'全', t:'すべて' }, { k:'食', ic:'🍽️', t:'飲食店' }, { k:'買', ic:'🛒', t:'お買い物' }, { k:'園', ic:'🌳', t:'公園' }, { k:'駅', ic:'🚉', t:'駅・バス停' },
    { k:'公', ic:'🏛', t:'公共施設' }, { k:'学', ic:'🏫', t:'学校・寺社' }, { k:'宿', ic:'🛏️', t:'宿泊' }, { k:'病', ic:'🏥', t:'病院・医療' }];
  const Q_EMW = { '🏥':'病院 医院 クリニック 診療所', '🦷':'歯科 歯医者 デンタル', '💊':'薬局 薬屋 ドラッグストア', '🤱':'助産所 助産院 お産', '🩺':'保健所 健康', '⛲️':'公園', '🛝':'公園 遊び場 児童遊園',
    '🚉':'駅', '🚏':'バス停 停留所 バス乗り場 都営バス', '⛩️':'神社 寺 寺院', '🚨':'交番 警察', '🏫':'学校', '🏣':'郵便局 ATM', '📚':'図書館', '🏟':'スポーツ 体育館', '♨️':'銭湯 お風呂', '🏪':'コンビニ', '🛒':'スーパー 買い物',
    '🍽':'飲食店 レストラン ごはん', '☕️':'カフェ 喫茶', '🛏️':'ホテル 宿泊', '🏨':'ホテル', '👶':'子育て', '🧘':'熟年 シニア', '🏢':'公共施設', '🎭':'文化 ホール', '🌿':'緑道 散歩道', '💦':'じゃぶじゃぶ池 水遊び',
    '🥕':'野菜 直売', '🌸':'花', '🧡':'オレンジ協力隊 認知症', '🏞️':'えどがわ百景 景色 名所', '🎓':'高校', '🎒':'教育', '🎡':'レクリエーション', '🏛':'区役所 事務所 公共施設', '🚤':'船' };
  // 言いかえ（どれかで入力すると、ほかの言い方でもさがします）
  const Q_SYN = [['耳鼻科', '耳鼻咽喉科', '耳鼻いんこう科', '耳鼻'], ['咽喉', 'いんこう'], ['歯医者', '歯科', 'デンタル'], ['目医者', '眼医者', '眼科'], ['皮膚科', 'ひふ科'], ['産婦人科', '産科', '婦人科'],
    ['整形', '整形外科'], ['小児科', 'こども', '子ども', '小児'], ['薬屋', '薬局', 'ドラッグ'], ['コンビニ', 'コンビニエンス'], ['風呂', '銭湯', '温泉'], ['交番', '警察'], ['ホテル', '宿泊', '旅館'],
    ['医者', '病院', '医院', 'クリニック', '診療所'], ['お寺', '寺'], ['ごはん', '飲食', 'レストラン', '食堂'], ['喫茶', 'カフェ'], ['スーパー', 'マーケット'], ['保育', '保育園', '保育所'], ['精神科', '心療内科', 'メンタル'], ['バス停', '停留所', 'バス乗り場']];
  const qNorm = t => String(t || '').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s　・、。,.\-－（）()「」『』]/g, '');
  const Q_SYN_N = Q_SYN.map(g => g.map(qNorm));
  let Q_IDX = null, Q_IDX_N = -1;
  const Q_SKIPK = { url:1, photo:1, roomImage:1, wiki:1, lat:1, lng:1, w:1, '時間':1, '一部':1, '詳細':1, '公式':1, tel:1 };
  function qText(o, depth){
    if(o == null || depth > 3) return '';
    if(typeof o === 'string') return o;
    if(typeof o === 'number' || typeof o === 'boolean') return '';
    if(Array.isArray(o)) return o.map(x => qText(x, depth + 1)).join(' ');
    return Object.keys(o).filter(k => !Q_SKIPK[k]).map(k => qText(o[k], depth + 1)).join(' ');
  }
  function qIndex(){
    let groups = []; try{ groups = app._mapPoiGroups ? app._mapPoiGroups() : []; }catch(e){}
    try{ if(app.__edoSearchExtra) groups = groups.concat(app.__edoSearchExtra()); }catch(e){}   // 【v1.8.1】都営バスのバス停（busstop.js）
    const n = groups.reduce((a, x) => a + ((x && x[0]) || []).length, 0);
    if(Q_IDX && n === Q_IDX_N) return Q_IDX;
    const out = [], seen = new Set(), catOf = app.__goalListCat && app.__goalListCat.catOf;
    groups.forEach(([list, emoji]) => (list || []).forEach(l => {
      if(!l || !l.name || !isFinite(+l.lat) || !isFinite(+l.lng)) return;
      const key = l.name + '@' + (+l.lat).toFixed(4) + ',' + (+l.lng).toFixed(4);
      if(seen.has(key)) return; seen.add(key);
      const em = emoji || l.emoji || l.type || '📍';
      let cat = '他'; try{ cat = catOf ? catOf({ name:l.name, emoji:em, category:l.category }) : '他'; }catch(e){}
      if(/🦷|💊|🤱|🩺/.test(em)) cat = '病';
      const med = l.med || null;
      out.push({ name:String(l.name), lat:+l.lat, lng:+l.lng, emoji:em, cat, nn:qNorm(l.name), tx:qNorm(l.name + ' ' + (Q_EMW[em] || '') + ' ' + qText(l, 0)),
        sub:med ? [med['区分'], med['科目']].filter(Boolean).join('・') : l.bus ? (l.bus.op || 'バス') + '・' + (l.bus.kei || []).join('・') : (l.address || '') });
    }));
    Q_IDX = out; Q_IDX_N = n; return out;
  }
  // 1語のあてはまり：そのまま（3）・言いかえ（2.5）・順に入っている（1）・2文字ずつの半分以上（0.5）
  function qVariants(t){
    const v = [t];
    Q_SYN_N.forEach(g => g.forEach(w => { if(w && t.indexOf(w) >= 0) g.forEach(o => { if(o !== w){ const x = t.replace(w, o); if(!v.includes(x)) v.push(x); } }); }));
    return v;
  }
  function qSubseq(t, tx){
    const L = t.length; if(L < 2) return false;
    for(let s = tx.indexOf(t[0]); s >= 0; s = tx.indexOf(t[0], s + 1)){
      let p = s, ok = true;
      for(let i = 1; i < L; i++){ p = tx.indexOf(t[i], p + 1); if(p < 0 || p - s > L * 3 + 2){ ok = false; break; } }
      if(ok) return true;
    }
    return false;
  }
  function qScore(terms, f){
    let sc = 0;
    for(const t of terms){
      const vs = qVariants(t);
      let best = 0;
      vs.forEach((v, i) => { if(f.tx.indexOf(v) >= 0) best = Math.max(best, (i ? 2.5 : 3) + (f.nn.indexOf(v) >= 0 ? 2 : 0)); });
      if(!best && vs.some(v => qSubseq(v, f.tx))) best = 1;
      if(!best && t.length >= 3){ let h = 0, n = 0; for(let i = 0; i < t.length - 1; i++){ const bg = t.substr(i, 2); if(/[0-9a-z]/.test(bg)) continue; n++; if(f.tx.indexOf(bg) >= 0) h++; } if(n && h / n >= 0.5) best = 0.5; }   // 数字・英字の2文字（番地の「25」など）は数えません
      if(!best) return 0;
      sc += best;
    }
    return sc;
  }
  const Q = { cat:'all', text:'', pos:null, res:[], open:false };
  function qSearch(text, cat, from){
    const terms = String(text || '').split(/[\s　]+/).map(qNorm).filter(Boolean);
    const c = cat || 'all';
    if(!terms.length && c === 'all') return [];
    const p = from || Q.pos || { lat:35.7068, lng:139.8683 };
    let hits = qIndex().filter(f => c === 'all' || f.cat === c).map(f => ({ f, s:terms.length ? qScore(terms, f) : 1 })).filter(x => x.s > 0);
    if(hits.filter(x => x.s >= 2.5).length >= 5) hits = hits.filter(x => x.s >= 2.5);   // そのまま・言いかえで5件以上あれば、あいまいなものは出しません
    return hits
      .map(x => Object.assign({ d:dist(p, x.f), s:x.s }, x.f))
      // あてはまりのよいもの（そのまま・言いかえ）を先に、その中は近い順。あいまいなもの（順に入っている）は、そのあと
      .sort((a, b) => ((b.s >= 2.5) - (a.s >= 2.5)) || (a.d - b.d)).slice(0, 100);
  }
  // 【v1.8.1】画面いっぱいのモーダル：上（ヘッダー）に題名・✕・入力欄・≡を固定。結果の一覧だけを縦にスクロール
  function qBox(){
    let m = g('edo-sp-q');
    if(!m){
      m = document.createElement('div'); m.id = 'edo-sp-q'; m.setAttribute('data-edo-norc', '1'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      m.innerHTML = '<div class="spq-top"><div class="spq-tt"><b>🔍 施設をさがす</b><button type="button" class="spq-close" aria-label="閉じる">✕</button></div>' +
        '<form class="spq-bar" autocomplete="off"><span class="spq-chip" hidden></span><input type="search" class="spq-in" placeholder="施設名・診療科目など（例：耳鼻科）" enterkeyhint="search" aria-label="施設をさがす">' +
        '<button type="button" class="spq-cat" aria-label="カテゴリ">≡</button></form><div class="spq-cats" hidden></div><div class="spq-h"></div></div><div class="spq-res"></div>';
      document.body.appendChild(m);
      const inp = m.querySelector('.spq-in');
      m.querySelector('form').onsubmit = ev => { ev.preventDefault(); try{ inp.blur(); }catch(e){} qRun(); };
      let tm = null; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(qRun, 450); };
      m.querySelector('.spq-cat').onclick = () => { const cs = m.querySelector('.spq-cats'); cs.hidden = !cs.hidden; qPaintCats(); };
      m.querySelector('.spq-chip').onclick = () => { Q.cat = 'all'; qPaintCats(); qRun(); };
      m.querySelector('.spq-close').onclick = () => qToggle(false);
      qPaintRes();
    }
    return m;
  }
  function qPaintCats(){
    const m = g('edo-sp-q'); if(!m) return;
    const cs = m.querySelector('.spq-cats');
    cs.innerHTML = Q_CATS.map(c => '<button type="button" class="spq-c' + (Q.cat === c.k ? ' on' : '') + '" data-c="' + c.k + '"><span>' + c.ic + '</span>' + esc(c.t) + '</button>').join('');
    cs.querySelectorAll('.spq-c').forEach(b => b.onclick = () => { Q.cat = b.dataset.c; cs.hidden = true; qPaintCats(); qRun(); });
    const c = Q_CATS.find(x => x.k === Q.cat), chip = m.querySelector('.spq-chip');
    chip.hidden = !c || c.k === 'all'; chip.textContent = c && c.k !== 'all' ? c.ic + ' ' + c.t + ' ✕' : '';
  }
  function qToggle(on){
    const m = qBox(); if(!m) return;
    Q.open = on == null ? !Q.open : !!on;
    m.classList.toggle('show', Q.open);
    document.body.classList.toggle('edo-spq-on', Q.open);
    if(Q.open){ try{ app.loadBusStopData && app.loadBusStopData().then(ok => { if(ok && Q.open && (Q.text || Q.cat !== 'all')) qRun(); }); }catch(e){}
      qPaintCats(); if(!Q.res.length) setTimeout(() => { try{ m.querySelector('.spq-in').focus(); }catch(e){} }, 60); }
  }
  let Q_SEQ = 0;
  // 結果の件数（ヘッダーの下）と一覧
  function qPaintRes(msg){
    const m = g('edo-sp-q'); if(!m) return;
    const res = m.querySelector('.spq-res'), hd = m.querySelector('.spq-h'), list = Q.res;
    const c = Q_CATS.find(x => x.k === Q.cat);
    if(msg){ hd.textContent = ''; res.innerHTML = '<div class="spq-wait">' + esc(msg) + '</div>'; return; }
    if(!Q.text && Q.cat === 'all'){ hd.textContent = ''; res.innerHTML = '<div class="spq-wait">施設名のほか、診療科目や説明の言葉でもさがせます<br>（例：耳鼻科・歯医者・公園・銭湯）<br>「≡」でカテゴリをえらべます</div>'; return; }
    hd.textContent = list.length ? (Q.pos ? '現在地から近い順' : '江戸川区役所から近い順（現在地がわかりません）') + '・' + list.length + (list.length >= 100 ? '件以上' : '件') : '見つかりませんでした';
    res.innerHTML = list.length ? '<div class="spq-list">' + list.map((f, i) => '<button type="button" class="spq-r" data-i="' + i + '"><span class="ic">' + esc(f.emoji) + '</span><span class="nm"><b>' + esc(f.name) + '</b><small>' + esc(f.sub || '') + '</small></span><span class="d">' + fmtM(f.d) + '</span></button>').join('') + '</div>'
      : '<div class="spq-wait">ちがう言葉や、' + (c && c.k !== 'all' ? '「≡」でほかのカテゴリ' : '「≡」でカテゴリ') + 'でもさがしてみてください</div>';
    res.scrollTop = 0;
    res.querySelectorAll('.spq-r').forEach(b => b.onclick = () => qGo(Q.res[+b.dataset.i]));
  }
  async function qRun(){
    const m = g('edo-sp-q'); if(!m) return;
    const text = m.querySelector('.spq-in').value.trim();
    Q.text = text;
    if(!text && Q.cat === 'all'){ Q.res = []; qPaintRes(); return; }
    const my = ++Q_SEQ;
    if(!Q.pos){ qPaintRes('📍 現在地を確認しています…'); const p = await getPosOnce(); if(my !== Q_SEQ) return; Q.pos = p || null; }
    Q.res = qSearch(text, Q.cat, Q.pos);
    qPaintRes();
  }
  // さがした施設へ：散歩の画面で、その施設までのコース（確認）と施設の詳細
  async function qGo(f){
    if(!f) return;
    const p = await getPosOnce();
    if(!p || !inWard(p)){ showOutWard(); return; }
    Q.pos = p;
    if(COURSE && !COURSE.preview && COURSE.cps && COURSE.cps.some(c => !c.got)){
      if(!(await ask('コースを変更しますか？', 'いま歩いているコースを中止して、「' + f.name + '」へのコースにします（もらったスタンプと宝くじは、そのまま残ります）。', '変更する', 'もどる'))) return;
      try{ saveBook(); }catch(e){}
      COURSE = null; saveCourse(); try{ mgClearAll(); }catch(e){}
    }
    open();
    onPos({ lat:p.lat, lng:p.lng, acc:p.acc || 30 });
    const qm = MODES.find(x => x.q);
    CUR_MODE = qm; paintTitle();
    const km = Math.max(0.1, dist(p, f) / STRAIGHT / 1000);
    const mode = Object.assign({}, qm, { km:Math.round(km * 10) / 10, cps:Math.round(km * EV_CP_PER_KM) });   // すぐ近く（約150m未満）なら、寄り道なしで まっすぐ
    makeCourse(mode, { name:f.name, lat:f.lat, lng:f.lng, emoji:f.emoji });
  }
  // トップページの「江戸川双六 v1.8.1」の右横：ヘッダーの「≡」の真下に🔍
  function qButton(){
    const mb = g('lobby-menu-btn'); if(!mb || g('edo-spq-btn')) return;
    const wrap = mb.parentElement; if(!wrap) return;
    wrap.classList.add('spq-anchor');
    const b = document.createElement('button'); b.type = 'button'; b.id = 'edo-spq-btn'; b.className = 'spq-btn'; b.setAttribute('aria-label', '施設をさがす'); b.textContent = '🔍';
    b.onclick = ev => { ev.stopPropagation(); qToggle(true); };
    wrap.appendChild(b);
  }
  setInterval(() => { try{ if(SP_TOP) qButton(); }catch(e){} }, 1000);
  // 【v1.8.1】双六の地図の「👤 マイページ」：テーマを切りかえたときに前のテーマの文字色（白など）が残って見えなくなることがあったので、
  //   自動の色づけの対象から外し、色は CSS（テーマの色）で決めます
  setInterval(() => { try{ const b = g('edo-game-menu-tool'); if(b && !b.hasAttribute('data-edo-norc')){ b.setAttribute('data-edo-norc', '1'); b.style.removeProperty('color'); b.style.removeProperty('background-color'); b.style.removeProperty('border-color'); } }catch(e){} }, 1000);
  try{ if(SP_TOP) qButton(); }catch(e){}

  window.__EDOGAWA_SAMPO_TEST = { spUnlockTurn, spUnlockCheck, karaokeOpen, spSelect, spLaunch, spToGame, spTop:() => SP_TOP, spRelease, showStamp, mp:() => MP, mpStart, mpJoin, mpHost, mpLeave, mpRooms, talkOpen, talkSend, devGps:v => { DEV_GPS = v !== false; DEV_ANCHOR = null; DEV_TOLD = false; }, pos:() => POS, clockText, pinFooters, openDiaryDetail, map:() => MAP, mg:{ spawn:mgSpawn, marks:() => MG_MARKS, play:() => MG_PLAY, every:() => COURSE ? mgEvery() : 0, count:MG_COUNT, finish:mgFinish, games:MG_GAMES }, openKinen, gameRoll, rewards:() => ld(REWARD_KEY, []), tryPick, pet:() => PET, rollFind, inWard, flushItems, pending:() => ld(PEND_KEY, {}), open, close, onPos, pickMode, makeCourse, facilities, setFacilities:l => { FAC_OVERRIDE = l; }, course:() => COURSE, stats:() => STATS, MODES, project, dist, pickEvent, goEvent, askPost, closePost, openTapRanking, pause:pauseSampo, resume:resumeSampo, modeMenu:openModeMenu, postHere, qSearch, qIndex, qToggle, qRun, qGo, Q:() => Q, showFacDetail };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v218 ==== */
try{

/* 【ver1.7.0】双六マップのペット
   ・ステータスのアイコン（左下の「あなたの番です」と、下の4人のカード）の ◯ の右上に、小さく ◯ で囲った「🐶」
   ・地図では、ペットを持っているプレーヤーの後ろを🐶がついていきます
   ・自分の番に拾ってくるときは、散歩モードと同じ演出（頭の右上に「⁉️」→ 画面の端まで走って消える → 急いで戻る → 拾ったもの） */
(function(){
  "use strict";
  const app = window.EdogawaSugoroku; if(!app) return;
  const g = id => document.getElementById(id);
  const hasPet = p => !!(p && p.items && (p.items.pet | 0) > 0);
  const inGame = () => { const lob = g('lobby-screen'); return !!(lob && lob.classList.contains('hidden') && (app.players || []).length) && !document.body.classList.contains('edo-visited-only'); };

  // ---------- ステータスのアイコンの右上に🐶 ----------
  function badge(host, av, key){
    if(!host || !av) return;
    let b = host.querySelector(':scope > .edo-pet-mini[data-k="' + key + '"]');
    if(!b){ b = document.createElement('span'); b.className = 'edo-pet-mini'; b.dataset.k = key; b.textContent = '🐶'; if(getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.appendChild(b); }
    const hr = host.getBoundingClientRect(), ar = av.getBoundingClientRect();
    const x = Math.round(ar.right - hr.left - 9), y = Math.round(ar.top - hr.top - 7);
    if(b.__x !== x || b.__y !== y){ b.style.left = x + 'px'; b.style.top = y + 'px'; b.__x = x; b.__y = y; }
  }
  function unbadge(host, key){ const b = host && host.querySelector(':scope > .edo-pet-mini[data-k="' + key + '"]'); if(b) b.remove(); }
  function paintBadges(){
    if(!inGame()) return;
    const ps = app.players || [];
    document.querySelectorAll('#players-card-container > div').forEach((card, i) => {
      const av = card.querySelector('span.rounded-full');
      if(hasPet(ps[i]) && av) badge(card, av, 'c' + i); else unbadge(card, 'c' + i);
    });
    const foot = g('active-player-footer'), aa = g('active-player-avatar'), cp = ps[app.currentPlayerIdx];
    if(foot && aa){ if(hasPet(cp)) badge(foot, aa, 'a'); else unbadge(foot, 'a'); }
  }

  // ---------- トップページのステータスのアイコンの右上にも🐶 ----------
  function myPet(){
    try{
      const me = ps => (ps || []).find(p => p && !p.isCpu && !p.isCPU) || null;
      if(hasPet(me(app.players))) return true;
      const st = JSON.parse(localStorage.getItem('edogawa_sugoroku_state') || 'null');
      if(st && hasPet(me(st.players))) return true;
      return ((JSON.parse(localStorage.getItem('edogawa_sampo_items_v1') || 'null') || {}).pet | 0) > 0;   // 散歩でもらって、まだ双六に入っていない分
    }catch(e){ return false; }
  }
  let TOP_T = 0, TOP_HAS = false;
  function paintTopPet(){
    const btns = document.querySelectorAll('.edo-account-avatar-button'); if(!btns.length) return;
    const now = Date.now(); if(now - TOP_T > 1500){ TOP_T = now; TOP_HAS = myPet(); }
    btns.forEach(bt => {
      let d = bt.querySelector(':scope > .edo-top-pet');
      if(TOP_HAS && !d){ d = document.createElement('span'); d.className = 'edo-top-pet'; d.textContent = '🐶'; d.setAttribute('aria-hidden', 'true'); bt.appendChild(d); }
      else if(!TOP_HAS && d) d.remove();
    });
  }

  // ---------- 【ver1.7.0】ペットが拾ってくるもの：いま乗っているものより遅いのりもの（🚅のときの🚲など）・空の旅のあいだののりもの・
  //            車椅子🦽のあいだののりものは、意味がないので拾ってきません（ほかのものを拾い直します） ----------
  const VMULT = { '🚲':2, '🚗':3, '🚃':4, '🚅':5 };
  function useless(p, got){
    if(!got || got.kind !== 'veh') return false;
    if(p.wheelchairTurns > 0 || p.isFlying) return true;
    const fly = got.emoji === '🚁' || got.emoji === '✈️';
    if(fly) return false;
    const cur = p.vehicle && !p.isFlying ? (Number(p.vehicle.mult) || 0) : 0;
    return cur >= (VMULT[got.emoji] || 0);
  }
  app.__edoPetFix = function(p, got, roll){
    if(!p || !useless(p, got)) return got;
    for(let i = 0; i < 40; i++){ const g2 = roll(); if(!useless(p, g2)) return g2; }
    return { kind:'money', amount:1000 + Math.floor(Math.random() * 41) * 100 };
  };
  app.__edoPetUseless = useless;

  // ---------- 地図で、プレーヤーの後ろをついていく🐶 ----------
  // 🐶の重なり順：ふだんは施設・ゴール🚩（400）より手前、プレーヤー（1000〜2000）より奥。戻りの1周の間はいちばん手前（3000）
  const PET_Z = 600;
  const PETS = new Map();   // player.id -> { mk, hist:[{t,ll}] }
  const LAG_MS = 650;
  // 🐶の中心は、プレーヤーのコマの中心から 左へ48px・下へ18px（コマの丸は半径32px）
  function petIcon(){ return L.divIcon({ className:'', html:'<div class="edo-map-pet"><span class="pt">🐶</span><span class="pq">⁉️</span></div>', iconSize:[34, 34], iconAnchor:[65, -1] }); }
  // 【ver1.7.0】空の旅（✈️・🚁）のあいだは、のりものの左上の吹き出しの中に小さく🐶（動きません）
  //   吹き出しは絵文字（🗨️）だと端末ごとに口の向きが変わるので、CSSで描きます（口は右下＝のりもの側）
  //   吹き出しの中心は、のりもの（丸の中心）から 左へ62px・上へ26px（「あと◯マス」の吹き出しと重ならない位置）
  function flyIcon(){ return L.divIcon({ className:'', html:'<div class="edo-map-pet-fly"><span class="bb"></span><span class="pd">🐶</span></div>', iconSize:[38, 36], iconAnchor:[19 + 62, 18 + 26] }); }
  function life(o){
    const el = o.mk.getElement && o.mk.getElement(); const pet = el && el.querySelector('.edo-map-pet');
    if(!pet || pet.__life || !window.__EDO_PET_LIFE) return;
    pet.__life = window.__EDO_PET_LIFE(pet, { cx:48, cy:-18, rx:52, ry:34, busy:() => o.running || pet.classList.contains('alert'), onFront:on => { try{ o.mk.setZIndexOffset(on ? 3000 : PET_Z); }catch(e){} } });   // 戻りはプレーヤーより手前
  }
  function follow(){
    try{
      if(!window.L || !app.map || !inGame()){ PETS.forEach(o => { try{ o.mk.remove(); }catch(e){} }); PETS.clear(); return; }
      const ps = app.players || [], now = Date.now(), live = new Set();
      ps.forEach(p => {
        if(!hasPet(p)) return;
        const pm = (app.playerMarkers || [])[p.id]; if(!pm || !pm.getLatLng) return;
        live.add(p.id);
        let o = PETS.get(p.id);
        if(!o || !app.map.hasLayer(o.mk)){ if(o) try{ o.mk.remove(); }catch(e){} o = { mk:L.marker(pm.getLatLng(), { icon:petIcon(), interactive:false, keyboard:false, zIndexOffset:PET_Z }).addTo(app.map), hist:[] }; PETS.set(p.id, o); }
        const fly = !!p.isFlying;
        if(fly !== !!o.fly){
          o.fly = fly; o.hist = [];
          o.mk.setIcon(fly ? flyIcon() : petIcon());   // アイコンを入れかえると、前のしぐさ（周りを回る など）は止まります
          o.mk.setZIndexOffset(fly ? 3000 : PET_Z);
        }
        if(fly){ o.mk.setLatLng(pm.getLatLng()); return; }   // 空の上では、のりものにくっついたまま
        life(o);
        const ll = pm.getLatLng(); o.hist.push({ t:now, ll });
        while(o.hist.length > 2 && now - o.hist[1].t > LAG_MS) o.hist.shift();
        const back = o.hist[0].ll;    // 少し前にいた場所（後ろからついてくる）
        if(!o.running) o.mk.setLatLng(back);
      });
      PETS.forEach((o, id) => { if(!live.has(id)){ try{ o.mk.remove(); }catch(e){} PETS.delete(id); } });
    }catch(e){}
  }
  // ---------- 拾ってくるときの演出（散歩モードと同じ） ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  app.__edoPetRunFx = async function(p){
    try{
      follow();
      const o = PETS.get(p && p.id); if(!o || o.fly) return;   // 空の旅のあいだは走っていきません（吹き出しの中のまま）
      const el = o.mk.getElement && o.mk.getElement(); const pet = el && el.querySelector('.edo-map-pet'); if(!pet) return;
      const r = pet.getBoundingClientRect(), W = innerWidth, H = innerHeight;
      if(r.right < 0 || r.left > W || r.bottom < 0 || r.top > H) return;      // 画面に見えていないときは演出なし
      o.running = true;
      try{ pet.__life && pet.__life.stop(); }catch(e){}
      pet.classList.add('alert'); await sleep(1100); pet.classList.remove('alert');
      const fx = document.createElement('div'); fx.className = 'edo-map-pet run'; fx.innerHTML = '<span class="pt">🐶</span>';
      fx.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;z-index:2147480000;';
      document.body.appendChild(fx); pet.style.visibility = 'hidden';
      const side = Math.floor(Math.random() * 4); let tx = 0, ty = 0;
      if(side === 0) tx = -(r.right + 30); else if(side === 1) tx = W - r.left + 30; else if(side === 2) ty = -(r.bottom + 30); else ty = H - r.top + 30;
      if(side < 2) ty = (Math.random() - 0.5) * H * 0.5; else tx = (Math.random() - 0.5) * W * 0.6;
      fx.classList.toggle('flip', tx > 0);
      fx.style.transition = 'transform .7s cubic-bezier(.5,0,.9,.6)'; void fx.offsetWidth; fx.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
      await sleep(760); fx.style.visibility = 'hidden'; await sleep(1000);
      fx.style.visibility = ''; fx.classList.toggle('flip', tx < 0);
      fx.style.transition = 'transform .7s cubic-bezier(.1,.4,.5,1)'; fx.style.transform = 'translate(0,0)';
      await sleep(760);
      fx.remove(); pet.style.visibility = ''; o.running = false;
    }catch(e){ console.warn('[pet fx]', e); }
  };
  setInterval(() => { try{ paintBadges(); follow(); paintTopPet(); }catch(e){} }, 120);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v219 ==== */
try{

/* 【ver1.7.0】双六画面の右下のボタン（🏠不動産を購入・🌳緑道を利用する など）を、
   「🎒 アイテム」「📅 今日のイベント」と同じ横幅・縦幅・同じデザイン（色違い）で、アイテムの上に積み上げます。
   （これまでは「🎒 アイテム」に重なって隠れることがありました） */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const g = id => document.getElementById(id);
  const vis = e => !!(e && e.isConnected && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 10);
  const PRIO = ['pr', 'go', 'st', 'gw', 'pa', 'fi'];   // 場所が足りないときに残す順
  let hid = new Set();
  function place(){
    const el = g('edo-use-btns'); if(!el || !el.classList.contains('show')){ hid.clear(); return; }
    const row = g('edo-footer-top-row'), it = g('edo-item-btn'), td = g('edo-today-btn');
    if(it && it.style.translate){ it.style.translate = ''; it.style.zIndex = ''; }   // 以前の「アイテムを上へずらす」処理はやめます
    const ref = vis(it) ? it : vis(td) ? td : null; if(!row || !ref) return;
    const R = row.getBoundingClientRect(), B = ref.getBoundingClientRect(), cs = getComputedStyle(ref);
    const GAP = 6, H = Math.round(B.height);
    // 上に置ける数（ヘッダーのボタン・ステータス枠より下まで）
    let top = 0;
    const tools = g('game-header-tools'); if(tools){ const r = tools.getBoundingClientRect(); if(r.height > 0) top = Math.max(top, r.bottom); }
    const lim = Math.max(1, Math.floor((B.top - GAP - top - 4) / (H + GAP)));
    hid.forEach(b => { b.style.display = ''; }); hid.clear();
    const btns = [...el.querySelectorAll('button[data-use]')];
    const on = btns.filter(b => b.style.display !== 'none');
    if(on.length > lim){
      on.sort((a, b) => PRIO.indexOf(a.dataset.use) - PRIO.indexOf(b.dataset.use)).slice(lim).forEach(b => { b.style.display = 'none'; hid.add(b); });
    }
    const set = (k, v) => { if(el.style[k] !== v) el.style[k] = v; };
    set('width', Math.round(B.width) + 'px');
    set('right', Math.round(R.right - B.right) + 'px');
    set('bottom', Math.round(R.bottom - B.top + GAP) + 'px');
    set('gap', GAP + 'px');
    btns.forEach(b => {
      const st = b.style;
      if(st.height !== H + 'px') st.height = H + 'px';
      if(st.borderRadius !== cs.borderRadius) st.borderRadius = cs.borderRadius;
      if(st.fontSize !== cs.fontSize) st.fontSize = cs.fontSize;
    });
  }
  // 本体の並べ直し（place）が走ったあとにも整えます
  const tick = () => { try{ place(); }catch(e){} };
  setInterval(tick, 150);
  // 「#edo-use-btns」が表示されたり、ボタンが出し入れされた瞬間にも整えます（ちらつき防止）
  let watched = null;
  setInterval(() => {
    const el = g('edo-use-btns'); if(!el || el === watched) return; watched = el;
    try{ new MutationObserver(tick).observe(el, { attributes:true, attributeFilter:['class'], subtree:false }); }catch(e){}
    try{ el.querySelectorAll('button').forEach(bt => new MutationObserver(tick).observe(bt, { attributes:true, attributeFilter:['style'] })); }catch(e){}
  }, 300);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v180-savesafe ==== */
try{

// 【v1.8.0】「前回の続き」を守ります
//   これまで：続きの読み込みで何かエラーが1つでも起きると、セーブデータを消して、だまって新しいゲームを始めていました
//            （自分の所持金・ゴール数などはプロフィールから引き継ぐため、CPUとターンだけが最初にもどったように見えます）
//   これから：・読み込めなかったときは、データを消さずに残し「もう一度読み込む／新しく始める」を選んでもらいます
//            ・新しいゲームを始める前・読み込めなかったとき・プレイ中（10分ごと）に、「前回の続き」を自動でバックアップ（最大6つ。端末の中の IndexedDB）
//            ・何が起きたかを エラーログ と「保存の記録」に残します（あとで原因を調べられるように）
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const SOLO = (window.__EDOGAWA_SAVE_KEYS && window.__EDOGAWA_SAVE_KEYS.solo) || 'edogawa_sugoroku_state';
  const INC = 'edogawa_save_incident_v1', MAXB = 6;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const log = (m, d) => { try{ window.EdoLog && EdoLog.add('記録', m, d); }catch(e){} };
  // ---- 保存の記録（なにが起きたか）----
  function incident(kind, msg, detail){
    try{ const L = JSON.parse(localStorage.getItem(INC) || '[]') || []; L.push({ t:new Date().toLocaleString('ja-JP'), at:Date.now(), kind, msg:String(msg || '').slice(0, 300), d:String(detail || '').slice(0, 900) }); localStorage.setItem(INC, JSON.stringify(L.slice(-30))); }catch(e){}
    log('💾 ' + kind + '：' + msg, detail);
  }
  // ---- バックアップ（IndexedDB：大きなデータも入ります）----
  let dbp = null;
  function db(){ if(dbp) return dbp; dbp = new Promise((ok, ng) => { try{ const r = indexedDB.open('edogawa_backup_v1', 1); r.onupgradeneeded = () => { try{ r.result.createObjectStore('saves', { keyPath:'id', autoIncrement:true }); }catch(e){} }; r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); }catch(e){ ng(e); } }); return dbp; }
  function summary(raw){
    try{ const o = JSON.parse(raw); const ps = Array.isArray(o.players) ? o.players : []; const me = ps.find(p => p && !p.isCpu) || ps[0] || {};
      return { turn:Number(o.turnCount) || 0, dest:(o.currentDestination && o.currentDestination.name) || '', me:me.name || '', money:Number(me.money) || 0, goals:Number(me.goals) || 0, cpus:ps.filter(p => p && p !== me).map(p => p.name).join('・'), savedAt:Number(o.savedAt) || 0, id:o.edoGameId || '' };
    }catch(e){ return { broken:true }; }
  }
  async function putBackup(reason, raw){
    if(!raw) return false;
    const sm = summary(raw);
    try{
      const d = await db();
      const all = await new Promise((ok, ng) => { const q = d.transaction('saves').objectStore('saves').getAll(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ng(q.error); });
      // まったく同じ中身は重ねて残しません
      if(all.some(b => b.raw && b.raw.length === raw.length && b.sm && b.sm.savedAt === sm.savedAt)) return true;
      await new Promise((ok, ng) => { const tx = d.transaction('saves', 'readwrite'), st = tx.objectStore('saves'); st.add({ t:Date.now(), reason, sm, raw });
        all.sort((a, b) => a.t - b.t).slice(0, Math.max(0, all.length + 1 - MAXB)).forEach(b => st.delete(b.id)); tx.oncomplete = ok; tx.onerror = () => ng(tx.error); });
      return true;
    }catch(e){ incident('バックアップ失敗', e && e.message || e); return false; }
  }
  async function listBackups(){ try{ const d = await db(); return await new Promise((ok, ng) => { const q = d.transaction('saves').objectStore('saves').getAll(); q.onsuccess = () => ok((q.result || []).sort((a, b) => b.t - a.t)); q.onerror = () => ng(q.error); }); }catch(e){ return []; } }
  app.__edoBackupSave = function(reason){ let raw = null; try{ raw = localStorage.getItem(SOLO); }catch(e){} if(raw) putBackup(reason, raw); return !!raw; };
  app.__edoListSaveBackups = listBackups;
  // ---- プレイ中も、10分ごと（またはターンが3つ進むごと）にバックアップ ----
  let lastAt = 0, lastTurn = -99;
  const origSave = app.saveGameState;
  if(typeof origSave === 'function'){
    app.saveGameState = function(){
      const r = origSave.apply(this, arguments);
      try{
        if(r && !app.isMultiplayer && !app.__edoMiniTesting){
          const t = Number(app.turnCount) || 0;
          if(Date.now() - lastAt > 10 * 60e3 || Math.abs(t - lastTurn) >= 3){ lastAt = Date.now(); lastTurn = t; setTimeout(() => app.__edoBackupSave('auto'), 400); }
        }
      }catch(e){}
      return r;
    };
  }
  const origClear = app.settingsClearSaves;
  if(typeof origClear === 'function') app.settingsClearSaves = function(){ try{ app.__edoBackupSave('clear'); incident('データ削除', '設定から「データを消す」が選ばれました'); }catch(e){} return origClear.apply(this, arguments); };
  // ---- 続きを読み込めなかったとき（データは消しません）----
  app.__edoResumeTrouble = function(kind, raw, err){
    const msg = kind === 'invalid' ? '前回の続きのデータの形が正しくありませんでした' : ('前回の続きの読み込み中にエラー：' + (err && err.message || err));
    incident('続きを読み込めませんでした', msg, (err && err.stack) || (raw ? JSON.stringify(summary(raw)) : 'データなし'));
    if(raw) putBackup(kind === 'invalid' ? 'resume-invalid' : 'resume-error', raw);
    // 形がこわれているデータだけは、バックアップしてから外します（何度も失敗しないように）。エラーのときは残します
    if(kind === 'invalid'){ try{ localStorage.removeItem(SOLO); }catch(e){} }
    try{ app.isRolling = false; app.miniGameActive = false; }catch(e){}
    try{ document.getElementById('lobby-screen')?.classList.remove('hidden'); }catch(e){}
    try{ app.checkSaveData && app.checkSaveData(); }catch(e){}
    showTrouble(kind, msg, !!raw);
  };
  function modal(html){
    let el = document.getElementById('edo-savesafe'); if(!el){ el = document.createElement('div'); el.id = 'edo-savesafe'; el.setAttribute('data-edo-norc', '1'); document.body.appendChild(el); }
    el.innerHTML = '<div class="ss-box">' + html + '</div>'; el.classList.add('show'); return el;
  }
  const close = () => document.getElementById('edo-savesafe')?.classList.remove('show');
  function showTrouble(kind, msg, had){
    const el = modal('<div class="ss-ic">💾</div><div class="ss-t">前回の続きを読み込めませんでした</div>' +
      '<div class="ss-s">' + (kind === 'invalid' ? 'データの形が正しくなかったため、バックアップに移しました。' : 'データは消さずに残しています。もう一度読み込むと、続きから遊べることがあります。') + '<br><small>' + esc(msg) + '</small></div>' +
      '<div class="ss-btns">' + (kind !== 'invalid' && had ? '<button type="button" class="go" data-a="retry">もう一度読み込む</button>' : '') +
      '<button type="button" class="sub" data-a="bak">バックアップから戻す</button><button type="button" class="sub" data-a="new">新しく始める</button><button type="button" class="no" data-a="x">閉じる</button></div>');
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; close();
      if(a === 'retry') app.resumeSoloGame && app.resumeSoloGame();
      else if(a === 'new') app.startGame && app.startGame({ force:true });
      else if(a === 'bak') app.openSaveBackups(); });
  }
  const RS = { auto:'プレイ中の自動', new:'新しいゲームの前', 'resume-error':'読み込みエラーのとき', 'resume-invalid':'データの形が正しくないとき', clear:'データを消す前', 'before-restore':'戻す前の状態' };
  app.openSaveBackups = async function(){
    const L = await listBackups();
    const yen = v => (Math.round(v / 1000) / 10).toLocaleString('ja-JP') + '万';
    const el = modal('<div class="ss-ic">💾</div><div class="ss-t">「前回の続き」のバックアップ</div>' +
      '<div class="ss-s">この端末の中に、自動で残した「前回の続き」です（新しい順・最大' + MAXB + 'つ）。戻すと、いまの続きもバックアップしてから入れかえます。</div>' +
      '<div class="ss-list">' + (L.length ? L.map((b, i) => { const s = b.sm || {}; return '<div class="ss-it"><div><b>' + esc(new Date(b.t).toLocaleString('ja-JP')) + '</b>（' + esc(RS[b.reason] || b.reason) + '）<br>' +
        (s.broken ? 'データの形がこわれています' : (s.turn + 'ターン・目的地：' + esc(s.dest) + '<br>' + esc(s.me) + '：' + yen(s.money) + '・' + s.goals + 'ゴール<br><small>' + esc(s.cpus) + '</small>')) + '</div>' +
        (s.broken ? '' : '<button type="button" class="go" data-i="' + i + '">この時点に戻す</button>') + '</div>'; }).join('') : '<div class="ss-s">まだバックアップはありません</div>') + '</div>' +
      '<div class="ss-btns"><button type="button" class="no" data-a="x">閉じる</button></div>');
    el.querySelector('[data-a="x"]').onclick = close;
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => {
      const bk = L[Number(b.dataset.i)]; if(!bk) return;
      if(!confirm(new Date(bk.t).toLocaleString('ja-JP') + ' の時点（' + ((bk.sm && bk.sm.turn) || 0) + 'ターン）に戻しますか？')) return;
      let cur = null; try{ cur = localStorage.getItem(SOLO); }catch(e){}
      if(cur) await putBackup('before-restore', cur);
      try{ localStorage.setItem(SOLO, bk.raw); }catch(e){ alert('戻せませんでした：' + (e && e.message || e)); return; }
      incident('バックアップから戻しました', new Date(bk.t).toLocaleString('ja-JP') + '・' + ((bk.sm && bk.sm.turn) || 0) + 'ターン');
      location.reload();
    });
  };
  const st = document.createElement('style');
  st.textContent = '#edo-savesafe{position:fixed;inset:0;z-index:2147483640;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.66)}#edo-savesafe.show{display:flex}' +
    '#edo-savesafe .ss-box{width:min(420px,100%);max-height:88vh;overflow:auto;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:18px;padding:18px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6)}' +
    '#edo-savesafe .ss-ic{font-size:40px}#edo-savesafe .ss-t{font-weight:900;font-size:17px;margin:6px 0}#edo-savesafe .ss-s{font-size:13px;line-height:1.7;color:#cbd5e1}#edo-savesafe small{color:#94a3b8}' +
    '#edo-savesafe .ss-list{margin-top:10px;text-align:left}#edo-savesafe .ss-it{display:flex;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid #1e293b;padding:9px 0;font-size:12px;line-height:1.6}' +
    '#edo-savesafe .ss-btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}#edo-savesafe button{border:0;border-radius:12px;padding:11px 12px;font-weight:900;font-size:14px}' +
    '#edo-savesafe .go{background:#f59e0b;color:#111827;white-space:nowrap}#edo-savesafe .ss-it .go{padding:8px 10px;font-size:12px}#edo-savesafe .sub{background:#1e293b;color:#e2e8f0}#edo-savesafe .no{background:transparent;color:#94a3b8}';
  document.head.appendChild(st);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v180-mini2d ==== */
try{

// 【v1.8.0】検証用メニュー「🧩 2Dミニゲーム確認」：低スペックのスマホ向けの2D版（Three.js を使わない版）を試します
//   ・江戸川競艇は、低スペックの端末ではすでに2D版（本番）。ほかはまだ本番では使いません（ここから試すだけ）
//   ・ここから開いたときだけ window.__EDO_MINI_FORCE_2D を立て、minigames.html が2D版を読み込みます
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  // st：done＝2D版あり、soon＝これから、hard＝2Dでは同じルールにできない（作り直しが必要）
  const LIST = [
    { k:'boat',     ic:'🚤', n:'江戸川競艇',                 st:'rel',  note:'低スペックの端末では2Dのレース' },
    { k:'bus',      ic:'🚌', n:'江戸川GoGoバス乗車',          st:'rel',  note:'真上から見た車庫と乗り場。ルールは同じ' },
    { k:'bowling',  ic:'🎳', n:'江戸川ボーリング部',          st:'rel',  note:'真上から見た縦のレーン。3フレーム・点数は同じ' },
    { k:'fishing',  ic:'🎣', n:'えどがわ釣りスポット',        st:'rel',  note:'同じ視点の絵で。投げる・巻く・ゲージは同じ' },
    { k:'canoe',    ic:'🚣', n:'新左近川カヌー大会',          st:'rel',  note:'上から見たコースを縦に進む。パドル・岩・横転・順位は同じ' },
    { k:'plane',    ic:'✈️', n:'江戸川飛行隊',                st:'rel',  note:'後ろから見た空と街を絵で。離陸・横風の着陸・点数は同じ' },
    { k:'bicycle',  ic:'🚴', n:'爆走！親水緑道SeSeラギー',    st:'rel',  note:'上から見た縦スクロールの緑道。ハンドル・ジャンプ・アイテムは同じ' },
    { k:'toilet',   ic:'🚻', n:'公園トイレ脱出大作戦',        st:'rel',  note:'個室の中を同じ視点の絵で。見回す・拾う・使う・10通りの脱出は同じ' },
    { k:'train',    ic:'🚃', n:'電車運転シミュレーター',      st:'rel',  note:'運転台・外からの景色を絵で（低スペックの端末は30コマ/秒で軽く）。マスコン・ATC・停止位置は同じ' },
    { k:'delivery', ic:'🛵', n:'江戸川出前ライダー',          st:'rel',  note:'真上から見た町（進む向きが上）。信号は右上に表示。運転・配達・点数は同じ' },
    { k:'mart',     ic:'🛒', n:'Edogawaマート 日雇いバイト',  st:'rel',  note:'真上から見たお店（全体が1画面）。補充・お客さん・60秒・給料は同じ' },
    { k:'hide',     ic:'🕵️', n:'区長を探せ！（新庁舎かくれんぼ）', st:'rel',  note:'ドラクエのような見下ろしの2D。1階・2階（エスカレーター・階段・エレベーター）。60秒・賞金は同じ' },
    { k:'fight',    ic:'🥊', n:'江戸川街道 闘魂ロード',       st:'rel',  note:'ファミコンの格闘ゲームのような横から見たドット絵。技・体力・賞金は同じ' }
  ];
  const TAG = { rel:['公開中', '#16a34a'], done:['2D版あり', '#0284c7'], soon:['これから', '#64748b'], hard:['作り直し', '#b45309'] };
  function open2DMiniTest(){
    let el = document.getElementById('edo-mini2d');
    if(!el){ el = document.createElement('div'); el.id = 'edo-mini2d'; el.setAttribute('data-edo-norc', '1'); document.body.appendChild(el); }
    el.innerHTML = '<div class="m2-box"><div class="m2-h">🧩 2Dミニゲーム確認</div>' +
      '<div class="m2-s">低スペックのスマホ向けの2D版（Three.js を使わない版）です。v1.8.0 から、スペックが低い端末（または画質「軽い」）では自動でこの2D版になります。ここでは、ふつうの端末でも2D版を試せます（所持金100万円の仮のプレイヤー・本番の保存データには触りません）。</div>' +
      '<div class="m2-list">' + LIST.map(it => {
        const t = TAG[it.st], ok = it.st === 'rel' || it.st === 'done';
        return '<button type="button" class="m2-b' + (ok ? '' : ' off') + '" data-k="' + it.k + '"' + (ok ? '' : ' disabled') + '><span class="ic">' + it.ic + '</span><span class="tx"><b>' + esc(it.n) + '</b><small>' + esc(it.note) + '</small></span><span class="tg" style="background:' + t[1] + '">' + t[0] + '</span></button>';
      }).join('') + '</div><button type="button" class="m2-x">閉じる</button></div>';
    el.classList.add('show');
    el.querySelector('.m2-x').onclick = () => el.classList.remove('show');
    el.onclick = ev => { if(ev.target === el) el.classList.remove('show'); };
    el.querySelectorAll('.m2-b:not(.off)').forEach(b => b.onclick = () => run2D(b.dataset.k));
  }
  function run2D(k){
    const el = document.getElementById('edo-mini2d'); if(el) el.classList.remove('show');
    try{ document.getElementById('edo-dev-menu-modal')?.classList.remove('show'); }catch(e){}
    if(typeof app.__edoRunMiniTest !== 'function'){ alert('この版では2Dミニゲーム確認を開けません'); return; }
    window.__EDO_MINI_FORCE_2D = true;
    // 電車は、画面が開くまで少し時間がかかるので、そのあいだトップページが見えないように おおいをかけます
    if(k === 'train'){
      let cv = document.getElementById('edo-mini2d-cover');
      if(!cv){ cv = document.createElement('div'); cv.id = 'edo-mini2d-cover'; cv.setAttribute('data-edo-norc', '1'); document.body.appendChild(cv); }
      cv.innerHTML = '<div>🚃<br>電車運転シミュレーターを準備中…</div>'; cv.classList.add('show');
      const t0 = Date.now();
      const chk = setInterval(() => { const ov = document.getElementById('regional-mini-overlay'); if((ov && !ov.classList.contains('hidden')) || Date.now() - t0 > 12000){ clearInterval(chk); cv.classList.remove('show'); } }, 150);
    }
    app.__edoRunMiniTest(k, { onEnd:() => { window.__EDO_MINI_FORCE_2D = false; open2DMiniTest(); } });
  }
  app.open2DMiniTest = open2DMiniTest;
  window.__EDOGAWA_MINI2D_LIST = LIST;
  const st = document.createElement('style');
  st.textContent = '#edo-mini2d-cover{position:fixed;inset:0;z-index:2147483100;display:none;align-items:center;justify-content:center;background:#020617;color:#e2e8f0;font-weight:900;font-size:15px;text-align:center;line-height:2.2}#edo-mini2d-cover.show{display:flex}' +
    '#edo-mini2d{position:fixed;inset:0;z-index:2147483200;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(2,6,23,.6)}#edo-mini2d.show{display:flex}' +
    '#edo-mini2d .m2-box{width:min(440px,96vw);max-height:90vh;display:flex;flex-direction:column;background:#0f172a;color:#f8fafc;border:2px solid rgba(56,189,248,.5);border-radius:18px;padding:14px;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.5)}' +
    '#edo-mini2d .m2-h{font-size:17px;font-weight:900;text-align:center;color:#7dd3fc}#edo-mini2d .m2-s{font-size:11.5px;font-weight:700;opacity:.85;line-height:1.5;margin:6px 0 10px}' +
    '#edo-mini2d .m2-list{overflow-y:auto;display:flex;flex-direction:column;gap:7px}' +
    '#edo-mini2d .m2-b{display:flex;align-items:center;gap:9px;text-align:left;padding:9px 10px;border-radius:12px;border:1.5px solid #334155;background:#1e293b;color:inherit}' +
    '#edo-mini2d .m2-b.off{opacity:.55}#edo-mini2d .m2-b .ic{font-size:24px;flex:none;width:30px;text-align:center}#edo-mini2d .m2-b .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '#edo-mini2d .m2-b b{font-size:13.5px;font-weight:900}#edo-mini2d .m2-b small{font-size:10.5px;font-weight:700;opacity:.8;line-height:1.35}' +
    '#edo-mini2d .m2-b .tg{flex:none;font-size:10px;font-weight:900;color:#fff;border-radius:99px;padding:3px 8px}' +
    '#edo-mini2d .m2-x{margin-top:10px;padding:11px;border-radius:12px;border:0;background:#334155;color:#fff;font-size:14px;font-weight:900}';
  document.head.appendChild(st);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v220 ==== */
try{

/* 【ver1.7.0】ゴールのしやすさ（CPUに勝てない、というレビューへの対応）
   ・最初の10ゴール（だれかが目的地に着いた回数）のうち8回は、人間のプレーヤーが先にゴールできるようにします
     （1・2回目は必ず人間。のこり8回のうち2回だけ、CPUにも本気を出させます）
   ・11回目からは、目的地ごとに50%で人間のプレーヤーが先にゴールできるようにします
   ・「人間に勝たせる」目的地では、CPUは
       ① 人間より先に進んでいるときは、サイコロが小さい目になりやすい
       ② ゴールに届く目が出ても（乗り物・ロケットなどでも）、ゴールの2マス手前で止まる
     のどちらかで、人間より先にゴールしません（人間がゴールすれば、その目的地は終わりです）
     ※【v1.8.1】CPUがすでに残り1〜2マスのときは止めず、ゴールさせます
   ・回数は端末に記録します（このしくみを入れたときから数えます） */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const KEY = 'edogawa_assist_v1';
  const FIRST = 10, FIRST_WIN = 8, LATER_RATE = 0.5, KEEP = 2;
  const ld = () => { try{ return JSON.parse(localStorage.getItem(KEY) || 'null') || null; }catch(e){ return null; } };
  const sv = o => { try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} };
  function state(){
    let o = ld();
    if(!o || typeof o !== 'object') o = {};
    if(!Number.isFinite(o.legs)) o.legs = 0;
    if(!Array.isArray(o.plan) || o.plan.length !== FIRST){
      // 1・2回目は必ず人間。3〜10回目のうち2回だけCPUにも勝つチャンス
      const rest = []; for(let i = 0; i < FIRST - 2; i++) rest.push(i < FIRST_WIN - 2);
      for(let i = rest.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      o.plan = [true, true].concat(rest);
    }
    return o;
  }
  const isCpu = p => !!(p && p.isCpu && !p.remoteHuman);
  const humans = () => (app.players || []).filter(p => p && !isCpu(p));
  // CPUと人間が両方いるゲームだけ（オンラインの参加側では動かしません）
  const applies = () => { const ps = app.players || []; return ps.some(isCpu) && humans().length > 0 && !(app.isMultiplayer && !app.isHost) && !document.body.classList.contains('edo-visited-only'); };
  const legKey = () => { const d = app.currentDestination; return String(app.edoGameId || '') + '|' + String(app.goalNodeIdx) + '|' + (d ? d.name + '@' + d.lat + ',' + d.lng : ''); };
  // いまの目的地は「人間に勝たせる」か（目的地ごとに1回だけ決めます）
  function humanWins(){
    if(!applies()) return false;
    const o = state(), k = legKey();
    if(!o.cur || o.cur.key !== k){
      const win = o.legs < FIRST ? !!o.plan[o.legs] : Math.random() < LATER_RATE;
      o.cur = { key:k, win, n:o.legs + 1 }; sv(o);
    }
    return !!o.cur.win;
  }
  const remain = p => { try{ const r = app.remainingSquares(p); return r == null ? Infinity : r; }catch(e){ return Infinity; } };
  const bestHuman = () => Math.min(...humans().map(remain));

  // ① サイコロ：人間より先（または近く）にいるCPUは、小さい目になりやすい
  const origBias = app.__edoBiasRoll;
  app.__edoBiasRoll = function(p, raw){
    let r = raw;
    try{ if(typeof origBias === 'function') r = origBias.call(app, p, raw); }catch(e){}
    try{
      if(isCpu(p) && humanWins()){
        const me = remain(p), hu = bestHuman();
        if(me <= hu + 6) r = Math.random() < 0.8 ? 1 : Math.min(r, 2);
      }
    }catch(e){}
    return r;
  };
  // ② ゴールに届く動きは、ゴールの2マス手前で止めます（乗り物・ロケット・🉐・空の旅でも）
  const origMove = app.movePlayerSteps;
  if(typeof origMove === 'function'){
    app.movePlayerSteps = function(player, totalSteps, ...rest){
      try{
        if(isCpu(player) && totalSteps > 0 && humanWins()){
          const avail = remain(player);
          // 【v1.8.1】すでに残り2マス以内なら止めません（1マス手前でずっと進まないように見えるため。そのままゴールさせます）
          if(Number.isFinite(avail) && avail > KEEP && totalSteps >= avail){
            const capped = Math.max(0, avail - KEEP);
            if(capped !== totalSteps){
              const k = legKey();   // ログは目的地ごとに1回だけ
              if(player.__assistLog !== k){ player.__assistLog = k; try{ app.addLog && app.addLog('🐢 ' + player.name + ' は ゴールの手前で ひと休み'); }catch(e){} }
              totalSteps = capped;
            }
          }
        }
      }catch(e){}
      return origMove.call(this, player, totalSteps, ...rest);
    };
  }
  // ゴールしたら回数を数えます
  const origGoal = app.handleGoalReach;
  if(typeof origGoal === 'function'){
    app.handleGoalReach = function(player){
      const first = !this.goalHandledThisLeg;
      const r = origGoal.apply(this, arguments);
      try{
        if(first && applies()){
          const o = state();
          o.legs += 1; o.cur = null;
          o.humanGoals = (o.humanGoals | 0) + (isCpu(player) ? 0 : 1);
          sv(o);
        }
      }catch(e){}
      return r;
    };
  }
  app.__edoAssist = { state, humanWins, reset:() => sv(null) };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-medical ==== */
try{

/* 【ver1.8.1】医療機関：厚生労働省「医療情報ネット」オープンデータ（2026年6月1日時点・江戸川区）
   ・場所マスタの mhlw の記録から、病院・診療所（🏥）・歯科（🦷）・薬局（💊）・助産所（🤱）を地図・近くの施設に出します
   ・すでにある同じ場所（区のデータ・ゲームのデータ）には、診療科目・診療時間・休診日だけを付けます（重ねて出しません）
   ・施設の詳細に「診療科目」と、曜日ごとの診療時間の表（●診療／▲一部の科だけ／／休診）を出します */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const FILE = 'edogawa-medical.json';
  const EMO = { hospital:'🏥', clinic:'🏥', dental:'🦷', pharmacy:'💊', josan:'🤱' };
  const W = { hospital:1, clinic:1.05, dental:1.15, pharmacy:1.1, josan:1.2 };
  const DAYS = ['月','火','水','木','金','土','日','祝'];
  const CREDIT = '出典：厚生労働省「医療情報ネット」オープンデータ（2026年6月1日時点）を加工して作成';
  const nk = s => String(s || '').normalize('NFKC').replace(/[\s　・()（）]/g, '');
  const near = (a, b) => { const t = Math.PI / 180, x = (b.lng - a.lng) * t * Math.cos((a.lat + b.lat) / 2 * t), y = (b.lat - a.lat) * t; return Math.sqrt(x * x + y * y) * 6371000; };
  let loaded = null, byName = new Map();
  function allLists(){ try{ return app._facilityPoiGroups().map(g => g[0]).filter(Array.isArray); }catch(e){ return []; } }
  app.loadMedicalData = function(){
    if(loaded) return loaded;
    loaded = (async () => {
      let data = null;
      try{ data = await app.fetchDataFile(FILE); }catch(e){ data = null; }
      const groups = data && data.groups;
      if(!groups){ console.info('医療機関のデータは読み込めませんでした'); return false; }
      const L = window.__EDOGAWA_MED_LISTS || {};
      const lists = allLists();
      let merged = 0, added = 0;
      Object.keys(groups).forEach(kind => {
        const into = L[kind]; if(!into) return;
        (groups[kind] || []).forEach(r => {
          const lat = +r.lat, lng = +r.lng; if(!r.name || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
          const names = new Set([r.name].concat(r.alias || []).map(nk));
          let hit = null;
          for(const list of lists){ hit = list.find(x => x && names.has(nk(x.name)) && Number.isFinite(x.lat) && near(x, { lat, lng }) < 300); if(hit) break; }
          if(hit){
            if(!hit.med || hit.med['区分'] !== '病院') hit.med = r.med;   // 1つの場所に病院と健診センターがあるときは「病院」を残す
            if(!hit.url && r.url) hit.url = r.url;
            if(!hit.address && r.address) hit.address = '江戸川区' + r.address;
            hit.fromMhlw = true; byName.set(nk(hit.name), hit); merged++;
            return;
          }
          const item = { name:r.name, lat, lng, address:r.address ? '江戸川区' + r.address : '', tel:'', url:r.url || '', photo:'', emoji:EMO[kind] || '🏥', w:W[kind] || 1, med:r.med, fromMhlw:true, mhlwNew:true };
          into.push(item); byName.set(nk(item.name), item); added++;
        });
      });
      const dup = dedupe(L);
      window.__edoMedLoaded = true;   // これからは、病院ジャンプは医療情報ネットの区分が「病院」のところだけ
      app._facilityPoiCache = null;
      try{ app.map && app.renderFacilityMarkers && app.renderFacilityMarkers(true); }catch(e){}
      console.info(`医療機関（医療情報ネット）を読み込みました：追加 ${added}件・すでにある場所に情報 ${merged}件・重なりをまとめた ${dup}件`);
      return true;
    })();
    return loaded;
  };
  // 【同じ病院が2つ出ないように】区のデータ・ゲームのデータ・医療情報ネットで名前の書き方がちがう同じ医療機関（80m以内で、法人名などを除いた名前の片方がもう片方を含む）を1つにまとめます
  //  残す名前：不動産で持っている名前 → 短い名前（「日本私立学校振興・共済事業団東京臨海病院」と「東京臨海病院」なら「東京臨海病院」）
  const core = s => { let t = String(s || '').normalize('NFKC').replace(/[\s　]/g, ''); for(let i = 0; i < 2; i++) t = t.replace(/^\((医|福|特養|社)\)/, '').replace(/^(医療法人社団|医療法人財団|医療法人|社会福祉法人|社会医療法人|一般社団法人|一般財団法人|公益社団法人|公益財団法人|日本私立学校振興・共済事業団)/, ''); return t.replace(/^[^\s]{1,6}?会(?=.{3,}(病院|医院|クリニック|診療所))/, '').replace(/[・()（）]/g, ''); };
  // 名前が変わった病院（ゲームのデータの古い名前 → いまの名前。同じ建物・同じホームページで確かめたもの）
  const RENAMED = { '(医)茜会西村記念病院':'東京心臓不整脈病院', '東京さくら病院':'タムスさくら病院江戸川', '片山病院':'江戸川メディケア病院', '(医)岩井医療財団岩井整形外科内科病院':'岩井整形外科病院' };
  function ownedNames(){
    const s = new Set();
    const add = list => (list || []).forEach(p => (p && Array.isArray(p.properties) ? p.properties : []).forEach(x => x && x.name && s.add(x.name)));
    try{ add(app.players); }catch(e){}
    try{ const st = JSON.parse(localStorage.getItem('edogawa_sugoroku_state') || 'null'); add(st && st.players); }catch(e){}
    return s;
  }
  function dedupe(L){
    const lists = [L.hospital, L.er].filter(Array.isArray).filter((a, i, A) => A.indexOf(a) === i);
    const items = [];
    lists.forEach(list => list.forEach(x => { if(x && Number.isFinite(x.lat) && x.name) items.push({ x, list }); }));
    const owned = ownedNames();
    const gone = new Set(); let n = 0;
    for(let i = 0; i < items.length; i++){
      const a = items[i]; if(gone.has(a.x)) continue;
      const ka = core(a.x.name); if(ka.length < 3) continue;
      for(let j = i + 1; j < items.length; j++){
        const b = items[j]; if(gone.has(b.x) || a.x === b.x) continue;
        const kb = core(b.x.name); if(kb.length < 3) continue;
        const dist = near(a.x, b.x);
        const ren = RENAMED[a.x.name] === b.x.name ? 'b' : RENAMED[b.x.name] === a.x.name ? 'a' : '';
        const same = ka === kb || ka.includes(kb) || kb.includes(ka);
        // 同じ名前（片方を含む）で80m以内／病院どうしなら1.5km以内（ゲームのデータの位置が古いことがあるため）／名前が変わった病院は300m以内
        if(!((same && dist <= 80) || (same && /病院$/.test(ka) && /病院$/.test(kb) && dist <= 1500) || (ren && dist <= 300))) continue;
        // 残すほう：不動産で持っている名前 → 新しい名前（名前が変わった病院）→ 短い名前
        const score = o => (owned.has(o.x.name) ? 0 : 1e6) + (ren && ((ren === 'b' && o === a) || (ren === 'a' && o === b)) ? 1e3 : 0) + String(o.x.name).length;
        const keep = score(a) <= score(b) ? a : b, drop = keep === a ? b : a;
        const k = keep.x, d = drop.x;
        if(!k.med || (d.med && d.med['区分'] === '病院' && k.med['区分'] !== '病院')) k.med = k.med && k.med['区分'] === '病院' ? k.med : (d.med || k.med);
        // 位置：ゲームのデータ（手入力）より、区のデータ・医療情報ネットの位置を使う
        const src = o => o.fromOpenData || o.mhlwNew ? 1 : 0;
        if(src(d) > src(k)){ k.lat = d.lat; k.lng = d.lng; if(d.address) k.address = d.address; }
        ['url', 'address', 'tel', 'photo'].forEach(f => { if(!k[f] && d[f]) k[f] = d[f]; });
        if(String(k.address || '').endsWith('付近') && d.address && !String(d.address).endsWith('付近')) k.address = d.address;
        k.aliasNames = (k.aliasNames || []).concat([d.name], d.aliasNames || []);
        // 病院ジャンプは HOSPITALS から選ぶので、片方が HOSPITALS にあれば、残すほうを HOSPITALS に
        if(drop.list === L.hospital && keep.list !== L.hospital){ const ix = keep.list.indexOf(k); if(ix >= 0) keep.list.splice(ix, 1); L.hospital.push(k); keep.list = L.hospital; }
        const dx = drop.list.indexOf(d); if(dx >= 0) drop.list.splice(dx, 1);
        gone.add(d); byName.set(nk(d.name), k); n++;
        if(keep === b) break;   // a のほうをまとめたので、a の残りの比較はしない（b はあとで自分の番に比べる）
      }
    }
    return n;
  }
  function medOf(info){
    if(!info) return null;
    if(info.med) return info;
    const hit = byName.get(nk(info.name));
    return hit && hit.med ? hit : null;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  // 【表の作り方】一般の人が一目でわかるように、行（時間帯）はなるべく少なく・重ならないように
  //  ① いちばん多くの曜日にある時間帯から順に、ほかの行と重ならないものを行にする（重なる時間帯は行にしない）
  //  ② その行の時間帯と同じ曜日は ●、時間がちがう曜日は ※1・※2…（表の下に、その曜日の本当の時間）、やっていない曜日は ／
  //  ③ 9:00〜19:00 のような長い行で、土曜だけ 9:00〜14:00 のように途中で終わる曜日があるときは、行を 9:00〜14:00 と 14:00〜19:00 の2つに分ける
  const mins = t => { const m = /^(\d+):(\d+)$/.exec(t); return m ? +m[1] * 60 + +m[2] : 0; };
  const hm = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
  const rng = r => hm(r[0]) + '〜' + hm(r[1]);
  function merge(list){
    const a = list.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]), o = [];
    a.forEach(r => { const l = o[o.length - 1]; if(l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else o.push(r.slice()); });
    return o;
  }
  function layout(m){
    const days = (m['時間'] || []).map(s => String(s || '').split(',').filter(Boolean).map(t => t.split('-').map(mins)).filter(r => r[1] > r[0]));
    while(days.length < 8) days.push([]);
    // 候補は「その曜日の診療時間（科ごとの時間をまとめたもの）」。同じ数なら、科ごとの時間として多く出てくるほう（raw）
    const cnt = (list, M) => list.forEach(a => { const seen = new Set(); a.forEach(r => { const k = r.join('-'); if(seen.has(k)) return; seen.add(k); M.set(k, (M.get(k) || 0) + 1); }); });
    const raw = new Map(), freq = new Map();
    cnt(days, raw);
    const md = days.map(merge);
    cnt(md, freq);
    raw.forEach((n, k) => { if(!freq.has(k)) freq.set(k, 0); });
    const cand = [...freq.entries()].map(([k, n]) => ({ r:k.split('-').map(Number), n, w:raw.get(k) || 0 })).sort((a, b) => b.n - a.n || b.w - a.w || (b.r[1] - b.r[0]) - (a.r[1] - a.r[0]) || a.r[0] - b.r[0]);
    let reps = [];
    cand.forEach(c => { if(!reps.some(r => c.r[0] < r[1] && r[0] < c.r[1])) reps.push(c.r.slice()); });
    reps.sort((a, b) => a[0] - b[0]);
    const inRow = (d, r) => md[d].filter(x => x[0] < r[1] && r[0] < x[1]);
    // ③ 長い行を途中で分ける
    const out = [];
    reps.forEach(r => {
      if(r[1] - r[0] >= 360){
        const ends = new Map();
        for(let d = 0; d < 8; d++){ const x = inRow(d, r); if(x.length === 1 && x[0][0] === r[0] && x[0][1] - r[0] >= 120 && r[1] - x[0][1] >= 120) ends.set(x[0][1], (ends.get(x[0][1]) || 0) + 1); }
        if(ends.size){ const E = [...ends.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]; out.push({ r:[r[0], E], full:r, part:1 }, { r:[E, r[1]], full:r, part:2 }); return; }
      }
      out.push({ r, full:r, part:0 });
    });
    // セルを決める
    const notes = [], noteOf = new Map();
    const cells = out.map(row => {
      const cs = [];
      for(let d = 0; d < 8; d++){
        const x = inRow(d, row.full);
        if(!x.length){ cs.push('x'); continue; }
        let mark;
        if(row.part === 0) mark = (x.length === 1 && x[0][0] === row.r[0] && x[0][1] === row.r[1]) ? 'o' : 'n';
        else if(row.part === 1) mark = (x.length === 1 && x[0][0] === row.r[0] && x[0][1] >= row.r[1]) ? 'o' : (x.some(y => y[0] < row.r[1]) ? 'n' : 'x');
        else mark = (x.length === 1 && x[0][1] === row.r[1] && x[0][0] <= row.r[0]) ? 'o' : (x.some(y => y[1] > row.r[0]) ? 'n' : 'x');
        if(mark !== 'n'){ cs.push(mark); continue; }
        const text = x.map(rng).join('・');
        cs.push({ d, text });
      }
      return cs;
    });
    // ※の番号：同じ時間の曜日はまとめる
    cells.forEach(cs => cs.forEach((c, i) => {
      if(typeof c !== 'object') return;
      let k = noteOf.get(c.text);
      if(!k){ notes.push({ text:c.text, days:[] }); k = notes.length; noteOf.set(c.text, k); }
      const n = notes[k - 1]; if(!n.days.includes(c.d)) n.days.push(c.d);
      cs[i] = k;
    }));
    return { rows:out.map(o => o.r), cells, notes };
  }
  app.__edoMedLayout = layout;
  function table(m){
    const L = layout(m);
    if(!L.rows.length) return '<div class="edo-medn">診療時間の情報はありません（医療機関にご確認ください）</div>';
    const one = L.notes.length === 1;
    const cell = c => c === 'o' ? '<i class="mt-o">●</i>' : c === 'x' ? '<i class="mt-x">／</i>' : '<i class="mt-s">※' + (one ? '' : c) + '</i>';
    let h = '<table class="edo-medt"><thead><tr><th>' + (m['受付'] ? '受付時間' : m['区分'] === '薬局' ? '営業時間' : '診療時間') + '</th>' + DAYS.map((d, i) => '<th class="' + (i === 6 || i === 7 ? 'sun' : i === 5 ? 'sat' : '') + '">' + d + '</th>').join('') + '</tr></thead><tbody>';
    L.rows.forEach((r, ri) => { h += '<tr><td class="tm">' + esc(rng(r)) + '</td>' + L.cells[ri].map(c => '<td>' + cell(c) + '</td>').join('') + '</tr>'; });
    h += '</tbody></table>';
    L.notes.forEach((n, i) => {
      const ds = n.days.sort((a, b) => a - b).map(d => d === 7 ? '祝日' : DAYS[d] + '曜').join('・');
      h += '<div class="edo-medn nt">※' + (one ? '' : (i + 1)) + ' ' + esc(ds) + 'は ' + esc(n.text) + ' になります。</div>';
    });
    return h;
  }
  function notes(m){
    const hrs = (m['時間'] || []).map(s => String(s || ''));
    const off = [];
    DAYS.forEach((d, i) => { if(!hrs[i]) off.push(i === 7 ? '祝日' : d + '曜'); });
    const out = [];
    if(off.length && off.length < 8) out.push('<div class="edo-medn off">／休診日：' + esc(off.join('・')) + '</div>');
    const wk = m['週'] || {};
    Object.keys(wk).forEach(k => { const ws = wk[k] || []; if(ws.length) out.push('<div class="edo-medn off">第' + esc(ws.join('・第')) + ' ' + esc(DAYS[+k]) + '曜は休診</div>'); });
    if(m['他']) out.push('<div class="edo-medn">そのほかの休診：' + esc(m['他']) + '</div>');
    return out.join('');
  }
  function paint(info){
    const rowsEl = document.getElementById('facility-rows'); if(!rowsEl) return;
    let box = document.getElementById('facility-med');
    const t = medOf(info);
    if(!t){
      const L = window.__EDOGAWA_MED_LISTS || {};
      const isMed = info && [L.hospital, L.er].some(l => Array.isArray(l) && l.some(x => x && x.name === info.name));
      if(!isMed){ if(box) box.remove(); return; }
      if(!box){ box = document.createElement('div'); box.id = 'facility-med'; rowsEl.parentNode.insertBefore(box, rowsEl.nextSibling); }
      box.innerHTML = '<div class="edo-medk"><b>医療機関</b></div><div class="edo-medn">診療科目・診療時間・休診日の情報はありません（厚生労働省「医療情報ネット」に掲載がありません）。受診の前に、医療機関にご確認ください。</div>';
      return;
    }
    if(!box){ box = document.createElement('div'); box.id = 'facility-med'; rowsEl.parentNode.insertBefore(box, rowsEl.nextSibling); }
    const m = t.med;
    let h = '<div class="edo-medk"><b>' + esc(m['区分'] || '') + '</b>' + (m['病床'] ? '<span>病床 ' + esc(m['病床']) + '床</span>' : '') + '</div>';
    if(m['科目']) h += '<div class="edo-meds"><span>診療科目</span><p>' + esc(String(m['科目']).replace(/[、，,]/g, '・')) + '</p></div>';
    h += table(m) + notes(m);
    h += '<div class="edo-medn src">診療時間・休診日は変わることがあります。受診の前に、医療機関にご確認ください。</div>';
    box.innerHTML = h;
    const credit = document.getElementById('facility-credit');
    if(credit){ const c = credit.classList.contains('hidden') ? '' : credit.textContent; if(!c.includes('医療情報ネット')){ credit.textContent = c ? c + ' ／ ' + CREDIT : CREDIT; credit.classList.remove('hidden'); } }
  }
  const prev = app.__paintFacilityFoot;
  app.__paintFacilityFoot = function(info, opts, place){
    try{ prev && prev.apply(this, arguments); }catch(e){ console.warn('[medical]', e); }
    try{ paint(info); }catch(e){ console.warn('[medical]', e); }
  };
  app.__edoMedOf = medOf;
  const st = document.createElement('style');
  st.textContent = '#facility-med{margin-top:10px}' +
    '.edo-medk{display:flex;align-items:center;gap:8px;margin-bottom:6px}.edo-medk b{font-size:12px;background:#0e7490;color:#fff;border-radius:999px;padding:2px 10px}.edo-medk span{font-size:12px;color:#94a3b8}' +
    '.edo-meds{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px}.edo-meds span{font-size:13px;color:#94a3b8;width:62px;flex:none;padding-top:2px}.edo-meds p{margin:0;font-size:14px;line-height:1.6;color:#f1f5f9}' +
    '.edo-medt{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #0e7490;border-radius:12px;overflow:hidden;font-size:12px;table-layout:fixed}' +
    '.edo-medt th{background:#0e7490;color:#fff;font-weight:700;padding:7px 0;text-align:center}.edo-medt th:first-child{width:31%}.edo-medt th.sun{color:#fecaca}.edo-medt th.sat{color:#bfdbfe}' +
    '.edo-medt td{text-align:center;padding:7px 0;border-top:1px solid rgba(14,116,144,.5);color:#e2e8f0}.edo-medt td.tm{font-weight:700;font-size:11.5px;letter-spacing:-.2px;white-space:nowrap;text-align:right;padding-right:8px}' +
    '.edo-medt i{font-style:normal}.edo-medt .mt-o,.edo-medn .mt-o{color:#22b8cf;font-size:14px}.edo-medt .mt-s{color:#f59e0b;font-size:11px;font-weight:800;white-space:nowrap}.edo-medn.nt{color:#fbbf24;font-weight:700;margin-top:4px}.edo-medt .mt-x{color:#64748b}' +
    '.edo-medn{font-size:12.5px;line-height:1.7;color:#cbd5e1;margin-top:6px}.edo-medn.off{color:#f87171;font-weight:700}.edo-medn.src{color:#94a3b8;font-size:11px}' +
    '[data-theme="yellow"] .edo-meds p,[data-theme="yellow"] .edo-medt td{color:#1f2937}[data-theme="yellow"] .edo-medn{color:#374151}';
  document.head.appendChild(st);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-hyakkei ==== */
try{

/* 【ver1.8.1】江戸川区「えどがわ百景」
   ・場所マスタの hyakkei の記録から、百景を地図・近くの施設に出します（🏞️）
   ・すでにある同じ場所（公園・神社・区役所など）には、百景の情報だけを付けます（重ねて出しません）
   ・施設の詳細に「えどがわ百景 No.◯」・百景名・説明文と、区の詳細ページへのボタンを出します（画像は出しません）
   ・出典：江戸川区「えどがわ百景」 */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const FILE = 'edogawa-hyakkei.json';
  const CREDIT = '出典：江戸川区「えどがわ百景」';
  const nk = s => String(s || '').normalize('NFKC').replace(/[\s　・()（）]/g, '');
  const near = (a, b) => { const t = Math.PI / 180, x = (b.lng - a.lng) * t * Math.cos((a.lat + b.lat) / 2 * t), y = (b.lat - a.lat) * t; return Math.sqrt(x * x + y * y) * 6371000; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  let loaded = null; const byName = new Map();
  // 1つの場所に百景がいくつかあることがある（タワーホール船堀・小岩駅・行船公園など）ので、配列で持つ
  const add = (x, hk) => { const a = Array.isArray(x.hyakkei) ? x.hyakkei : (x.hyakkei ? [x.hyakkei] : []); if(!a.some(h => h.no === hk.no)) a.push(hk); a.sort((p, q) => (p.no || 0) - (q.no || 0)); x.hyakkei = a; };
  function allLists(){ try{ return app._facilityPoiGroups().map(g => g[0]).filter(Array.isArray); }catch(e){ return []; } }
  app.loadHyakkeiData = function(){
    if(loaded) return loaded;
    loaded = (async () => {
      let data = null;
      try{ data = await app.fetchDataFile(FILE); }catch(e){ data = null; }
      const items = data && data.items;
      const into = window.__EDOGAWA_HYAKKEI_LIST;
      if(!Array.isArray(items) || !into){ console.info('えどがわ百景のデータは読み込めませんでした'); return false; }
      const lists = allLists();
      let merged = 0, added = 0;
      items.forEach(r => {
        const lat = +r.lat, lng = +r.lng; if(!r.name || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
        const hk = { no:r.no, title:r.name, desc:r['説明'] || '', url:r['詳細'] || '', place:r['所在地'] || '' };
        const names = new Set([r.name, r.placeName].concat(r.alias || []).map(nk));
        // 同じ場所：マスタで同じ場所の名前で、2km以内（親水公園のような長い公園は、点の位置が離れていることがあるため）
        //  同じ名前の神社などが近くにいくつもあるので、マスタの位置（同じ場所なら0m）に近いものだけ
        const hits = [];
        lists.forEach(list => list.forEach(x => { if(x && names.has(nk(x.name)) && Number.isFinite(x.lat)){ const d = near(x, { lat, lng }); if(d < 2000 && !hits.some(h => h.x === x)) hits.push({ x, d }); } }));
        hits.sort((a, b) => a.d - b.d);
        const close = hits.filter(h => h.d <= 60);
        const targets = (close.length ? close : hits.slice(0, 1)).map(h => h.x);
        if(targets.length){
          targets.forEach(x => { add(x, hk); if(!x.url && r['公式']) x.url = r['公式']; byName.set(nk(x.name), x); });
          merged++;
          return;
        }
        const item = { name:r.name, lat, lng, address:r.address || '', tel:'', url:r['公式'] || '', photo:'', emoji:'🏞️', w:.75, hyakkei:[hk], fromHyakkei:true };
        into.push(item); byName.set(nk(item.name), item); added++;
      });
      app._facilityPoiCache = null;
      try{ app.map && app.renderFacilityMarkers && app.renderFacilityMarkers(true); }catch(e){}
      console.info(`えどがわ百景を読み込みました：追加 ${added}件・すでにある場所に情報 ${merged}件`);
      return true;
    })();
    return loaded;
  };
  function hkOf(info){
    if(!info) return null;
    if(info.hyakkei) return info.hyakkei;
    const hit = byName.get(nk(info.name));
    return hit && hit.hyakkei || null;
  }
  app.__edoHyakkeiOf = hkOf;
  function paint(info){
    const rowsEl = document.getElementById('facility-rows'); if(!rowsEl) return;
    let box = document.getElementById('facility-hk');
    const h = hkOf(info);
    if(!h){ if(box) box.remove(); return; }
    if(!box){ box = document.createElement('div'); box.id = 'facility-hk'; rowsEl.parentNode.insertBefore(box, rowsEl.nextSibling); }
    const list = Array.isArray(h) ? h : [h];
    let s = '';
    list.forEach((k, i) => {
      s += '<div class="edo-hk-one"' + (i ? ' style="margin-top:12px;padding-top:10px;border-top:1px dashed rgba(16,185,129,.45)"' : '') + '>';
      s += '<div class="edo-hk-k"><b>🏞️ えどがわ百景' + (k.no ? ' No.' + esc(k.no) : '') + '</b>' + (k.place ? '<span>' + esc(k.place) + '</span>' : '') + '</div>';
      s += '<div class="edo-hk-t">' + esc(k.title) + '</div>';
      if(k.desc) s += '<div class="edo-hk-d">' + esc(k.desc).replace(/\n/g, '<br>') + '</div>';
      if(k.url) s += '<button type="button" class="edo-hk-btn" data-i="' + i + '">📖 えどがわ百景の詳細ページを見る</button>';
      s += '</div>';
    });
    box.innerHTML = s;
    box.querySelectorAll('.edo-hk-btn').forEach(btn => { btn.onclick = () => { const k = list[+btn.dataset.i]; try{ window.open(k.url, '_blank', 'noopener'); }catch(e){} }; });
    const credit = document.getElementById('facility-credit');
    if(credit){ const c = credit.classList.contains('hidden') ? '' : credit.textContent; if(!c.includes('えどがわ百景')){ credit.textContent = c ? c + ' ／ ' + CREDIT : CREDIT; credit.classList.remove('hidden'); } }
  }
  const prev = app.__paintFacilityFoot;
  app.__paintFacilityFoot = function(info, opts, place){
    try{ prev && prev.apply(this, arguments); }catch(e){ console.warn('[hyakkei]', e); }
    try{ paint(info); }catch(e){ console.warn('[hyakkei]', e); }
  };
  const st = document.createElement('style');
  st.textContent = '#facility-hk{margin-top:10px;padding:10px 12px;border-radius:14px;background:rgba(16,185,129,.10);border:1px solid rgba(16,185,129,.45)}' +
    '.edo-hk-k{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.edo-hk-k b{font-size:12px;background:#047857;color:#fff;border-radius:999px;padding:2px 10px}.edo-hk-k span{font-size:12px;color:#94a3b8}' +
    '.edo-hk-t{margin-top:6px;font-size:15px;font-weight:800;color:#f1f5f9;line-height:1.5}' +
    '.edo-hk-d{margin-top:4px;font-size:13px;line-height:1.75;color:#cbd5e1}' +
    '.edo-hk-btn{margin-top:10px;width:100%;min-height:44px;border-radius:12px;border:1px solid rgba(16,185,129,.7);background:rgba(4,120,87,.35);color:#d1fae5;font-weight:800;font-size:14px}';
  document.head.appendChild(st);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-busstop ==== */
try{

/* 【v1.8.1】都営バスのバス停（東京都交通局・公共交通オープンデータセンター）
   ・場所マスタの toeibus の記録（江戸川区の中の196か所）を、「施設をさがす」（トップページの🔍）で さがせるようにします（🚏・カテゴリは駅・バス停）
   ・ゲームにもとからあるバス停（同じ場所）には、都営バスの情報だけを付けます（重ねて出しません）
   ・地図には出しません（数が多く、地図が見づらくなるため。これまでのバス停はこれまでどおり）
   ・施設の詳細に、都営バスの系統（錦25 など）・行先・のりばの数を出します
   ・データは「施設をさがす」を開いたときに読みこみます（トップページの起動を重くしないため） */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const FILE = 'edogawa-busstops.json';
  const CREDIT = '出典：東京都交通局・公共交通オープンデータ協議会';
  const nk = s => String(s || '').normalize('NFKC').replace(/[\s　・()（）]/g, '');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const LIST = [], byName = new Map();
  let loaded = null;
  function gameStops(){ try{ const g = app._mapPoiGroups().find(x => x[1] === '🚏'); return g && Array.isArray(g[0]) ? g[0] : []; }catch(e){ return []; } }
  app.loadBusStopData = function(){
    if(loaded) return loaded;
    loaded = (async () => {
      let data = null;
      try{ data = await app.fetchDataFile(FILE); }catch(e){ data = null; }
      const items = data && data.items;
      if(!Array.isArray(items)){ loaded = null; console.info('都営バスのバス停は読み込めませんでした'); return false; }
      const gs = gameStops();
      let merged = 0;
      items.forEach(r => {
        const lat = +r.lat, lng = +r.lng; if(!r.name || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
        const bus = { stop:r.name, kana:r.kana || '', kei:r['系統'] || [], dest:r['行先'] || [], poles:r['のりば'] || 1, op:'都営バス' };
        const hit = gs.find(x => x && nk(x.name) === nk(r.placeName));
        if(hit){ hit.bus = bus; byName.set(nk(hit.name), bus); merged++; return; }
        const it = { name:r.placeName || r.name + ' バス停', lat, lng, emoji:'🚏', type:'🚏', w:.9, bus, fromToeiBus:true };
        LIST.push(it); byName.set(nk(it.name), bus);
      });
      console.info(`都営バスのバス停を読み込みました：${LIST.length}件・もとからあるバス停に情報 ${merged}件`);
      return true;
    })();
    return loaded;
  };
  // 「施設をさがす」が いっしょにさがすリスト
  app.__edoSearchExtra = () => [[LIST, '🚏']];
  const busOf = info => info && (info.bus || byName.get(nk(info.name))) || null;
  app.__edoBusOf = busOf;
  function paint(info){
    const rowsEl = document.getElementById('facility-rows'); if(!rowsEl) return;
    let box = document.getElementById('facility-bus');
    const b = busOf(info);
    if(!b){ if(box) box.remove(); return; }
    if(!box){ box = document.createElement('div'); box.id = 'facility-bus'; rowsEl.parentNode.insertBefore(box, rowsEl.nextSibling); }
    let s = '<div class="edo-bus-k"><b>🚏 都営バス</b><span>' + esc(b.stop) + (b.kana ? '（' + esc(b.kana) + '）' : '') + (b.poles > 1 ? '・のりば ' + b.poles + 'か所' : '') + '</span></div>';
    if(b.kei.length) s += '<div class="edo-bus-r"><span class="edo-bus-l">系統</span><span class="edo-bus-c">' + b.kei.map(k => '<i>' + esc(k) + '</i>').join('') + '</span></div>';
    if(b.dest.length) s += '<div class="edo-bus-r"><span class="edo-bus-l">行先</span><span class="edo-bus-d">' + b.dest.slice(0, 10).map(esc).join('・') + (b.dest.length > 10 ? ' ほか' : '') + '</span></div>';
    s += '<div class="edo-bus-n">時刻・運行のようすは、都営バスの時刻表・運行情報でご確認ください。</div>';
    box.innerHTML = s;
    const credit = document.getElementById('facility-credit');
    if(credit){ const c = credit.classList.contains('hidden') ? '' : credit.textContent; if(!c.includes('東京都交通局')){ credit.textContent = c ? c + ' ／ ' + CREDIT : CREDIT; credit.classList.remove('hidden'); } }
  }
  const prev = app.__paintFacilityFoot;
  app.__paintFacilityFoot = function(info, opts, place){
    try{ prev && prev.apply(this, arguments); }catch(e){ console.warn('[busstop]', e); }
    try{ paint(info && busOf(info) ? info : place || info); }catch(e){ console.warn('[busstop]', e); }
  };
  const st = document.createElement('style');
  st.textContent = '#facility-bus{margin-top:10px;padding:10px 12px;border-radius:14px;background:rgba(14,165,233,.10);border:1px solid rgba(14,165,233,.45)}' +
    '.edo-bus-k{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.edo-bus-k b{font-size:12px;background:#0369a1;color:#fff;border-radius:999px;padding:2px 10px}.edo-bus-k span{font-size:12.5px;color:#cbd5e1}' +
    '.edo-bus-r{display:flex;gap:8px;margin-top:8px;align-items:flex-start}.edo-bus-l{flex:none;font-size:12px;color:#94a3b8;padding-top:3px;width:30px}' +
    '.edo-bus-c{display:flex;flex-wrap:wrap;gap:5px}.edo-bus-c i{font-style:normal;font-size:13px;font-weight:800;color:#e0f2fe;background:rgba(3,105,161,.55);border:1px solid rgba(125,211,252,.5);border-radius:8px;padding:2px 8px}' +
    '.edo-bus-d{font-size:13px;line-height:1.6;color:#e2e8f0}.edo-bus-n{margin-top:8px;font-size:11.5px;color:#94a3b8}';
  document.head.appendChild(st);
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-cpu-property ==== */
try{

/* 【ver1.8.1】CPUも不動産を買う・追加投資をする
   これまでCPUは、ゴールしたときにしか不動産を買えず（CPUはあまりゴールしないので、ほとんど持てませんでした）、追加投資もしませんでした。
   ・CPUの番が終わったとき、コマの近く（300m以内）に、だれも持っていない飲食店・スーパー・宿泊施設・病院があれば、ときどき買います
   ・持っている不動産に、ときどき追加投資をします
   ・使いすぎないように、買ったあとも一定の所持金を残します
   ・タイプごとの性格：CPU1（資産運用タイプ）はよく買う・よく投資する／CPU2（ミニゲーム大好き）はそこそこ／CPU3（初級）はたまに */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  // 番の終わりに買う確率・投資する確率・残しておく所持金
  const PLAN = { 1:{ buy:.35, invest:.25, keep:3e7 }, 2:{ buy:.2, invest:.12, keep:2e7 }, 3:{ buy:.1, invest:.05, keep:2e7 } };
  const CATS = ['飲食店', 'スーパー（薬屋含む）', '宿泊施設', '病院'];
  const isCpu = p => !!(p && p.isCpu && !p.remoteHuman);
  const near = (a, b) => { try{ return app.haversineMeters(a, b); }catch(e){ return Infinity; } };
  const owned = () => { const s = new Set(); (app.players || []).forEach(p => (Array.isArray(p && p.properties) ? p.properties : []).forEach(x => x && x.name && s.add(x.name))); return s; };
  function nodeOf(p){ try{ return (app.roadNetworkNodes || [])[p.currentNodeIdx] || null; }catch(e){ return null; } }
  function tryBuy(p, plan){
    const here = nodeOf(p); if(!here) return false;
    const have = owned(); const cands = [];
    CATS.forEach(cat => {
      let pool = []; try{ pool = app.destinationPoolFor ? app.destinationPoolFor(cat) : []; }catch(e){}
      (pool || []).forEach(x => { if(!x || !x.name || have.has(x.name) || !Number.isFinite(+x.lat)) return; const d = near(here, x); if(d <= 300) cands.push({ x, cat, d }); });
    });
    if(!cands.length) return false;
    cands.sort((a, b) => a.d - b.d);
    const c = cands[Math.floor(Math.random() * Math.min(3, cands.length))];
    const price = app.propertyPrice ? app.propertyPrice(c.cat) : 0;
    const money = Number(p.money) || 0;
    if(!(price > 0) || money - price < plan.keep) return false;
    p.money = money - price;
    p.properties = Array.isArray(p.properties) ? p.properties : [];
    p.properties.push({ name:c.x.name, category:c.cat, price, lat:+c.x.lat, lng:+c.x.lng, purchasedAt:Date.now(), fromCpu:true });
    try{ app.addLog && app.addLog('🏠 ' + p.name + ' が ' + c.x.name + ' の不動産を ' + EdoU.yen(price) + ' で購入！（毎ターン 最大＋' + EdoU.yen(app.propertyIncome ? app.propertyIncome(p.properties[p.properties.length - 1]) : 0) + '）'); }catch(e){}
    return true;
  }
  function tryInvest(p, plan){
    const list = (Array.isArray(p.properties) ? p.properties : []).filter(x => x && !(app.propertyInvestMax && app.propertyInvestMax(x)));
    if(!list.length || !app.investProperty) return false;
    // 収入率の低いものから（同じなら安いもの）
    list.sort((a, b) => (app.propertyRate(a) - app.propertyRate(b)) || ((+a.price || 0) - (+b.price || 0)));
    const x = list[0], price = Math.round(+x.price || 0);
    if((Number(p.money) || 0) - price < plan.keep) return false;
    return !!app.investProperty(p, x);
  }
  app.__edoCpuProperty = function(p){
    try{
      if(!isCpu(p) || (app.isMultiplayer && !app.isHost) || app.__edoMiniTesting) return null;
      const plan = PLAN[Number(p.id)] || PLAN[3];
      let did = null;
      if(Math.random() < plan.buy && tryBuy(p, plan)) did = 'buy';
      else if(Math.random() < plan.invest && tryInvest(p, plan)) did = 'invest';
      if(did){ try{ app.updateHUD && app.updateHUD(); app.saveGameState && app.saveGameState(); }catch(e){} }
      return did;
    }catch(e){ console.warn('[cpu-property]', e); return null; }
  };
  app.__edoCpuPropertyPlan = PLAN;
  // 番が次の人に移るところ（finishTurnContinue）で、終わった人がCPUなら考える
  const orig = app.finishTurnContinue && app.finishTurnContinue.bind(app);
  if(orig){
    app.finishTurnContinue = function(){
      const was = this.turnSettled, cp = (this.players || [])[this.currentPlayerIdx];
      const r = orig.apply(this, arguments);
      if(!was && this.turnSettled && isCpu(cp)) app.__edoCpuProperty(cp);
      return r;
    };
  }
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-vehicle-dir ==== */
try{

/* 【ver1.8.1】のりもの（✈️🚁🚅🚃🚗🚲）のコマを、進む向きに合わせて傾ける・反転する
   ・🚅🚃🚗🚲🚁 は左向きの絵文字：← はそのまま、→ は左右反転、↑ は45°・↓ は−45°、↖ は22.5°・↙ は−22.5°（↗・↘ は反転して22.5°）
       ↖  ↑  ↗
       ←  🚅 →
       ↙  ↓  ↘
   ・✈️ は右上（↗）向きの絵文字なので、もとの斜めの向きを考えて、機首が進む向きを向くように回す（左へ進むときは反転してから回す）
   ・向きは、コマが動いた地図上の向き（8方向）で決めます。止まっているあいだは最後の向きのまま */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const LEFT = { 'W':'', 'E':'scaleX(-1)', 'N':'rotate(45deg)', 'S':'rotate(-45deg)', 'NW':'rotate(22.5deg)', 'SW':'rotate(-22.5deg)', 'NE':'rotate(-22.5deg) scaleX(-1)', 'SE':'rotate(22.5deg) scaleX(-1)' };
  const ANG = { 'E':0, 'NE':45, 'N':90, 'NW':135, 'W':180, 'SW':225, 'S':270, 'SE':315 };
  // ✈️：もとの機首は45°（右上）。左へ進むとき（NW・W・SW）は反転して機首を135°（左上）にしてから回す
  function plane(d){
    const a = ANG[d];
    if(d === 'NW' || d === 'W' || d === 'SW') return 'rotate(' + (135 - a) + 'deg) scaleX(-1)';
    let r = 45 - a; if(r <= -180) r += 360;
    return 'rotate(' + r + 'deg)';
  }
  const transformFor = (emoji, d) => !d ? '' : (String(emoji).indexOf('✈') === 0 ? plane(d) : (LEFT[d] || ''));
  app.__edoVehicleTransform = transformFor;
  function dirOf(dx, dy){   // 画面の向き（dy は下が＋）
    const a = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
    const k = Math.round(a / 45) % 8;
    return ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'][k];
  }
  app.__edoVehicleDirOf = dirOf;
  const last = {};
  // コマ1つぶんを塗る（コマが動いたとき・絵が作りなおされたときに呼ぶ。タイマーは使いません）
  function paint(p, mk){
    try{
      const map = app.map; if(!map || !p || !mk) return;
      const el = (mk.getElement && mk.getElement()) || mk._icon; if(!el) return;
      const circle = el.querySelector('.player-token > .rounded-full'); if(!circle) return;
      const v = p.vehicle && !(p.wheelchairTurns > 0) ? p.vehicle.emoji : '';
      if(!v){ if(circle.style.transform) circle.style.transform = ''; last[p.id] = null; p.__vdir = null; return; }
      // 向きは、地図のスクロールに関係ない座標（ズーム18の地図ピクセル）で、前の位置からの動きで決める
      let pt = null;
      try{ const ll = mk.getLatLng ? mk.getLatLng() : null; if(ll) pt = map.project(ll, 18); }catch(e){}
      const prev = last[p.id];
      if(pt && (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 3)){
        if(prev) p.__vdir = dirOf(pt.x - prev.x, pt.y - prev.y);
        last[p.id] = { x:pt.x, y:pt.y };
      }
      const tf = transformFor(v, p.__vdir || 'W');
      circle.style.transition = 'transform .25s';
      if(circle.style.transform !== tf) circle.style.transform = tf;
    }catch(e){}
  }
  function ownerOf(mk){ const M = app.playerMarkers || {}; return (app.players || []).find(p => p && M[p.id] === mk) || null; }
  app.__edoVehiclePaint = () => { const M = app.playerMarkers || {}; (app.players || []).forEach(p => p && paint(p, M[p.id])); };
  function hook(){
    const L = window.L; if(!L || !L.Marker || L.Marker.prototype.__edoVdir) return !!(L && L.Marker);
    const P = L.Marker.prototype; P.__edoVdir = true;
    ['setLatLng', 'setIcon', 'onAdd'].forEach(fn => {
      const o = P[fn]; if(typeof o !== 'function') return;
      P[fn] = function(){ const r = o.apply(this, arguments); try{ const p = ownerOf(this); if(p) paint(p, this); }catch(e){} return r; };
    });
    return true;
  }
  if(!hook()){ const t = setInterval(() => { if(hook()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 60000); }
})();

/* 【v1.8.2】空の旅（🚁✈️）の途中のコマのルートにも、空の上の道の印（airN）をつけます
   （v1.8.2 より前の版で空の旅を始めて、保存されていたルートは印がないため。地上のコマのルート探しに使われないように） */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const DONE = new WeakMap();
  function markFlying(){
    try{
      const N = app.roadNetworkNodes || []; if(!N.length) return;
      (app.players || []).forEach(p => {
        if(!p || !p.isFlying || !Array.isArray(p.path) || DONE.get(p) === p.path) return;
        const path = p.path;
        for(let k = 1; k < path.length; k++){
          const ia = path[k - 1], ib = path[k], a = N[ia], b = N[ib];
          if(!a || !b || ia === ib) continue;
          a.airN = a.airN || []; if(!a.airN.includes(ib)) a.airN.push(ib);
          b.airN = b.airN || []; if(!b.airN.includes(ia)) b.airN.push(ia);
        }
        DONE.set(p, path);
      });
    }catch(e){}
  }
  app.__edoMarkFlying = markFlying;
  try{ EdoU.every(markFlying, 3000); }catch(e){ setInterval(markFlying, 3000); }
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-dice-split ==== */
try{

/* 【ver1.8.2】のりもの・ロケットなどでサイコロが何倍にもなるとき
   1) フッターのサイコロ（タップしたところ）から、サイコロが分裂して（1 → 2 → 4 → 8 → 10こ）転がり出ます
   2) 上に並んだところで（1列5こ・中央そろえ）、それぞれの目が出て、その合計だけマスを進みます（例：10倍 → 10こ振って合計）
   3) 今日のラッキーナンバー（占い）の目が出たサイコロ1こにつき ＋￥50,000（⚄ が2こなら ＋￥100,000）
   ・振っているあいだ（3〜4秒）、コマは待ちます。画面が見えていないときは、すぐに合計して進みます
   ・並べるのは50こまで（それより多いときは、ほかのぶんも合計に入れて「ほか◯こ」と出します） */
(function(){
  'use strict';
  const app = window.EdogawaSugoroku; if(!app) return;
  const PIPS = { 1:[4], 2:[2,6], 3:[2,4,6], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8] };
  const SHOW_MAX = 50;
  const FACE = n => String.fromCodePoint(9855 + n);
  function css(){
    if(document.getElementById('edo-ds-style')) return;
    const st = document.createElement('style'); st.id = 'edo-ds-style';
    st.textContent = '#edo-dice-split{position:fixed;inset:0;z-index:2147483200;pointer-events:none;overflow:hidden}'
      + '#edo-dice-split .ds-die{position:absolute;left:0;top:0;perspective:600px;will-change:transform}'
      + '#edo-dice-split .ds-cube{position:relative;width:100%;height:100%;transform-style:preserve-3d}'
      + '#edo-dice-split .ds-f{position:absolute;left:0;top:0;width:100%;height:100%;box-sizing:border-box;border-radius:18%;background:#fff;border:3px solid #1e293b;backface-visibility:hidden;-webkit-backface-visibility:hidden;'
      + 'box-shadow:inset 0 0 8px rgba(0,0,0,.08);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));min-width:0;min-height:0;max-width:none;margin:0;overflow:hidden;transition:box-shadow .3s,border-color .3s}'
      + '#edo-dice-split .ds-f i,#edo-dice-split .ds-f span{display:block;min-width:0;min-height:0;padding:0;font-size:0;line-height:0}'
      + '#edo-dice-split .ds-f i{margin:auto;width:62%;height:62%;border-radius:50%;background:#1e293b}'
      + '#edo-dice-split .ds-f.n1 i{background:#e11d48;width:80%;height:80%}'
      + '#edo-dice-split .ds-die.lucky .ds-f{border-color:#f59e0b;box-shadow:0 0 0 4px #fde047,0 0 22px 6px rgba(253,224,71,.85)}'
      + '#edo-dice-split .ds-lb{position:absolute;left:50%;transform:translate(-50%,8px);opacity:0;transition:opacity .3s,transform .3s;white-space:nowrap;text-align:center;'
      + 'padding:8px 18px;border-radius:18px;background:rgba(15,23,42,.9);color:#fde047;font:900 20px/1.3 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.35)}'
      + '#edo-dice-split .ds-lb small{display:block;font-size:14px;color:#fef3c7}'
      + '#edo-dice-split .ds-lb.on{opacity:1;transform:translate(-50%,0)}'
      + '#edo-dice-split.out{opacity:0;transition:opacity .45s}'
      + '#dice-footer-container.edo-ds-hide{visibility:hidden!important}';
    document.head.appendChild(st);
  }
  // 6つの面のある3Dのサイコロ（フッターのサイコロと同じ並び：1が手前・2が奥・3が左・4が右・5が上・6が下）
  const FACE_TF = { 1:'', 2:'rotateY(180deg) ', 3:'rotateY(-90deg) ', 4:'rotateY(90deg) ', 5:'rotateX(90deg) ', 6:'rotateX(-90deg) ' };
  // その目を手前に向けるための回しかた（フッターのサイコロの DICE_ROTATIONS と同じ）
  const SHOW_ROT = { 1:[0,0], 2:[0,180], 3:[0,90], 4:[0,-90], 5:[-90,0], 6:[90,0] };
  function faceHtml(n){ let h = ''; for(let k = 0; k < 9; k++) h += PIPS[n].indexOf(k) >= 0 ? '<i></i>' : '<span></span>'; return h; }
  function die(n, size){
    const d = document.createElement('div'); d.className = 'ds-die';
    d.style.width = d.style.height = size + 'px';
    const c = document.createElement('div'); c.className = 'ds-cube'; d.appendChild(c);
    const pad = Math.round(size * 0.12) + 'px', z = (size / 2) + 'px';
    for(let k = 1; k <= 6; k++){
      const f = document.createElement('div'); f.className = 'ds-f n' + k; f.style.padding = pad;
      f.style.transform = FACE_TF[k] + 'translateZ(' + z + ')'; f.innerHTML = faceHtml(k); c.appendChild(f);
    }
    d.__cube = c; setFace(d, n, false); return d;
  }
  function rotOf(n, turnsX, turnsY){ const r = SHOW_ROT[n] || [0, 0]; return 'rotateX(' + (r[0] + 360 * (turnsX || 0)) + 'deg) rotateY(' + (r[1] + 360 * (turnsY || 0)) + 'deg)'; }
  function setFace(d, n){ d.dataset.face = String(n); d.__cube.style.transform = rotOf(n); }
  // count 個を、1列 cols 個で中央そろえに並べたときの、それぞれの左上の位置
  function layout(count, size, gap, cx, cy, cols){
    cols = cols || 5;
    const rows = Math.ceil(count / cols), out = [];
    const h = rows * size + (rows - 1) * gap;
    for(let i = 0; i < count; i++){
      const r = Math.floor(i / cols), inRow = Math.min(cols, count - r * cols), c = i % cols;
      const w = inRow * size + (inRow - 1) * gap;
      out.push({ x: cx - w / 2 + c * (size + gap), y: cy - h / 2 + r * (size + gap) });
    }
    return out;
  }
  const put = (el, p, s) => { el.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)' + (s != null ? ' scale(' + s + ')' : ''); };
  const rnd6 = () => Math.floor(Math.random() * 6) + 1;
  function luckyNum(cp){ try{ return app.__edoLuckyNum ? app.__edoLuckyNum(cp) : null; }catch(e){ return null; } }

  let busy = null;
  // n：出た目　mult：何倍か　opts.roll：全部振る（faces を決めて done(合計, faces, ラッキーの数) を呼ぶ）
  // 【v1.8.2】フッターのサイコロ（タップしたところ）から、サイコロが分裂して ↖↑↗ と3Dで転がり出て（ふだんのサイコロと同じ転がり方）、上に並んで目が出ます
  //   ① タップしたサイコロ　② そこから 1 → 2 → 4 → 8 …と分裂して転がる　③ 並んだところで、倍の数ぶんの目が出る
  function play(n, mult, opts){
    opts = opts || {};
    const done = typeof opts.done === 'function' ? opts.done : null;
    const faces = []; for(let i = 0; i < mult; i++) faces.push(opts.roll ? rnd6() : n);
    const sum = faces.reduce((a, b) => a + b, 0);
    const lucky = opts.lucky >= 1 && opts.lucky <= 6 ? opts.lucky : null;
    const luckyCnt = lucky ? faces.filter(f => f === lucky).length : 0;
    let fired = false;
    const finish = () => { if(fired) return; fired = true; if(done) try{ done(sum, faces, luckyCnt); }catch(e){ console.warn('[dice-split]', e); } };
    if(document.hidden || opts.noAnim){ finish(); return { sum, faces, luckyCnt }; }
    css();
    if(busy){ try{ busy(); }catch(e){} }
    const W = window.innerWidth, H = window.innerHeight;
    const show = Math.min(SHOW_MAX, mult), cols = show > 20 ? 10 : Math.min(5, show);
    const gap = show > 20 ? 6 : 10;
    const size = Math.max(show > 20 ? 26 : 34, Math.min(72, Math.floor((Math.min(W, 520) - 32 - gap * (cols - 1)) / cols)));
    const cx = W / 2, cy = H * 0.42;
    const ov = document.createElement('div'); ov.id = 'edo-dice-split'; ov.setAttribute('data-edo-norc', '1');
    document.body.appendChild(ov);
    const timers = []; const later = (f, ms) => timers.push(setTimeout(f, ms));
    const end = () => { timers.forEach(clearTimeout); try{ ov.remove(); }catch(e){} if(busy === end) busy = null; finish(); };
    busy = end;
    // ① はじまり：フッターのサイコロ（タップしたところ）
    let from = { x: cx - size / 2, y: H - size * 2.5 };
    try{ const c = document.getElementById('dice-cube'); const r = c && c.getBoundingClientRect(); if(r && r.width) from = { x: r.left + r.width / 2 - size / 2, y: r.top + r.height / 2 - size / 2 }; }catch(e){}
    const L = layout(show, size, gap, cx, cy, cols);
    const FLY = 1150, SPLIT = 200;
    const els = [];
    // ② 分裂：1 → 2 → 4 → 8 …（同じ時に出るぶん）。それぞれ、ふだんのサイコロのように3Dでくるくる転がりながら、はねて並ぶ場所へ
    const land = (d, i) => { if(d.__stopped) return; d.__stopped = true; if(lucky && faces[i] === lucky) d.classList.add('lucky'); };
    let count = 0, wave = 0, t = 40;
    while(count < show){
      const next = count === 0 ? 1 : Math.min(show, count * 2), c0 = count;
      later(() => {
        for(let i = c0; i < next; i++){
          const d = die(n, size); ov.appendChild(d); els[i] = d; put(d, from, 0.55);
          const to = L[i], apexY = Math.min(from.y, to.y) - size * (0.9 + Math.random() * 0.6);
          const ax = from.x + (to.x - from.x) * 0.55;
          const sgn = () => (Math.random() < 0.5 ? -1 : 1);
          const tx = sgn() * (2 + Math.floor(Math.random() * 2)), ty = sgn() * (1 + Math.floor(Math.random() * 2));
          d.dataset.face = String(faces[i]);
          try{
            d.animate([
              { transform: 'translate(' + from.x + 'px,' + from.y + 'px) scale(.55)' },
              { transform: 'translate(' + ax + 'px,' + apexY + 'px) scale(1.08)', offset: .42 },
              { transform: 'translate(' + to.x + 'px,' + to.y + 'px) scale(1)', offset: .72 },
              { transform: 'translate(' + to.x + 'px,' + (to.y - size * 0.22) + 'px) scale(1)', offset: .84 },
              { transform: 'translate(' + to.x + 'px,' + to.y + 'px) scale(1)' }
            ], { duration: FLY, easing: 'ease-in-out', fill: 'forwards' });
            d.__cube.animate([
              { transform: 'rotateX(0deg) rotateY(0deg)' },
              { transform: rotOf(faces[i], tx, ty) }
            ], { duration: FLY, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
          }catch(e){ put(d, to, 1); }
          d.__cube.style.transform = rotOf(faces[i]);
          later(() => land(d, i), FLY);
        }
        try{ if(typeof sound !== 'undefined' && sound.playDiceRoll) sound.playDiceRoll(); }catch(e){}
      }, t);
      count = next; wave++; t += SPLIT;
    }
    const rows = Math.ceil(show / cols);
    const lb = document.createElement('div'); lb.className = 'ds-lb';
    lb.style.top = Math.round(cy + (rows * size + (rows - 1) * gap) / 2 + 14) + 'px';
    ov.appendChild(lb);
    const more = mult - show;
    // ③ 全部止まったら、合計を出します
    const landAll = t - SPLIT + FLY + 250;
    later(() => {
      els.forEach((d, i) => { if(d) land(d, i); });
      if(!opts.roll) lb.textContent = n + ' × ' + mult + ' ＝ ' + (n * mult) + 'マス';
      else {
        let h = '合計 ' + sum + 'マス';
        if(more > 0) h += '<small>（ほか' + more + 'こも合計に入っています）</small>';
        if(luckyCnt) h += '<small>🔯 ラッキーナンバー ' + FACE(lucky) + ' が' + luckyCnt + 'こ ＋￥' + (50000 * luckyCnt).toLocaleString('ja-JP') + '</small>';
        lb.innerHTML = h;
      }
      lb.classList.add('on');
    }, landAll);
    const hold = opts.roll ? 1500 + (luckyCnt ? 500 : 0) : 1300;
    later(() => ov.classList.add('out'), landAll + hold);
    later(end, landAll + hold + 450);
    return { sum, faces, luckyCnt };
  }
  // 【v1.8.2】のりものなどで倍になるときは、フッターのサイコロを隠します（真ん中のサイコロと見まちがえないように）
  //   サイコロをタップしたときに隠し、コマが進み終わったら（サイコロを振っている・進んでいるあいだが終わったら）また出します
  let hideT = null, waitT = null;
  function showCube(){ clearTimeout(hideT); clearInterval(waitT); hideT = waitT = null; const c = document.getElementById('dice-footer-container'); if(c) c.classList.remove('edo-ds-hide'); }
  function showCubeWhenDone(){
    clearInterval(waitT); const t0 = Date.now();
    waitT = setInterval(() => { if((!app.isRolling && !app.moveInterval) || Date.now() - t0 > 60000) showCube(); }, 300);
  }
  app.__edoHideCube = function(){
    try{ css(); const c = document.getElementById('dice-footer-container'); if(c) c.classList.add('edo-ds-hide'); clearTimeout(hideT); hideT = setTimeout(showCube, 90000); }catch(e){}
    return true;
  };
  app.__edoShowCube = showCube;
  // 見るだけ（倍の数だけ増える）
  app.__edoDiceSplit = function(n, mult){
    n = Math.round(Number(n)); mult = Math.round(Number(mult));
    if(!(n >= 1 && n <= 6) || !(mult >= 2)) return false;
    try{ play(n, mult, {}); return true; }catch(e){ return false; }
  };
  // 増えたサイコロを全部振って、合計で進む（ラッキーナンバーの目1こにつき ＋￥50,000）
  app.__edoDiceMulti = function(cp, n, mult, done){
    n = Math.round(Number(n)); mult = Math.round(Number(mult));
    const lucky = luckyNum(cp);
    let called = false;
    const cb = (sum, faces, cnt) => {
      if(called) return; called = true;
      try{ if(cnt > 0 && app.__edoLuckyPay) app.__edoLuckyPay(cp, cnt, faces.length); }catch(e){}
      done && done(sum, faces, cnt);
      showCubeWhenDone();
    };
    try{ play(n, mult, { roll: true, lucky: lucky, done: cb, noAnim: !!app.__edoDiceNoAnim }); }
    catch(e){ let s = 0; const f = []; for(let i = 0; i < mult; i++){ const v = rnd6(); f.push(v); s += v; } cb(s, f, lucky ? f.filter(x => x === lucky).length : 0); }
  };
  // 倍になるかどうか（サイコロを振る前の状態から）：ラッキーナンバーを2回払わないように使います
  app.__edoWillMulti = function(cp){
    try{
      if(!cp) return false;
      if(cp.isFlying || cp.dice10) return true;
      return Number(cp.wheelchairTurns || 0) === 0 && !!(cp.vehicle || cp.rocketBoost);
    }catch(e){ return false; }
  };
  // 【v1.8.2】フッターのサイコロ（ふだんのサイコロ）も、のりもののときに転がるサイコロと同じ見た目に（白・黒いふち・黒い目・1だけ赤い大きな目）
  function cubeCss(){
    if(document.getElementById('edo-ds-cube-style')) return;
    const st = document.createElement('style'); st.id = 'edo-ds-cube-style';
    st.textContent = '#dice-cube .dice-face.ds-pips{box-sizing:border-box;background:#fff!important;border:3px solid #1e293b!important;border-radius:18%!important;'
      + 'display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));padding:9px;font-size:0!important;line-height:0;'
      + 'box-shadow:0 6px 14px rgba(0,0,0,.3)!important}'
      + '#dice-cube .dice-face.ds-pips i,#dice-cube .dice-face.ds-pips span{display:block;min-width:0;min-height:0;padding:0;font-size:0;line-height:0}'
      + '#dice-cube .dice-face.ds-pips i{margin:auto;width:62%;height:62%;border-radius:50%;background:#1e293b}'
      + '#dice-cube .dice-face.ds-pips.n1 i{background:#e11d48;width:80%;height:80%}';
    document.head.appendChild(st);
  }
  function paintCube(){
    try{
      const cube = document.getElementById('dice-cube'); if(!cube) return false;
      cubeCss();
      const box = document.getElementById('dice-footer-container'); if(box) box.setAttribute('data-edo-norc', '1');
      cube.querySelectorAll('.dice-face').forEach(f => {
        if(f.classList.contains('ds-pips')) return;
        const m = /face-(\d)/.exec(f.className); const n = m ? Number(m[1]) : 0; if(!(n >= 1 && n <= 6)) return;
        let h = ''; for(let k = 0; k < 9; k++) h += PIPS[n].indexOf(k) >= 0 ? '<i></i>' : '<span></span>';
        f.innerHTML = h; f.classList.add('ds-pips', 'n' + n); f.setAttribute('aria-label', String(n));
      });
      return true;
    }catch(e){ return false; }
  }
  app.__edoPaintDiceCube = paintCube;
  paintCube();
  { let k = 0; const t = setInterval(() => { paintCube(); if(++k >= 20) clearInterval(t); }, 1500); }
  window.__EDOGAWA_DICE_SPLIT_TEST = { layout: layout, play: play };
})();

}catch(e){setTimeout(function(){throw e},0)}
/* ==== edogawa-v39-footer ==== */
try{
(function(){"use strict";const app=window.EdogawaSugoroku;if(!app)return;function relabel(){const btn=document.getElementById("roll-dice-btn");const label=document.getElementById("roll-dice-btn-label");if(!btn||!label)return;const cp=app.players?.[app.currentPlayerIdx];if(!cp)return;const dieIcon=btn.querySelector("span:first-child");let stateText="";if(cp.skipTurn)stateText=cp.skipTurnType==="railTransfer"?"🚉 乗換中 1回休み":"🛌 1回休み";else if(cp.wheelchairTurns>0)stateText=`🦽 ケガ中 あと${cp.wheelchairTurns}回`;const box=document.getElementById("active-player-footer");const nlen=String(cp.name||"").length;if(box){box.classList.toggle("is-long-name",nlen>=5);box.classList.toggle("is-long-name6",nlen>=6)}const badge=document.getElementById("active-player-status-badge");if(badge){if(cp.skipTurn)badge.textContent="1回休み";else if(cp.wheelchairTurns>0)badge.textContent=`ケガ あと${cp.wheelchairTurns}回`}if(stateText){btn.classList.add("is-state-only");if(dieIcon)dieIcon.style.display="none";label.innerHTML=stateText}else{btn.classList.remove("is-state-only");if(dieIcon)dieIcon.style.display=""}}EdoU.hook.after("updateHUD",(function(){try{relabel()}catch(e){}}));app._v38Relabel=relabel})();
}catch(e){setTimeout(function(){throw e},0)}
