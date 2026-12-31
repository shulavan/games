/* 江戸川双六：顔だけの絵文字に「首と胸まで」の体を付ける共通部品（クエスト・ホテル・診療所などで共通）
   EdoBody.isHead(絵文字) … 顔・頭だけの絵文字か（😀🥸👶🧒🧑🧓🧔👼 など。その端末の絵柄で肩まで描かれていれば false）。肩まで描かれている絵文字（👮👷👳🧕💂🕵️🤴👸🎅🧑‍💼 など）や全身の絵文字は false
   EdoBody.svg(seed)      … 体のSVG（服10種類×色10色。seed で決まります）
   EdoBody.html(顔, seed)  … 顔＋体を重ねたHTML（大きさは親の font-size の em で決まります）
   EdoBody.seed(文字)      … 文字から seed を作ります */
(function(){
  'use strict';
  if(window.EdoBody) return;
  // 顔（スマイリー）と、頭だけの人の絵文字（帽子・制服・ターバンなどで肩まで描かれているものは入れません）。肌の色・髪型（🦰🦱🦳🦲）・性別（♂♀）の組み合わせも頭だけとして扱います
  const FACE = '[\\u{1F600}-\\u{1F64F}\\u{1F910}-\\u{1F92F}\\u{1F970}-\\u{1F97F}\\u{1F9D0}\\u{1FAE0}-\\u{1FAEF}\\u{1F47D}\\u{1F47B}\\u{1F480}\\u{1F916}\\u{1F47F}\\u{263A}\\u{2639}]';
  const HEAD = '[\\u{1F476}\\u{1F9D2}\\u{1F466}\\u{1F467}\\u{1F9D1}\\u{1F468}\\u{1F469}\\u{1F9D3}\\u{1F474}\\u{1F475}\\u{1F9D4}\\u{1F471}\\u{1F47C}]';
  const RE = new RegExp('^(?:' + FACE + '\\u{FE0F}?(?:\\u{200D}[\\u{2194}\\u{2195}\\u{1F32B}\\u{1F4A5}\\u{1F635}]\\u{FE0F}?)?|' + HEAD + '[\\u{1F3FB}-\\u{1F3FF}]?\\u{FE0F}?(?:\\u{200D}[\\u{1F9B0}-\\u{1F9B3}\\u{2640}\\u{2642}]\\u{FE0F}?)?)$', 'u');
  // 端末によって絵文字の絵柄がちがいます（例：iPhone の 👨👩👱👨‍🦳 は肩まで描かれていますが、Android は頭だけ）。
  // そこで、実際にその端末で絵文字を描いてみて、いちばん下が横に広がっている（＝肩がある）ときは体を付けません。
  const SH = {};
  function shoulders(f){
    if(Object.prototype.hasOwnProperty.call(SH, f)) return SH[f];
    let r = false;
    try{
      const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d', { willReadFrequently:true });
      g.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f, N / 2, N / 2);
      const d = g.getImageData(0, 0, N, N).data, A = (x, y) => d[(y * N + x) * 4 + 3] > 60;
      let t = N, b = -1, l = N, rr = -1;
      for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) if(A(x, y)){ if(y < t) t = y; if(y > b) b = y; if(x < l) l = x; if(x > rr) rr = x; }
      if(b > t + 20){
        // 下から45%の各行の「塗られている幅」。肩のある絵文字は、首で細くなってから、いちばん下で横に広がります
        // （長い髪がまっすぐ下まで垂れている絵柄は、途中で細くならないので肩とは見なしません）
        const W = rr - l + 1, H = b - t + 1, row = y => { let n = 0; for(let x = l; x <= rr; x++) if(A(x, y)) n++; return n / W; };
        let last = 0, neck = 1;
        for(let y = b - Math.round(H * .05); y <= b - Math.round(H * .01); y++) last = Math.max(last, row(y));
        for(let y = b - Math.round(H * .45); y <= b - Math.round(H * .12); y++) neck = Math.min(neck, row(y));
        r = last > .72 && neck < last * .7;
      }
    }catch(e){}
    return (SH[f] = r);
  }
  const isHead = f => { if(!f) return false; const k = String(f).trim(); return RE.test(k) && !shoulders(k); };
  const SKIN = '#FFC83D', SKIN2 = '#E6A321';
  const BODY = [
    // 0 スーツとネクタイ
    c => '<path d="M8 140 Q12 72 66 58 L134 58 Q188 72 192 140Z" fill="#334155"/><path d="M78 58 L100 100 L122 58Z" fill="#f8fafc"/><path d="M95 66 L105 66 L109 112 L100 124 L91 112Z" fill="' + c + '"/><path d="M78 58 L100 100 L86 140 L60 140 L66 66Z" fill="#1e293b"/><path d="M122 58 L100 100 L114 140 L140 140 L134 66Z" fill="#1e293b"/>',
    // 1 Tシャツ
    c => '<path d="M8 140 Q10 76 60 58 L140 58 Q190 76 192 140Z" fill="' + c + '"/><path d="M76 58 Q100 82 124 58" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="6"/>',
    // 2 パーカー
    c => '<path d="M8 140 Q10 72 58 56 L142 56 Q190 72 192 140Z" fill="' + c + '"/><path d="M62 56 Q100 108 138 56 Q120 48 100 50 Q80 48 62 56Z" fill="rgba(0,0,0,.2)"/><path d="M90 84 L88 118 M110 84 L112 118" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/><rect x="72" y="118" width="56" height="22" rx="6" fill="rgba(0,0,0,.15)"/>',
    // 3 セーラー服
    c => '<path d="M8 140 Q10 74 60 58 L140 58 Q190 74 192 140Z" fill="#f8fafc"/><path d="M60 58 L100 112 L140 58 L170 70 L150 96 L100 128 L50 96 L30 70Z" fill="#1e3a8a"/><path d="M42 74 L100 120 L158 74" fill="none" stroke="#f8fafc" stroke-width="4"/><path d="M88 112 L100 132 L112 112 L100 120Z" fill="' + c + '"/>',
    // 4 着物（えり合わせ）
    c => '<path d="M8 140 Q12 74 62 58 L138 58 Q188 74 192 140Z" fill="' + c + '"/><path d="M70 58 L118 140 L100 140 L62 62Z" fill="#f8fafc"/><path d="M130 58 L96 140 L80 140 L126 60Z" fill="#fde68a"/><rect x="8" y="126" width="184" height="14" fill="#7c2d12"/>',
    // 5 シャツとエプロン
    c => '<path d="M8 140 Q10 74 60 58 L140 58 Q190 74 192 140Z" fill="#e2e8f0"/><path d="M80 58 L100 76 L120 58" fill="none" stroke="#94a3b8" stroke-width="5"/><path d="M66 92 L134 92 L140 140 L60 140Z" fill="' + c + '"/><path d="M66 92 L52 62 M134 92 L148 62" stroke="' + c + '" stroke-width="7"/>',
    // 6 カーディガン
    c => '<path d="M8 140 Q10 74 60 58 L140 58 Q190 74 192 140Z" fill="' + c + '"/><path d="M76 58 L100 140 L124 58 Q100 70 76 58Z" fill="#f8fafc"/><circle cx="104" cy="96" r="4" fill="#475569"/><circle cx="107" cy="118" r="4" fill="#475569"/>',
    // 7 ポロシャツ（えり）
    c => '<path d="M8 140 Q10 74 60 58 L140 58 Q190 74 192 140Z" fill="' + c + '"/><path d="M70 56 L100 70 L86 86Z M130 56 L100 70 L114 86Z" fill="#f8fafc"/><path d="M100 70 L100 100" stroke="rgba(0,0,0,.25)" stroke-width="4"/><circle cx="100" cy="82" r="3" fill="#f8fafc"/><circle cx="100" cy="94" r="3" fill="#f8fafc"/>',
    // 8 ジャージ（ファスナー・ライン）
    c => '<path d="M8 140 Q10 72 60 56 L140 56 Q190 72 192 140Z" fill="' + c + '"/><path d="M78 56 L100 60 L122 56 L118 72 L100 76 L82 72Z" fill="rgba(0,0,0,.2)"/><path d="M100 76 L100 140" stroke="#e2e8f0" stroke-width="4"/><path d="M30 80 L18 140 M170 80 L182 140" stroke="#f8fafc" stroke-width="7"/>',
    // 9 しまのセーター
    c => '<path d="M8 140 Q10 74 60 58 L140 58 Q190 74 192 140Z" fill="' + c + '"/><path d="M14 96 L186 96 M10 118 L190 118" stroke="#f8fafc" stroke-width="9" opacity=".75"/><path d="M74 58 Q100 78 126 58" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="8"/>'
  ];
  const BODY_COL = ['#dc2626', '#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777', '#ca8a04', '#4f46e5', '#059669'];
  function bodySvg(seed){
    const a = Math.abs(seed | 0), k = a % BODY.length, c = BODY_COL[Math.floor(a / BODY.length) % BODY_COL.length];
    return '<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="84" y="30" width="32" height="34" rx="10" fill="' + SKIN + '"/><path d="M84 46 Q100 60 116 46 L116 56 Q100 66 84 56Z" fill="' + SKIN2 + '"/>' + BODY[k](c) + '</svg>';
  }
  function svg(seed){
    const a = Math.abs(seed | 0), k = a % BODY.length, c = BODY_COL[Math.floor(a / BODY.length) % BODY_COL.length];
    return '<svg viewBox="0 0 200 140" aria-hidden="true" class="edob-svg"><rect x="84" y="30" width="32" height="34" rx="10" fill="' + SKIN + '"/><path d="M84 46 Q100 60 116 46 L116 56 Q100 66 84 56Z" fill="' + SKIN2 + '"/>' + BODY[k](c) + '</svg>';
  }
  const seed = t => { let h = 7; for(const ch of String(t)) h = (h * 31 + ch.codePointAt(0)) | 0; return h; };
  let css = false;
  function addCss(){
    if(css || !document.head) return; css = true;
    const st = document.createElement('style'); st.id = 'edob-css';
    st.textContent = '.edob{position:relative;display:inline-block;width:1.25em;height:1.62em;line-height:1;vertical-align:bottom}.edob .edob-svg{position:absolute;left:0;bottom:0;width:100%;height:.875em;display:block}.edob .edob-f{position:absolute;left:50%;bottom:.62em;transform:translateX(-50%);font-size:.86em;line-height:1;white-space:nowrap}';
    document.head.appendChild(st);
  }
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  function html(face, sd){ addCss(); return '<span class="edob">' + svg(sd == null ? seed(face) : sd) + '<span class="edob-f">' + esc(face) + '</span></span>'; }
  window.EdoBody = { isHead, shoulders, svg, html, seed, count:BODY.length };
})();
