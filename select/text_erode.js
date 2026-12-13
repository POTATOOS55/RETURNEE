/*!
 * TextErode v1.0 — 글자 침식 + 미세 파편화 (귀환자 선택 확정 연출)
 *
 * 글자를 다른 문자로 바꾸거나 통째로 페이드하지 않고, 글자 "획" 자체에서 불규칙한 결손이 생겨 점점 커지다가
 * 모두 사라지는 연출. 침식으로 사라지는 획의 픽셀에서 1~3px 크기의 작은 파편이 떨어져 나와 짧게 이동한 뒤 사라짐.
 * 파편 색은 원본 글자색, 위치는 원본 글자의 실제 획 픽셀 기준(텍스트와 무관한 위치에서 생기지 않음).
 *
 * 사용:
 *   var ctl = TextErode.play({
 *     host: infoTxt,                                  // 캔버스를 얹을 컨테이너(position 이 absolute/relative 여야 함)
 *     groups: [ { els:[el1], delay:150 }, { els:[el2, el3], delay:400 } ],   // 침식이 번지는 순서와 시작 시각(ms)
 *     duration: 900,                                  // 전체 길이(ms)
 *     onStart(ctl), onCollapse(ctl), onComplete(ctl)
 *   });
 *   ctl.cancel(true)   // 중단 + 원래 글자 복구(restore=true) / ctl.restore()
 *
 * 글자 수·줄바꿈·글꼴 크기에 따라 자동 계산(하드코딩 없음). 효과가 끝나면 캔버스와 파편을 모두 정리하고,
 * 원본 글자는 숨긴 채(= 소실 상태) 유지합니다. 복구가 필요하면 cancel(true)/restore().
 */
(function (root) {
  'use strict';
  var DEF = {
    duration: 900, pad: 28, maxFrag: 170, fragProb: 0.1,
    holes: 9, holeR: [0.10, 0.34],          // 결손 최대 반경(글자 크기 대비)
    perChar: 520, jitter: 120,              // 글자 하나의 침식 시간(ms) / 같은 묶음 안에서의 시작 편차(ms)
    fragSize: [1, 3], fragDist: [4, 14], fragLife: [150, 300]
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
  function assign(a) { for (var i = 1; i < arguments.length; i++) { var s = arguments[i]; if (s) for (var k in s) a[k] = s[k]; } return a; }

  // 글자 하나를 미리 그려 두고 획 픽셀 표본을 뽑음
  function makeGlyph(ch, font, color, w, h, asc, sc) {
    var c = document.createElement('canvas'), pw = Math.ceil((w + 6) * sc), ph = Math.ceil((h + 6) * sc);
    c.width = pw; c.height = ph;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.scale(sc, sc); x.font = font; x.fillStyle = color; x.textBaseline = 'alphabetic'; x.fillText(ch, 3, 3 + asc);
    var d = x.getImageData(0, 0, pw, ph).data, pts = [], step = Math.max(1, Math.floor(Math.sqrt((pw * ph) / 900)));
    for (var yy = 0; yy < ph; yy += step) for (var xx = 0; xx < pw; xx += step) { if (d[(yy * pw + xx) * 4 + 3] > 90) pts.push([xx / sc - 3, yy / sc - 3]); }
    return { cv: c, pts: pts };
  }

  function play(opts) {
    var o = assign({}, DEF, opts), host = o.host, T = o.duration;
    var hr = host.getBoundingClientRect(), k = host.offsetWidth ? hr.width / host.offsetWidth : 1; if (!isFinite(k) || k <= 0) k = 1;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), sc = k * dpr, pad = o.pad;
    var cw = host.offsetWidth + pad * 2, chh = host.offsetHeight + pad * 2;
    var cv = document.createElement('canvas'); cv.className = 'te-canvas';
    cv.width = Math.ceil(cw * sc); cv.height = Math.ceil(chh * sc);
    cv.style.cssText = 'position:absolute;left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + cw + 'px;height:' + chh + 'px;pointer-events:none;z-index:6;';
    var ctx = cv.getContext('2d'); ctx.scale(sc, sc);
    var chars = [], hidden = [];

    // 1) 글자 수집: 텍스트 노드 → 글자별 위치·글꼴·색
    o.groups.forEach(function (g) {
      g.els.forEach(function (el) {
        if (!el) return;
        var cs = getComputedStyle(el), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, color = cs.color;
        var fs = parseFloat(cs.fontSize) || 16;
        var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
        while ((n = tw.nextNode())) nodes.push(n);
        var list = [];
        nodes.forEach(function (nd) {
          var txt = nd.nodeValue, pcs = nd.parentNode && nd.parentNode !== el ? getComputedStyle(nd.parentNode) : cs;
          var f2 = pcs === cs ? font : pcs.fontStyle + ' ' + pcs.fontWeight + ' ' + pcs.fontSize + ' ' + pcs.fontFamily, c2 = pcs.color, fs2 = parseFloat(pcs.fontSize) || fs;
          for (var i = 0; i < txt.length; i++) {
            var chr = txt[i]; if (/\s/.test(chr)) continue;
            var r = document.createRange(); r.setStart(nd, i); r.setEnd(nd, i + 1);
            var b = r.getBoundingClientRect(); if (b.width < .5 || b.height < .5) continue;
            list.push({ ch: chr, font: f2, color: c2, fs: fs2, x: (b.left - hr.left) / k + pad, y: (b.top - hr.top) / k + pad, w: b.width / k, h: b.height / k });
          }
        });
        list.forEach(function (c, i) { c.gdelay = g.delay + (i / Math.max(1, list.length - 1)) * o.jitter * .5 + rnd(0, o.jitter * .5); c.group = g; chars.push(c); });
        hidden.push({ el: el, color: el.style.color }); el.style.color = 'transparent';
      });
    });

    // 2) 글자별 결손(침식 구멍) 계획
    chars.forEach(function (c) {
      var mt; ctx.font = c.font; mt = ctx.measureText(c.ch); var asc = mt.fontBoundingBoxAscent || c.h * .8;
      c.g = makeGlyph(c.ch, c.font, c.color, c.w, c.h, asc, sc); c.asc = asc;
      c.tc = document.createElement('canvas'); c.tc.width = c.g.cv.width; c.tc.height = c.g.cv.height; c.tx = c.tc.getContext('2d');
      c.life = Math.max(300, Math.min(o.perChar, T - c.gdelay - 40));
      var pts = c.g.pts, nH = o.holes; c.holes = [];
      for (var i = 0; i < nH; i++) {
        var p = pts.length ? pts[(Math.random() * pts.length) | 0] : [c.w / 2, c.h / 2], th = Math.random() * .72;
        c.holes.push({ x: p[0], y: p[1], rmax: c.fs * rnd(o.holeR[0], o.holeR[1]), th: th,
          s2: { dx: rnd(-.6, .6), dy: rnd(-.6, .6), k: rnd(.45, .8) }, s3: { dx: rnd(-.7, .7), dy: rnd(-.7, .7), k: rnd(.3, .6) },
          sp: [th + (1 - th) * .22, th + (1 - th) * .6], spDone: [false, false] });
      }
    });

    var frags = [], t0 = performance.now(), raf = 0, started = false, collapsed = false, completed = false, dead = false;
    var ctl = { state: 'run', cancel: null, restore: null, canvas: cv };

    function holeR(h, e) {
      var g = smooth((e - h.th) / (1 - h.th)), tail = clamp01((e - .7) / .3);
      return h.rmax * g * (1 + 1.7 * tail * tail);
    }
    function spawn(c, h, r, col) {
      if (frags.length >= o.maxFrag) return;
      var pts = c.g.pts; if (!pts.length) return;
      var n = Math.random() < .35 ? 2 : 1;
      for (var q = 0; q < n && frags.length < o.maxFrag; q++) {            // 방금 깎여 나간 영역(결손 안쪽)의 실제 획 픽셀에서 시작
        var cand = null;
        for (var t = 0; t < 14; t++) { var p = pts[(Math.random() * pts.length) | 0]; if (Math.hypot(p[0] - h.x, p[1] - h.y) <= r + 1) { cand = p; break; } }
        if (!cand) continue;
        var a = Math.random() * 6.283, d = rnd(o.fragDist[0], o.fragDist[1]);
        frags.push({ x: c.x + cand[0], y: c.y + cand[1], dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: rnd(o.fragSize[0], o.fragSize[1]), life: rnd(o.fragLife[0], o.fragLife[1]), born: performance.now(), col: col });
      }
    }

    function frame(now) {
      if (dead) return;
      var t = now - t0; ctx.clearRect(0, 0, cw, chh);
      if (!started) { started = true; ctl.state = 'erode'; if (o.onStart) o.onStart(ctl); }
      chars.forEach(function (c) {
        var e = clamp01((t - c.gdelay) / c.life);
        if (e >= 1) return;                                                // 완전히 사라진 글자
        var tx = c.tx; tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, c.tc.width, c.tc.height);
        tx.drawImage(c.g.cv, 0, 0); tx.globalCompositeOperation = 'destination-out'; tx.setTransform(sc, 0, 0, sc, 3 * sc, 3 * sc);
        for (var i = 0; i < c.holes.length; i++) {
          var h = c.holes[i], r = holeR(h, e); if (r < .35) continue;
          tx.beginPath(); tx.arc(h.x, h.y, r, 0, 6.283);                                       // 결손: 원 하나가 아니라 겹친 불규칙 덩어리
          tx.moveTo(h.x + h.s2.dx * r + r * h.s2.k, h.y + h.s2.dy * r); tx.arc(h.x + h.s2.dx * r, h.y + h.s2.dy * r, r * h.s2.k, 0, 6.283);
          tx.moveTo(h.x + h.s3.dx * r + r * h.s3.k, h.y + h.s3.dy * r); tx.arc(h.x + h.s3.dx * r, h.y + h.s3.dy * r, r * h.s3.k, 0, 6.283);
          tx.fill();
          for (var s = 0; s < 2; s++) if (!h.spDone[s] && e >= h.sp[s]) { h.spDone[s] = true; if (Math.random() < o.fragProb * 2.2) spawn(c, h, r, c.color); }
        }
        if (e > .985) tx.clearRect(0, 0, c.tc.width, c.tc.height);
        ctx.drawImage(c.tc, 0, 0, c.tc.width, c.tc.height, c.x - 3, c.y - 3, c.tc.width / sc, c.tc.height / sc);
      });
      // 파편: 짧게 이동하며 사라짐 (색은 원본 글자색)
      for (var i = frags.length - 1; i >= 0; i--) {
        var f = frags[i], p = (now - f.born) / f.life; if (p >= 1) { frags.splice(i, 1); f.dead = true; continue; }
        var ep = 1 - Math.pow(1 - p, 2); ctx.globalAlpha = (1 - p) * .95; ctx.fillStyle = f.col;
        ctx.fillRect(f.x + f.dx * ep - f.s / 2, f.y + f.dy * ep - f.s / 2, f.s, f.s);
      }
      ctx.globalAlpha = 1;
      if (!collapsed && t >= T) { collapsed = true; ctl.state = 'collapsed'; if (o.onCollapse) o.onCollapse(ctl); }
      var allGone = chars.every(function (c) { return (t - c.gdelay) / c.life >= 1; });
      if (allGone && !frags.length && !completed) {
        completed = true; ctl.state = 'done'; ctx.clearRect(0, 0, cw, chh);
        if (cv.parentNode) cv.parentNode.removeChild(cv);                  // 종료 후 레이어 정리
        if (o.onComplete) o.onComplete(ctl);                               // 파편까지 사라진 뒤 종료. 캔버스는 비어 있음(원본 글자는 숨김 유지 = 소실 상태)
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    host.appendChild(cv);
    raf = requestAnimationFrame(frame);

    function restore() { hidden.forEach(function (h) { h.el.style.color = h.color; }); }
    ctl.restore = function () { restore(); };
    ctl.cancel = function (rst) {
      dead = true; cancelAnimationFrame(raf); frags.length = 0;
      if (cv.parentNode) cv.parentNode.removeChild(cv);
      if (rst) restore(); ctl.state = 'cancelled';
      chars.forEach(function (c) { c.g = null; c.tc = null; c.tx = null; });   // 메모리 정리
    };
    return ctl;
  }
  root.TextErode = { play: play, defaults: DEF, version: '1.0' };
})(window);
