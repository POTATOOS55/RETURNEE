/*!
 * TextShatter v1.0 — 범용 텍스트 파쇄(문자 붕괴) 효과
 * 의존성 없음. <script src="text_shatter.js"></script> 로 불러오면 전역 `TextShatter` 가 생깁니다.
 *
 * 흐름:  (선택) 타자 출력 → 정상 유지(hold) → 일부 문자 손상 → 전체 붕괴 → 종료 모드(end) → 콜백
 * 손상은 글자마다 3단계로 진행됩니다. (RGB 분리·화면 흔들림 없이 "문자 자체"가 망가집니다)
 *   1단계: 원문 글자에 결합 문자(위/아래 얼룩)가 붙음 — 아직 읽힘
 *   2단계: 뒤틀린 글자·낱자모 등 비슷하지만 틀린 문자로 교체
 *   3단계: 의미 없는 기호·블록·룬 문자로 완전 붕괴
 *
 * ── 사용법 ─────────────────────────────────────────────
 *  // 1) 한 요소
 *  TextShatter.play(document.querySelector('#msg'), {
 *    text: '귀환자 선택이 확정되었습니다.',   // 생략하면 요소의 현재 텍스트
 *    hold: 1200,                          // 정상 상태 유지 시간(ms)
 *    duration: 2600,                      // 파쇄 시작 후 전체 지속 시간(ms)
 *    intensity: {start: 0.06, end: 1, curve: 1.8},  // 손상 강도(0~1). curve>1 이면 초반은 일부만, 후반에 급격히 붕괴
 *    charset: 'cosmic',                   // 'cosmic'|'hangul'|'runes'|'symbols'|'zalgo' | 문자열 | 배열 | {light,mid,heavy}
 *    end: 'hold',                         // 'hold'(최종 상태 정지) | 'fade'(사라짐) | 'hide'(즉시 숨김) | 'blackout'(암전)
 *    onComplete: function(ctl){ ... }     // 종료 후 콜백(화면 전환 등)
 *  });
 *  // 2) 여러 요소를 한 번에(줄 단위 시차 가능)
 *  var g = TextShatter.playAll([el1, el2, el3], { stagger: 120, ... });  g.done.then(...)
 *  // 3) DOM 없이 문자열만 손상(캔버스 등): TextShatter.corrupt('문장', 0.7, {charset:'runes'})
 *  // 4) 원상 복구: ctl.restore()  /  중단: ctl.cancel()  /  즉시 종료: ctl.finish()
 *
 * ── 옵션 전체 ──────────────────────────────────────────
 *  text, hold(1200), duration(2600), intensity{start,end,curve}|number(end), band(0.38: 단계 진행 폭),
 *  charset, end, fadeMs(600: fade/blackout 시간), delay(0), typeMs(0: 글자당 타자 출력 ms, 0이면 즉시 표시),
 *  mutate(1: 깨진 글자가 바뀌는 속도 배율), seed(고정하면 재현 가능), keep(/\s/: 손상시키지 않을 문자),
 *  damageColor('#a88f8f': 깨진 글자 색, null이면 원래 색), fixedWidth(true: 글자 폭 고정으로 줄바꿈 유지),
 *  keepWords(true: 단어 단위 줄바꿈 유지), blackoutEl(암전에 쓸 요소, 없으면 전체 화면 오버레이 자동 생성),
 *  onStart, onShatterStart, onProgress(p, ctl), onCollapse, onComplete(ctl)
 */
(function (root) {
  'use strict';

  /* ───────── 문자 세트 ───────── */
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(String.fromCharCode(i)); return r; }
  function A(s) { return Array.from(s); }
  var COMB = range(0x0300, 0x036F);
  var PRESETS = {
    cosmic: {
      light: COMB,
      mid: A('ƛŊǷȢɃɅʖǂǁΨΞΩϘϞϬѪѬѮҨӜӬ∄∅∴∵⊄⋔ㅷㅹㆀㆁㆂㆃㆄㆅㆆㆇㅱㅲㅳㅴㅵ'),
      heavy: A('▓▒░▚▞▟▙◬◭◮⌬⍙⍜ꙮ҉ᚠᚢᚦᛃᛉᛟ⸸※⁂∎⧫◊⬡')
    },
    hangul: {
      light: COMB,
      mid: A('ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㆍㅿㆆㅸㅹㅻ'),
      heavy: A('ㅿㆆㆀㆁㆂㆃㆄㆅㆇㆈㆉㆊㆋㆌㆎ▓▒░▚▞')
    },
    runes: {
      light: COMB,
      mid: A('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'),
      heavy: A('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ▒▓⌬')
    },
    symbols: {
      light: COMB,
      mid: A('∄∅∴∵⊄⋔⊗⊘⊚⌖⌬⎔⊕⊖'),
      heavy: A('▓▒░▚▞▟▙◬◭◮■□▣▤▥▦▧▨▩')
    },
    zalgo: { light: COMB, mid: ['@z'], heavy: ['@z+'] }
  };
  function toArr(v) { return typeof v === 'string' ? A(v) : (v && v.length ? Array.prototype.slice.call(v) : null); }
  function normPool(cs) {
    if (typeof cs === 'string' && PRESETS[cs]) return PRESETS[cs];
    if (typeof cs === 'string' || Array.isArray(cs)) { var a = toArr(cs) || PRESETS.cosmic.mid; return { light: COMB, mid: a, heavy: a }; }
    if (cs && typeof cs === 'object') {
      var c = PRESETS.cosmic;
      return { light: toArr(cs.light) || c.light, mid: toArr(cs.mid) || toArr(cs.heavy) || c.mid, heavy: toArr(cs.heavy) || toArr(cs.mid) || c.heavy };
    }
    return PRESETS.cosmic;
  }

  /* ───────── 유틸 ───────── */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(arr, r) { return arr[(r() * arr.length) | 0]; }
  function graphemes(s) {
    if (root.Intl && root.Intl.Segmenter) {
      var seg = new root.Intl.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(seg.segment(s), function (x) { return x.segment; });
    }
    return Array.from(s);
  }
  function assign(t) { for (var i = 1; i < arguments.length; i++) { var s = arguments[i]; if (s) for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) t[k] = s[k]; } return t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var defaults = {
    text: null, hold: 1200, duration: 2600,
    intensity: { start: 0.06, end: 1, curve: 1.8 },
    band: 0.38, charset: 'cosmic', end: 'hold', fadeMs: 600, delay: 0, typeMs: 0, mutate: 1, seed: null,
    keep: /\s/, damageColor: '#a88f8f', fixedWidth: true, keepWords: true, blackoutEl: null,
    onStart: null, onShatterStart: null, onProgress: null, onCollapse: null, onComplete: null
  };
  function merge(o) {
    o = o || {};
    var r = assign({}, defaults, o);
    var it = typeof o.intensity === 'number' ? { end: o.intensity } : o.intensity;
    r.intensity = assign({}, defaults.intensity, it);
    if (r.seed == null) r.seed = (Math.random() * 4294967296) >>> 0;
    return r;
  }

  /* ───────── 손상 엔진 (DOM 비의존) ───────── */
  function Shatterer(units, o) {
    this.o = o; this.rnd = mulberry32(o.seed); this.pool = normPool(o.charset); this.band = o.band; this.mut = Math.max(0.05, o.mutate);
    var rnd = this.rnd, chars = this.chars = [], idx = [];
    units.forEach(function (u, i) {
      var c = { i: i, orig: u, keep: o.keep.test(u), tier: 0, glyph: u, next: 0, thr: 2, rot: 0, sy: 1, dy: 0, span: null };
      chars.push(c); if (!c.keep) idx.push(c);
    });
    // 문자별 파쇄 임계값: 약간 군집(근처 글자가 함께 깨짐) + 무작위, 순위로 정규화 → 강도 I 일 때 약 I 비율이 손상
    var n = idx.length, anchors = [], k;
    for (k = 0; k < Math.ceil(n / 4) + 2; k++) anchors.push(rnd());
    var raw = idx.map(function (c, j) { var x = j / 4, i0 = Math.floor(x), f = x - i0; f = f * f * (3 - 2 * f); return 0.6 * rnd() + 0.4 * (anchors[i0] * (1 - f) + anchors[i0 + 1] * f); });
    raw.map(function (v, j) { return j; }).sort(function (a, b) { return raw[a] - raw[b]; })
      .forEach(function (j, rank) { idx[j].thr = n > 1 ? rank / (n - 1) : 0.5; });
  }
  Shatterer.prototype.marks = function (n) { var s = '', r = this.rnd; while (n-- > 0) s += pick(this.pool.light, r); return s; };
  Shatterer.prototype.glyph = function (c, tier) {
    var r = this.rnd, P = this.pool, g;
    if (tier === 1) return c.orig + this.marks(1 + ((r() * 2) | 0) + (r() < 0.25 ? 1 : 0));
    g = pick(tier === 2 ? P.mid : P.heavy, r);
    if (g === '@z') return c.orig + this.marks(2 + ((r() * 2) | 0));
    if (g === '@z+') return (r() < 0.4 ? pick(PRESETS.cosmic.heavy, r) : c.orig) + this.marks(4 + ((r() * 2) | 0));
    if (tier === 3 && r() < 0.2) g += this.marks(1);
    return g;
  };
  Shatterer.prototype.interval = function (tier) {
    var r = this.rnd(), v = tier === 1 ? 280 + r * 420 : tier === 2 ? 120 + r * 320 : 80 + r * 260;
    return v / this.mut;
  };
  // I: 내부 손상 수준(0 ~ 1+band). 변경된 글자 목록 반환
  Shatterer.prototype.step = function (I, now) {
    var ch = [], band = this.band, r = this.rnd, i, c, s, tier;
    for (i = 0; i < this.chars.length; i++) {
      c = this.chars[i]; if (c.keep) continue;
      s = (I - c.thr) / band; tier = s <= 0 ? 0 : s < 0.34 ? 1 : s < 0.72 ? 2 : 3;
      if (tier !== c.tier) {
        c.tier = tier; c.glyph = tier ? this.glyph(c, tier) : c.orig; c.next = now + this.interval(tier);
        if (tier === 3) { c.rot = (r() - 0.5) * 10; c.sy = 0.85 + r() * 0.35; c.dy = (r() - 0.5) * 3; }
        ch.push(c);
      } else if (tier && now >= c.next) {
        c.glyph = this.glyph(c, tier); c.next = now + this.interval(tier); ch.push(c);
      }
    }
    return ch;
  };

  /* ───────── DOM 연동 ───────── */
  function resolveEl(t) { return typeof t === 'string' ? document.querySelector(t) : t; }
  function tween(ms, fn, end) {
    var t0 = performance.now(), id;
    (function f(now) { var p = ms <= 0 ? 1 : clamp((now - t0) / ms, 0, 1); fn(p); if (p < 1) id = requestAnimationFrame(f); else if (end) end(); })(t0);
    return function () { cancelAnimationFrame(id); };
  }
  function blackout(o, cb) {
    var el = o.blackoutEl, auto = false;
    if (!el) {
      el = document.createElement('div'); el.className = 'ts-blackout'; auto = true;
      el.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:#000;opacity:0;z-index:2147483000;pointer-events:none';
      document.body.appendChild(el);
    }
    el.__tsAuto = auto; el.style.display = 'block';
    return { el: el, stop: tween(o.fadeMs, function (p) { el.style.opacity = p; }, function () { cb(el); }) };
  }
  function clearBlackout(el) {
    if (el) { el.style.opacity = '0'; if (el.__tsAuto && el.parentNode) el.parentNode.removeChild(el); else el.style.display = 'none'; return; }
    Array.prototype.forEach.call(document.querySelectorAll('.ts-blackout'), function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
  }

  function build(el, text, o) {
    var units = graphemes(text), sh = new Shatterer(units, o), frag = document.createDocumentFragment(), word = null, wn = 0;
    function flush() { if (word) { if (o.keepWords && wn <= 20) word.style.whiteSpace = 'nowrap'; frag.appendChild(word); word = null; wn = 0; } }
    el.textContent = '';
    units.forEach(function (u, i) {
      var c = sh.chars[i];
      if (c.keep) { flush(); frag.appendChild(u === '\n' ? document.createElement('br') : document.createTextNode(u)); return; }
      if (!word) word = document.createElement('span');
      var s = document.createElement('span'); s.className = 'ts-c'; s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'display:inline-block;text-align:center;white-space:pre'; s.textContent = u; c.span = s; word.appendChild(s); wn++;
    });
    flush(); el.appendChild(frag); el.setAttribute('aria-label', text);
    if (o.fixedWidth) {   // 글자 폭 고정 → 글자가 바뀌어도 줄바꿈·배치가 유지됨
      var ws = sh.chars.map(function (c) { return c.span ? c.span.offsetWidth : 0; });
      sh.chars.forEach(function (c, i) { if (c.span && ws[i] > 0) c.span.style.width = ws[i] + 'px'; });
    }
    return sh;
  }
  function paint(c, o) {
    var s = c.span; if (!s) return; var t = c.tier;
    if (s.textContent !== c.glyph) s.textContent = c.glyph;
    s.style.color = (t >= 2 && o.damageColor) ? o.damageColor : '';
    s.style.opacity = t === 3 ? '0.78' : t === 2 ? '0.92' : '';
    s.style.transform = t === 3 ? 'translateY(' + c.dy.toFixed(1) + 'px) rotate(' + c.rot.toFixed(1) + 'deg) scaleY(' + c.sy.toFixed(2) + ')' : '';
  }

  function play(target, opts) {
    var el = resolveEl(target); if (!el) throw new Error('TextShatter: target not found');
    if (el.__tsCtl) el.__tsCtl.cancel(true);
    var o = merge(opts), text = o.text != null ? String(o.text) : el.textContent;
    var sh = build(el, text, o), it = o.intensity, n = sh.chars.filter(function (c) { return !c.keep; }).length;
    var raf = 0, cancelFx = null, collapsed = false, started = false, shStarted = false, force = false, resolveDone;
    var ctl = { el: el, text: text, state: 'wait', progress: 0, engine: sh, options: o };
    ctl.done = new Promise(function (res) { resolveDone = res; });
    el.__tsCtl = ctl;
    var t0 = performance.now() + (o.delay || 0), revealMs = o.typeMs > 0 ? o.typeMs * n : 0;
    if (o.typeMs > 0) sh.chars.forEach(function (c) { if (c.span) c.span.style.visibility = 'hidden'; });

    function finalize(completed) {
      ctl.state = completed ? 'done' : 'cancelled'; el.__tsCtl = null;
      if (completed && o.onComplete) o.onComplete(ctl);
      resolveDone({ completed: completed, ctl: ctl });
    }
    function endMode() {
      ctl.state = 'ending';
      var m = o.end;
      if (m === 'fade') { cancelFx = tween(force ? 0 : o.fadeMs, function (p) { el.style.opacity = 1 - p; }, function () { el.style.visibility = 'hidden'; finalize(true); }); }
      else if (m === 'hide') { el.style.visibility = 'hidden'; finalize(true); }
      else if (m === 'blackout') { var b = blackout(assign({}, o, { fadeMs: force ? 0 : o.fadeMs }), function (e) { ctl.blackoutEl = e; finalize(true); }); cancelFx = b.stop; }
      else finalize(true);
    }
    function frame(now) {
      if (ctl.state === 'cancelled' || ctl.state === 'restored' || ctl.state === 'done') return;
      var t = now - t0;
      if (t < 0) { raf = requestAnimationFrame(frame); return; }
      if (!started) { started = true; ctl.state = 'show'; if (o.onStart) o.onStart(ctl); }
      if (o.typeMs > 0 && t < revealMs && !force) {
        var k = Math.floor(t / o.typeMs) + 1, cnt = 0;
        sh.chars.forEach(function (c) { if (c.span && ++cnt <= k) c.span.style.visibility = ''; });
        raf = requestAnimationFrame(frame); return;
      }
      if (o.typeMs > 0 && revealMs && !ctl._revealed && (t >= revealMs || force)) { ctl._revealed = 1; sh.chars.forEach(function (c) { if (c.span) c.span.style.visibility = ''; }); }
      var th = t - revealMs - o.hold, p, I;
      if (force) th = o.duration;
      if (th <= 0) { p = 0; I = 0; if (ctl.state !== 'hold') ctl.state = 'hold'; }
      else {
        if (!shStarted) { shStarted = true; ctl.state = 'shatter'; if (o.onShatterStart) o.onShatterStart(ctl); }
        p = clamp(th / o.duration, 0, 1);
        I = (it.start + (it.end - it.start) * Math.pow(p, it.curve)) * (1 + o.band);
      }
      ctl.progress = p;
      sh.step(I, force ? 0 : now).forEach(function (c) { paint(c, o); });
      if (force) sh.chars.forEach(function (c) { paint(c, o); });
      if (o.onProgress) o.onProgress(p, ctl);
      if (p >= 1 && !collapsed) { collapsed = true; ctl.state = 'collapsed'; if (o.onCollapse) o.onCollapse(ctl); endMode(); return; }
      raf = requestAnimationFrame(frame);
    }
    ctl.cancel = function (restore) {
      if (raf) cancelAnimationFrame(raf); if (cancelFx) cancelFx();
      if (ctl.state === 'done' || ctl.state === 'cancelled' || ctl.state === 'restored') { if (restore !== false) ctl.restore(); return; }
      ctl.state = 'cancelled'; el.__tsCtl = null; resolveDone({ completed: false, ctl: ctl });
      if (restore !== false) ctl.restore();
    };
    ctl.restore = function () {
      if (raf) cancelAnimationFrame(raf); if (cancelFx) cancelFx();
      el.textContent = text; el.removeAttribute('aria-label'); el.style.opacity = ''; el.style.visibility = '';
      if (el.__tsCtl === ctl) el.__tsCtl = null;
      if (ctl.blackoutEl) { clearBlackout(ctl.blackoutEl); ctl.blackoutEl = null; }
      if (ctl.state !== 'done') resolveDone({ completed: false, ctl: ctl });
      ctl.state = 'restored';
    };
    ctl.finish = function () {   // 즉시 최종 상태로
      if (ctl.state === 'done' || ctl.state === 'cancelled' || ctl.state === 'restored' || ctl.state === 'ending') return;
      force = true; if (raf) cancelAnimationFrame(raf); frame(Math.max(performance.now(), t0 + 1));
    };
    raf = requestAnimationFrame(frame);
    return ctl;
  }

  // 여러 요소 동시 재생. targets: 요소/선택자 배열, NodeList. opts.stagger(ms): 요소마다 시작 지연, opts.texts: 요소별 텍스트
  function playAll(targets, opts) {
    var o = merge(opts), list = (typeof targets === 'string' ? Array.prototype.slice.call(document.querySelectorAll(targets)) : Array.prototype.slice.call(targets)).map(resolveEl).filter(Boolean);
    var stagger = (opts && opts.stagger) || 0, groupBlack = o.end === 'blackout', ctls = [], bEl = null, stopB = null;
    list.forEach(function (el, i) {
      var co = assign({}, opts, { delay: (o.delay || 0) + i * stagger, end: groupBlack ? 'hold' : o.end, onComplete: null, onStart: i === 0 ? o.onStart : null,
        onShatterStart: i === 0 ? o.onShatterStart : null, onCollapse: null, onProgress: null, seed: o.seed + i * 977 });
      if (opts && opts.texts && opts.texts[i] != null) co.text = opts.texts[i];
      ctls.push(play(el, co));
    });
    var grp = { controllers: ctls, state: 'running' };
    var collapseDone = false;
    grp.done = Promise.all(ctls.map(function (c) { return c.done; })).then(function (rs) {
      var ok = rs.every(function (r) { return r.completed; });
      if (!ok) { grp.state = 'cancelled'; return { completed: false, group: grp }; }
      if (o.onCollapse) o.onCollapse(grp);
      if (!groupBlack) { grp.state = 'done'; if (o.onComplete) o.onComplete(grp); return { completed: true, group: grp }; }
      return new Promise(function (res) {
        var b = blackout(o, function (e) { grp.blackoutEl = e; grp.state = 'done'; if (o.onComplete) o.onComplete(grp); res({ completed: true, group: grp }); });
        stopB = b.stop; bEl = b.el;
      });
    });
    if (o.onProgress) { (function poll() { if (grp.state !== 'running') return; var p = Math.min.apply(null, ctls.map(function (c) { return c.progress; })); o.onProgress(p, grp); requestAnimationFrame(poll); })(); }
    grp.cancel = function (restore) { ctls.forEach(function (c) { c.cancel(restore); }); if (stopB) stopB(); if (grp.blackoutEl || bEl) clearBlackout(grp.blackoutEl || bEl); grp.state = 'cancelled'; };
    grp.restore = function () { ctls.forEach(function (c) { c.restore(); }); if (stopB) stopB(); if (grp.blackoutEl || bEl) clearBlackout(grp.blackoutEl || bEl); grp.state = 'restored'; };
    grp.finish = function () { ctls.forEach(function (c) { c.finish(); }); };
    return grp;
  }

  // DOM 없이 문자열만 손상시킨 결과를 돌려줌. level: 0~1
  function corrupt(text, level, opts) {
    var o = merge(opts), sh = new Shatterer(graphemes(String(text)), o);
    sh.step(clamp(level, 0, 1) * (1 + o.band), 0);
    return sh.chars.map(function (c) { return c.glyph; }).join('');
  }

  root.TextShatter = { play: play, playAll: playAll, corrupt: corrupt, clearBlackout: clearBlackout, presets: PRESETS, defaults: defaults, version: '1.0' };
})(typeof window !== 'undefined' ? window : this);
