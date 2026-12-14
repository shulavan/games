/* 江戸川双六 ver1.8.1：ミニゲーム共通（mg/mg-common.js） tools/mgsplit.js で作りました
   ・ゲームのファイル（mg/◯◯.html・mg2d/◯◯.html）の <head> のいちばん最初で読みこみます
   ・これまで、全ゲーム入りの minigames.html がゲームを書き出す前にしていたことを、ここでします */
(function(){
  'use strict';
  var M = window.__EDO_MG || {};
  var game = M.game || '';
  var q = new URLSearchParams(location.search);
  // 単独で開いたとき（双六・ミニゲームのメニューの中ではないとき）は、メニューの「遊ぶ」と同じしくみで遊びます
  try{
    if (window.top === window && q.get('solo') !== '1' && !q.get('game')){
      location.replace('minigames.html?play=' + encodeURIComponent(game) + (M.d2 ? '&d2=1' : ''));
      return;
    }
  }catch(e){}
  // これまでの起動役の見た目（ゲームの見た目より先に入れます）
  try{
    var st0 = document.createElement('style'); st0.id = 'edo-mg-base';
    st0.textContent = "html,body{margin:0;padding:0;height:100%;background:#020617;color:#e2e8f0;\n    font-family:-apple-system,BlinkMacSystemFont,\"Hiragino Sans\",sans-serif}";
    (document.head || document.documentElement).appendChild(st0);
  }catch(e){}
  try{
    /* 【江戸川双六 ver1.1.21】読み込み中の画面も、選んだ背景色にします（黒い画面をはさまないため） */
    (function(){ try{
      // 【ver1.6.2】ミニゲーム集（単体のメニューと、そこから遊ぶゲーム）は「双六ブラック」で統一します
      var q0 = new URLSearchParams(location.search); if (!q0.get('game') || q0.get('solo') === '1') return;
      var k = localStorage.getItem('edogawa_theme_v1') || 'black';
      var c = { blue:['#4285F4','#ffffff'], red:['#EA4335','#ffffff'], yellow:['#FBBC05','#1f2937'], green:['#2F9E4C','#ffffff'], white:['#f1f5f9','#0f172a'] }[k];
      if(c){ var st = document.createElement('style');
        st.textContent = 'html,body{background:' + c[0] + ' !important;color:' + c[1] + ' !important}#boot .s{color:' + c[1] + ' !important;opacity:.8}';
        document.head.appendChild(st); }
    }catch(e){} })();
    
  }catch(e){}
  function tell(type, extra){
    try{ var msg = { type:type, version:'minigames-1.0' }; if (extra) for (var k in extra) msg[k] = extra[k]; parent.postMessage(msg, '*'); }catch(e){}
  }
  
  // 【v122】双六の画面にもどったのに音が鳴り続けないように、
  //         「閉じました」の合図をもらったら、音をぜんぶ止めます。
  (function(){
    var ctxs = [];
    ['AudioContext','webkitAudioContext'].forEach(function(k){
      var C = window[k];
      if(typeof C !== 'function') return;
      function Wrapped(a){ var c = new C(a); try{ ctxs.push(c); }catch(e){} return c; }
      Wrapped.prototype = C.prototype;
      try{ window[k] = Wrapped; }catch(e){}
    });
    window.addEventListener('message', function(e){
      var d = (e && e.data) || {};
      if(d.type !== 'EDOGAWA_MINIGAME_TEARDOWN') return;
      try{
        var ms = document.querySelectorAll('audio,video');
        for(var i=0;i<ms.length;i++){ try{ ms[i].pause(); ms[i].muted = true; }catch(_){} }
      }catch(_){}
      for(var j=0;j<ctxs.length;j++){
        var c = ctxs[j];
        if(!c || c.state === 'closed') continue;
        try{ var p1 = c.suspend && c.suspend(); if(p1 && p1.catch) p1.catch(function(){}); }catch(_){}
        try{ var p2 = c.close && c.close();     if(p2 && p2.catch) p2.catch(function(){}); }catch(_){}
      }
      try{ window.__edoStopTrainSound && window.__edoStopTrainSound(); }catch(_){}
    });
  })();
  
  // 【ver1.4.1】画質（sugoroku.html の設定「🖼️ 画質」）。古いスマホで3Dのミニゲームを軽くします
  //   ・標準：解像度を最大1倍　・軽い：解像度0.75倍・影なし・ふちのなめらかさ（antialias）なし
  //   ・自動のとき：1秒に28コマを下回り続けたら、遊んでいる途中でも解像度を下げます（最小0.6倍）
  //   ・1秒ごとに、なめらかさ（fps）を親（sugoroku.html）に知らせます（自動の画質を決めるのに使います）
  try{
    var EQ = { lv:'high', auto:true };
    try{ EQ = JSON.parse(localStorage.getItem('edogawa_quality_eff_v1') || 'null') || EQ; }catch(e){}
    var EQ_CAP = EQ.lv === 'low' ? 0.75 : EQ.lv === 'mid' ? 1 : 99, EQ_LOW = EQ.lv === 'low';
    if (EQ_LOW && window.HTMLCanvasElement){
      var gcq = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(t, o){ if (/webgl/i.test(String(t))) o = Object.assign({}, o || {}, { antialias:false }); return gcq.call(this, t, o); };
    }
    var eqPatch = function(r){
      if (!r || r.__edoQ || typeof r.setPixelRatio !== 'function') return; r.__edoQ = true;
      var sp = r.setPixelRatio.bind(r), want = r.getPixelRatio ? r.getPixelRatio() : 1, dyn = 99;
      r.setPixelRatio = function(v){ want = Number(v) || 1; sp(Math.min(want, EQ_CAP, dyn)); };
      r.setPixelRatio(want);
      if (EQ_LOW){ try{ Object.defineProperty(r.shadowMap, 'enabled', { configurable:true, get:function(){ return false; }, set:function(){} }); }catch(e){} }
      if (typeof r.render !== 'function') return;
      var rd = r.render, fr = 0, t0 = (window.performance ? performance.now() : Date.now()), slow = 0;
      r.render = function(){
        fr++;
        var t = window.performance ? performance.now() : Date.now();
        if (t - t0 >= 1000){
          var fps = Math.round(fr * 1000 / (t - t0)); fr = 0; t0 = t;
          if (EQ.auto){
            if (fps < 28){ slow++; if (slow >= 2 && r.getPixelRatio() > 0.65){ dyn = Math.max(0.6, r.getPixelRatio() - 0.25); sp(Math.min(want, EQ_CAP, dyn)); slow = 0; } }
            else slow = 0;
          }
          try{ var c = r.domElement; parent.postMessage({ type:'EDOGAWA_PERF', game:game, fps:fps, pr:r.getPixelRatio(), lv:EQ.lv, w:c ? c.width : 0, h:c ? c.height : 0 }, '*'); }catch(e){}
        }
        return rd.apply(r, arguments);
      };
    };
    var eqFailed = false;
    var eqFail = function(why){
      if (eqFailed) return; eqFailed = true;
      try{ console.warn('[3D]', why); }catch(e){}
      try{ parent.postMessage({ type:'EDOGAWA_MINIGAME_START_FAILED', game:game, reason:'webgl', detail:String(why || '') }, '*'); }catch(e){}
    };
    window.__edoWebglFail = eqFail;
    // three.js が WebGL を作れなかったときのエラー（画面が真っ黒のまま）も拾います
    window.addEventListener('error', function(ev){ var m = String((ev && (ev.message || (ev.error && ev.error.message))) || ''); if (/WebGL|webgl|creating WebGL context/.test(m)) eqFail(m); });
    var eqWrap = function(Orig){
      if (typeof Orig !== 'function' || Orig.__edoQ) return Orig;
      // 【ver1.6.1】3Dの画面（WebGL）を作れない・とちゅうで失われた端末では、真っ黒のまま止まらないようにします
      //   ① 作れなかったら、軽い設定（antialias なし・省電力の指定なし）でもう一度　② それでもだめ／失われて戻らないときは、親へ「開始できなかった」を知らせます
      var R = function(p){
        p = Object.assign({}, p || {}); if (EQ_LOW) p.antialias = false;
        var r;
        try { r = new Orig(p); }
        catch (e1) {
          try { r = new Orig(Object.assign({}, p, { antialias:false, powerPreference:'default', failIfMajorPerformanceCaveat:false })); }
          catch (e2) { eqFail('WebGLを作れませんでした：' + ((e2 && e2.message) || e2)); throw e2; }
        }
        try {
          var gl = r.getContext && r.getContext();
          if (!gl || (gl.isContextLost && gl.isContextLost())) eqFail('WebGLの画面がありません');
          var cv = r.domElement, lostT = null;
          if (cv && cv.addEventListener){
            cv.addEventListener('webglcontextlost', function(ev){ try{ ev.preventDefault(); }catch(x){} clearTimeout(lostT); lostT = setTimeout(function(){ eqFail('WebGLの画面が失われました'); }, 3000); }, false);
            cv.addEventListener('webglcontextrestored', function(){ clearTimeout(lostT); }, false);
          }
        } catch (e3) {}
        eqPatch(r); return r;
      };
      R.prototype = Orig.prototype; try{ Object.setPrototypeOf(R, Orig); }catch(e){} R.__edoQ = true;
      return R;
    };
    if (!('THREE' in window)){
      var eqNs;
      Object.defineProperty(window, 'THREE', { configurable:true, enumerable:true,
        get:function(){ return eqNs; },
        set:function(v){
          eqNs = v;
          try{
            if (v && typeof v === 'object'){
              if (v.WebGLRenderer) v.WebGLRenderer = eqWrap(v.WebGLRenderer);
              else { var real; Object.defineProperty(v, 'WebGLRenderer', { configurable:true, enumerable:true, get:function(){ return real; }, set:function(x){ real = eqWrap(x); } }); }
            }
          }catch(e){}
        } });
    }
    window.__EDOGAWA_QUALITY = EQ;
  }catch(e){}

  // 【ver1.2.3】マルチプレイ中は、3Dの画面（WebGL）も閲覧モードで映せるように、描いた絵を残しておきます
  try{
    var mpOn = false; try{ mpOn = parent !== window && typeof parent.__EDO_MP_ON === 'function' && !!parent.__EDO_MP_ON(); }catch(e){}
    if (mpOn && window.HTMLCanvasElement && !HTMLCanvasElement.prototype.__edoKeep){
      var gc = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(t, o){ if (/webgl/i.test(String(t))) o = Object.assign({}, o || {}, { preserveDrawingBuffer:true }); return gc.call(this, t, o); };
      HTMLCanvasElement.prototype.__edoKeep = true;
    }
  }catch(e){}

  tell('EDOGAWA_MINIGAMES_LOADED', { game:game });
  // 絵文字の置きかえ（新しい絵文字を表示できない端末）
  try{
    (function(){
      // 【ver1.4.2】新しい絵文字を、表示できない端末でだけ、古くからある絵文字に置きかえて表示します。
      //   ・iOS 15 以上（と Android など）が対象。iOS 14 以下はそのまま表示します（推奨環境の外）
      //   ・その端末が表示できるかは、版ごとに代表の絵文字を1回描いて確かめます（表示できる版は置きかえません）
      //   ・画面の文字（JSONから読んだ文も含む）と、canvas に描く文字（fillText）の両方を置きかえます
      if (window.__edoEmojiFixOn !== undefined) return;
      window.__edoEmojiFixOn = false;
      var T = {"13.1": {"\ud83d\ude2e\u200d\ud83d\udca8": "\ud83d\ude24", "\ud83d\ude36\u200d\ud83c\udf2b": "\ud83d\ude36", "\ud83d\ude35\u200d\ud83d\udcab": "\ud83d\ude35", "\u2764\u200d\ud83d\udd25": "\ud83d\udd25", "\ud83e\uddd4\u200d\u2642": "\ud83e\uddd4", "\ud83e\uddd4\u200d\u2640": "\ud83e\uddd4", "\u2764\u200d\ud83e\ude79": "\u2764\ufe0f"}, "14": {"\ud83e\uded8": "\ud83e\udd5c", "\ud83e\udee6": "\ud83d\udc44", "\ud83e\udee7": "\ud83d\udca7", "\ud83e\udeb8": "\ud83d\udc1a", "\ud83e\ude7c": "\ud83e\uddaf", "\ud83e\udee5": "\ud83d\ude36", "\ud83e\udeb9": "\ud83d\udc26", "\ud83e\udd79": "\ud83e\udd7a", "\ud83e\udee4": "\ud83d\ude15", "\ud83e\udee2": "\ud83e\udd2d", "\ud83e\udee3": "\ud83d\ude48", "\ud83e\udeac": "\ud83e\uddff", "\ud83e\udef0": "\ud83d\udc4c", "\ud83e\udef6": "\ud83e\udd32", "\ud83d\udff0": "\uff1d", "\ud83e\udeaa": "\ud83d\udcb3", "\ud83e\udef5": "\ud83d\udc49", "\ud83e\uded9": "\ud83c\udffa", "\ud83e\udef2": "\ud83e\udd1a", "\ud83e\udeb7": "\ud83c\udf38", "\ud83e\udeab": "\ud83d\udd0b", "\ud83e\udee0": "\ud83d\ude13", "\ud83e\udea9": "\ud83c\udf89", "\ud83e\udeba": "\ud83d\udc23", "\ud83e\udef3": "\ud83e\udd1a", "\ud83e\udef4": "\ud83e\udd32", "\ud83e\udec5": "\ud83e\udd34", "\ud83d\udedd": "\ud83c\udfa2", "\ud83e\uded7": "\ud83e\udd64", "\ud83e\udec3": "\ud83e\udd30", "\ud83e\udec4": "\ud83e\udd30", "\ud83e\udef1": "\ud83e\udd1a", "\ud83d\udedf": "\u2693", "\ud83e\udee1": "\ud83d\ude47", "\ud83e\uddcc": "\ud83d\udc79", "\ud83d\udede": "\u2699\ufe0f", "\ud83e\ude7b": "\ud83e\uddb4"}, "15": {"\ud83d\udc26\u200d\u2b1b": "\ud83d\udc26", "\ud83e\udecf": "\ud83d\udc34", "\ud83e\ude88": "\ud83c\udfb5", "\ud83e\udead": "\ud83c\udf90", "\ud83e\udeda": "\ud83e\udd54", "\ud83e\udebf": "\ud83e\udda2", "\ud83e\ude76": "\ud83e\udd0d", "\ud83e\udeae": "\ud83d\udc87", "\ud83e\udebb": "\ud83c\udf37", "\ud83e\udebc": "\ud83d\udc19", "\ud83e\udeaf": "\ud83d\udd31", "\ud83e\udef7": "\ud83e\udd1a", "\ud83e\ude75": "\ud83d\udc99", "\ud83e\ude87": "\ud83e\udd41", "\ud83e\udece": "\ud83e\udd8c", "\ud83e\udedb": "\ud83e\uded1", "\ud83e\ude77": "\ud83d\udc97", "\ud83e\udef8": "\ud83e\udd1a", "\ud83e\udee8": "\ud83d\ude35", "\ud83e\udebd": "\ud83e\udeb6", "\ud83d\udedc": "\ud83d\udcf6"}, "15.1": {"\u26d3\u200d\ud83d\udca5": "\u26d3\ufe0f", "\ud83c\udf44\u200d\ud83d\udfeb": "\ud83c\udf44", "\ud83e\uddd1\u200d\ud83e\uddd1\u200d\ud83e\uddd2\u200d\ud83e\uddd2": "\ud83d\udc6a", "\ud83e\uddd1\u200d\ud83e\uddd1\u200d\ud83e\uddd2": "\ud83d\udc6a", "\ud83e\uddd1\u200d\ud83e\uddd2\u200d\ud83e\uddd2": "\ud83d\udc6a", "\ud83e\uddd1\u200d\ud83e\uddd2": "\ud83d\udc6a", "\ud83d\ude42\u200d\u2194": "\ud83d\ude42", "\ud83d\ude42\u200d\u2195": "\ud83d\ude42", "\ud83c\udf4b\u200d\ud83d\udfe9": "\ud83c\udf4b", "\ud83d\udc26\u200d\ud83d\udd25": "\ud83e\udd85"}, "16": {"\ud83c\udde8\ud83c\uddf6": "\ud83c\udff3\ufe0f", "\ud83e\udee9": "\ud83d\ude2a", "\ud83e\udec6": "\ud83d\udc46", "\ud83e\ude89": "\ud83c\udfbb", "\ud83e\udebe": "\ud83c\udf33", "\ud83e\udedc": "\ud83e\udd55", "\ud83e\ude8f": "\u26cf\ufe0f", "\ud83e\udedf": "\ud83d\udca6"}, "17": {"\ud83e\uddd1\u200d\ud83e\ude70": "\ud83d\udc83", "\ud83e\udeea": "\ud83d\ude16", "\ud83e\udeef": "\ud83d\udca5", "\ud83e\udec8": "\ud83e\udd8d", "\ud83d\uded8": "\u26f0\ufe0f", "\ud83e\udecd": "\ud83d\udc0b", "\ud83e\ude8e": "\ud83d\udcb0", "\ud83e\ude8a": "\ud83c\udfba"}, "18": {"\ud83e\udeeb": "\ud83d\ude2b", "\ud83e\ude8c": "\u270f\ufe0f", "\ud83e\udef9": "\ud83d\udc4d", "\ud83e\udefa": "\ud83d\udc4d", "\ud83d\uded9": "\ud83d\uddfc", "\ud83e\ude8b": "\u2604\ufe0f", "\ud83e\udecc": "\ud83e\udd8b", "\ud83e\ude8d": "\ud83c\udfa3", "\ud83e\udedd": "\ud83e\udd52"}}, REP = {"13.1": "\ud83d\ude2e\u200d\ud83d\udca8", "14": "\ud83e\udee0", "15": "\ud83e\udebc", "15.1": "\ud83c\udf4b\u200d\ud83d\udfe9", "16": "\ud83e\udee9", "17": "\ud83e\udecd", "18": "\ud83e\udeeb"};
      try{
        var ua = navigator.userAgent || '', m = ua.match(/\b(?:iPhone|iPad|iPod)\b.*?OS (\d+)_/);
        if (m && +m[1] < 15) return;                       // iOS 14 以下：そのまま
      }catch(e){}
      function can(){ var c = document.createElement('canvas'); c.width = c.height = 40; return c; }
      function supported(e){
        try{
          var c = can(), x = c.getContext('2d', { willReadFrequently:true });
          if (!x) return true;
          x.font = '32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
          x.textBaseline = 'top'; x.fillStyle = '#000';
          var w = x.measureText(e).width, r = x.measureText('😀').width;
          if (r > 0 && w > r * 1.4) return false;          // 組み合わせが2つ以上に分かれた
          x.fillText(e, 2, 2);
          var d = x.getImageData(0, 0, 40, 40).data;
          for (var i = 0; i < d.length; i += 4){
            if (d[i + 3] > 40 && (Math.abs(d[i] - d[i + 1]) + Math.abs(d[i + 1] - d[i + 2])) > 60) return true;   // 色がついた絵
          }
          return false;                                     // □ や ？ だけ
        }catch(e){ return true; }
      }
      var KEY = 'edogawa_emoji_fix_v1', bad = null;
      try{ var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv && sv.ua === navigator.userAgent) bad = sv.bad; }catch(e){}
      function check(){
        if (bad) return bad;
        bad = [];
        Object.keys(REP).forEach(function(v){ if (!supported(REP[v])) bad.push(v); });
        try{ localStorage.setItem(KEY, JSON.stringify({ ua:navigator.userAgent, bad:bad })); }catch(e){}
        return bad;
      }
      function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
      var MAP = null, RE = null, TEST = null;
      function build(){
        var vs = check(); if (!vs.length) return false;
        MAP = {}; var keys = [];
        vs.forEach(function(v){ Object.keys(T[v] || {}).forEach(function(k){ MAP[k] = T[v][k]; keys.push(k); }); });
        keys.sort(function(a, b){ return b.length - a.length; });
        // 異体字セレクタ（FE0F）はあってもなくても、肌の色はついていても置きかえます
        var alt = keys.map(function(k){ return Array.from(k).map(function(ch){ return esc(ch) + '️?'; }).join(''); });
        var src = '(?:' + alt.join('|') + ')[\\u{1F3FB}-\\u{1F3FF}]?';
        if (vs.indexOf('15.1') >= 0) src += '|\\u200D\\u27A1\\uFE0F?';          // 「右向き」の組み合わせは向きを外します
        RE = new RegExp(src, 'gu'); TEST = new RegExp(src, 'u');
        return true;
      }
      function fix(s){
        if (typeof s !== 'string' || !s || !TEST || !TEST.test(s)) return s;
        return s.replace(RE, function(mm){
          if (/^‍➡/.test(mm)) return '';
          var k = mm.replace(/[️]|[\u{1F3FB}-\u{1F3FF}]/gu, '');
          return MAP[k] != null ? MAP[k] : mm;
        });
      }
      window.__edoEmojiFix = function(s){ return TEST ? fix(s) : s; };
      function boot(){
        if (!build()) return;
        window.__edoEmojiFixOn = true;
        // canvas に描く文字
        try{
          var P = CanvasRenderingContext2D.prototype;
          ['fillText','strokeText','measureText'].forEach(function(n){
            var o = P[n]; if (typeof o !== 'function' || o.__edoEF) return;
            var f = function(t){ var a = Array.prototype.slice.call(arguments); a[0] = fix(String(t)); return o.apply(this, a); };
            f.__edoEF = true; P[n] = f;
          });
        }catch(e){}
        // 画面の文字
        var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|NOSCRIPT)$/;
        function fixText(n){ var v = n.nodeValue, f = fix(v); if (f !== v) n.nodeValue = f; }
        function walk(root){
          if (!root) return;
          if (root.nodeType === 3){ if (!root.parentNode || !SKIP.test(root.parentNode.nodeName)) fixText(root); return; }
          if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
          if (root.nodeType === 1 && SKIP.test(root.nodeName)) return;
          var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
          while ((n = w.nextNode())){ if (!n.parentNode || !SKIP.test(n.parentNode.nodeName)) fixText(n); }
        }
        function start(){
          walk(document.body || document.documentElement);
          try{
            new MutationObserver(function(list){
              for (var i = 0; i < list.length; i++){
                var r = list[i];
                if (r.type === 'characterData') walk(r.target);
                else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
              }
            }).observe(document.documentElement, { childList:true, subtree:true, characterData:true });
          }catch(e){}
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
      }
      try{ boot(); }catch(e){}
      window.__EDOGAWA_EMOJI_FIX_INFO = function(){ return { 置きかえる版: check(), 動作中: window.__edoEmojiFixOn }; };
    })();
  }catch(e){}
  // ミニゲーム集のメニューから遊んでいるとき
  if (q.get('solo') === '1'){
    window.__EDOGAWA_SOLO = true;
    try{ var gi = Storage.prototype.getItem; Storage.prototype.getItem = function(k){ return k === 'edogawa_theme_v1' ? 'black' : gi.apply(this, arguments); }; }catch(e){}
  }
  try{
    var ns = document.createElement('style'); ns.id = 'edo-noselect';
    ns.textContent = 'html,body,body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}' +
      'input,textarea,select,[contenteditable],[contenteditable] *{-webkit-user-select:text!important;user-select:text!important}' +
      'canvas,button,.touch-btn{-webkit-tap-highlight-color:transparent}';
    (document.head || document.documentElement).appendChild(ns);
    var HOLD = '#machineCanvas,.machine-canvas,.touch-btn,.fire-btn,.btn-accel,[data-hold]';
    document.addEventListener('touchstart', function(e){
      var t = e.target;
      if (t && t.closest && t.closest(HOLD) && e.cancelable) e.preventDefault();
    }, { passive:false, capture:true });
    document.addEventListener('contextmenu', function(e){
      var t = e.target;
      if (!(t && t.closest && t.closest('input,textarea,[contenteditable]'))) e.preventDefault();
    }, true);
    document.addEventListener('selectstart', function(e){
      var t = e.target;
      if (!(t && t.closest && t.closest('input,textarea,[contenteditable]'))) e.preventDefault();
    }, true);
  }catch(e){}

  // 閲覧モード：遊んでいる様子をほかの人に見せるため、親に知らせます（ゲームの中身を読み終わってから）
  document.addEventListener('DOMContentLoaded', function(){
    try{ if (parent !== window && typeof parent.__EDO_MINI_BOOT === 'function') parent.__EDO_MINI_BOOT(game, window); }catch(e){}
  });
})();
