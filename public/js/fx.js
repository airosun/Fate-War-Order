/* Fate War Order — original effect animations (DOM + Web Animations API).
 * FX.play(style, ctx) -> Promise.  ctx: { src, targets[], color, side, label, sub }
 * src / targets are DOM elements (unit cards). Everything is drawn from simple shapes.
 */
(function () {
  'use strict';
  const FX = { speed: 1, layer: null, short: false };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / FX.speed));
  FX.wait = wait;

  function layerRect() { return FX.layer.getBoundingClientRect(); }
  function center(el) {
    if (!el) { const r = layerRect(); return { x: r.width / 2, y: r.height / 2, w: 0, h: 0 }; }
    const r = el.getBoundingClientRect(), L = layerRect();
    return { x: r.left - L.left + r.width / 2, y: r.top - L.top + r.height / 2, w: r.width, h: r.height };
  }
  function el(cls, css, html) {
    const d = document.createElement('div');
    d.className = 'fx ' + (cls || '');
    if (css) Object.assign(d.style, css);
    if (html) d.innerHTML = html;
    FX.layer.appendChild(d);
    return d;
  }
  function anim(node, frames, ms, opts) {
    const a = node.animate(frames, Object.assign({ duration: ms / FX.speed, easing: 'ease-out', fill: 'forwards' }, opts || {}));
    return a.finished.then(() => node.remove()).catch(() => node.remove());
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------------- primitives
  const P = {};
  P.slash = (t, color, o) => {
    o = o || {};
    const c = center(t);
    const len = (o.len || 1.3) * Math.max(c.w, 90);
    const ang = o.angle != null ? o.angle : rnd(-40, -20);
    const n = el('slash', { left: c.x - len / 2 + 'px', top: c.y + 'px', width: len + 'px', height: (o.width || 6) + 'px', background: `linear-gradient(90deg, transparent, ${color}, #fff, ${color}, transparent)`, boxShadow: `0 0 14px ${color}` });
    return anim(n, [{ transform: `rotate(${ang}deg) scaleX(0)`, opacity: 1 }, { transform: `rotate(${ang}deg) scaleX(1)`, opacity: 1, offset: 0.45 }, { transform: `rotate(${ang}deg) scaleX(1.05)`, opacity: 0 }], o.ms || 380);
  };
  P.thrust = (t, color, o) => {
    o = o || {};
    const c = center(t);
    const from = o.fromBelow ? 1 : -1;
    const n = el('thrust', { left: c.x - 4 + 'px', top: c.y - 110 + 'px', width: '8px', height: '220px', background: `linear-gradient(${from > 0 ? 0 : 180}deg, transparent, ${color} 60%, #fff)`, boxShadow: `0 0 12px ${color}`, borderRadius: '4px' });
    return anim(n, [{ transform: `translateY(${120 * from}px) scaleY(.2)`, opacity: 0 }, { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: 0.5 }, { transform: `translateY(${-30 * from}px) scaleY(.6)`, opacity: 0 }], o.ms || 360);
  };
  P.impact = (t, color, o) => {
    o = o || {};
    const c = center(t);
    const s = o.size || 90;
    const n = el('impact', { left: c.x - s / 2 + 'px', top: c.y - s / 2 + 'px', width: s + 'px', height: s + 'px', border: `3px solid ${color}`, borderRadius: '50%', boxShadow: `0 0 18px ${color}, inset 0 0 12px ${color}` });
    return anim(n, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], o.ms || 420);
  };
  P.flashOn = (t, color) => {
    const c = center(t);
    const n = el('flashon', { left: c.x - c.w / 2 + 'px', top: c.y - c.h / 2 + 'px', width: c.w + 'px', height: c.h + 'px', background: color, borderRadius: '10px', mixBlendMode: 'screen' });
    return anim(n, [{ opacity: 0.85 }, { opacity: 0 }], 260);
  };
  const SHAPES = {
    arrow: (c) => `<svg width="46" height="10" viewBox="0 0 46 10"><path d="M0 5h36" stroke="${c}" stroke-width="2.5"/><path d="M34 0l12 5-12 5z" fill="#fff"/><path d="M0 1l6 4-6 4" fill="none" stroke="${c}" stroke-width="2"/></svg>`,
    orb: (c) => `<div style="width:22px;height:22px;border-radius:50%;background:radial-gradient(circle,#fff 0,${c} 45%,transparent 70%);box-shadow:0 0 16px ${c}"></div>`,
    dagger: (c) => `<svg width="30" height="10" viewBox="0 0 30 10"><path d="M0 5l20-4v8z" fill="#e8ecff"/><rect x="20" y="3" width="10" height="4" fill="${c}"/></svg>`,
    star: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${c}"/><circle cx="12" cy="12" r="3" fill="#fff"/></svg>`,
    note: (c) => `<svg width="20" height="24" viewBox="0 0 24 24" style="color:${c}">${window.ICONS ? ICONS.GLYPHS.note : ''}</svg>`,
    petal: (c) => `<svg width="16" height="16" viewBox="0 0 24 24" style="color:${c}">${window.ICONS ? ICONS.GLYPHS.petal : ''}</svg>`,
    heart: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" style="color:${c}">${window.ICONS ? ICONS.GLYPHS.heart : ''}</svg>`,
    fire: (c) => `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:radial-gradient(circle at 60% 40%,#fff3,${c} 40%,#ff3d0080 75%);box-shadow:0 0 18px ${c}"></div>`,
    ink: (c) => `<div style="width:16px;height:16px;border-radius:50%;background:${c};box-shadow:0 0 6px #000"></div>`,
    blade: (c) => `<svg width="14" height="54" viewBox="0 0 14 54"><path d="M7 54L2 14 7 0l5 14z" fill="#dfe6f5" stroke="${c}" stroke-width="1"/><rect x="0" y="10" width="14" height="3" fill="${c}"/></svg>`,
    spear: (c) => `<svg width="70" height="12" viewBox="0 0 70 12"><path d="M0 6h56" stroke="${c}" stroke-width="3"/><path d="M54 0l16 6-16 6 4-6z" fill="#fff"/></svg>`,
    bullet: (c) => `<div style="width:14px;height:5px;border-radius:3px;background:#fff;box-shadow:0 0 8px ${c},-8px 0 0 ${c}80"></div>`,
    feather: (c) => `<svg width="30" height="14" viewBox="0 0 30 14"><path d="M0 7c8-7 20-7 30 0-10 7-22 7-30 0z" fill="${c}"/><path d="M2 7h26" stroke="#fff" stroke-width="1"/></svg>`,
    page: (c) => `<div style="width:16px;height:20px;background:#f5ecd5;border:1px solid ${c};box-shadow:0 0 6px ${c}"></div>`,
    bomb: (c) => `<svg width="22" height="22" viewBox="0 0 24 24" style="color:${c}">${window.ICONS ? ICONS.GLYPHS.bomb : ''}</svg>`,
    chain: (c) => `<svg width="60" height="10" viewBox="0 0 60 10"><path d="M0 5h48" stroke="${c}" stroke-width="2" stroke-dasharray="6 3"/><path d="M48 1l12 4-12 4z" fill="#ddd"/></svg>`,
  };
  P.projectile = (s, t, shape, color, o) => {
    o = o || {};
    const a = center(s), b = center(t);
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const n = el('proj', { left: a.x + 'px', top: a.y + 'px' }, `<div style="transform:translate(-50%,-50%) rotate(${o.spin ? 0 : ang}deg)">${SHAPES[shape](color)}</div>`);
    const arc = o.arc || 0;
    return anim(n, [
      { transform: 'translate(0,0)', opacity: 0.2 },
      { transform: `translate(${(b.x - a.x) / 2}px, ${(b.y - a.y) / 2 - arc}px)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px)`, opacity: 1 },
    ], o.ms || 340, { easing: 'ease-in' });
  };
  P.beam = (s, targets, color, o) => {
    o = o || {};
    const a = center(s);
    const tc = targets.map(center);
    const b = tc.length ? { x: tc.reduce((p, c) => p + c.x, 0) / tc.length, y: tc.reduce((p, c) => p + c.y, 0) / tc.length } : { x: a.x, y: a.y - 200 };
    const len = Math.hypot(b.x - a.x, b.y - a.y) + 220;
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const w = o.width || 70;
    const n = el('beam', { left: a.x + 'px', top: a.y - w / 2 + 'px', width: len + 'px', height: w + 'px', transformOrigin: '0 50%', background: `linear-gradient(180deg, transparent, ${color} 25%, #fff 50%, ${color} 75%, transparent)`, boxShadow: `0 0 40px ${color}`, borderRadius: w + 'px' });
    return anim(n, [
      { transform: `rotate(${ang}deg) scaleX(0) scaleY(.4)`, opacity: 1 },
      { transform: `rotate(${ang}deg) scaleX(1) scaleY(1)`, opacity: 1, offset: 0.35 },
      { transform: `rotate(${ang}deg) scaleX(1) scaleY(1.1)`, opacity: 1, offset: 0.75 },
      { transform: `rotate(${ang}deg) scaleX(1) scaleY(0)`, opacity: 0 },
    ], o.ms || 900);
  };
  P.rain = (targets, shape, color, count, o) => {
    o = o || {};
    const ps = [];
    for (let i = 0; i < count; i++) {
      const t = targets[i % targets.length];
      const c = center(t);
      const x = c.x + rnd(-c.w / 2, c.w / 2), y = c.y + rnd(-c.h / 3, c.h / 3);
      const n = el('rain', { left: x + 'px', top: y + 'px' }, `<div style="transform:translate(-50%,-50%) rotate(${o.rot != null ? o.rot : 90}deg)">${SHAPES[shape](color)}</div>`);
      const dy = o.fromBelow ? 260 : -260, dx = o.dx || rnd(-40, 40);
      ps.push(anim(n, [{ transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }, { transform: 'translate(0,0)', opacity: 1, offset: 0.85 }, { transform: 'translate(0,0) scale(1.4)', opacity: 0 }], (o.ms || 420) + rnd(0, 120), { delay: (i * (o.gap || 45)) / FX.speed, easing: 'ease-in' }));
    }
    return Promise.all(ps);
  };
  P.aura = (t, color, o) => {
    o = o || {};
    const c = center(t);
    const n = el('aura', { left: c.x - c.w / 2 - 6 + 'px', top: c.y - c.h / 2 - 6 + 'px', width: c.w + 12 + 'px', height: c.h + 12 + 'px', borderRadius: '14px', boxShadow: `0 0 26px 6px ${color}, inset 0 0 22px ${color}`, border: `2px solid ${color}` });
    const p = anim(n, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.05)' }], o.ms || 700);
    const motes = [];
    for (let i = 0; i < (o.motes || 8); i++) {
      const m = el('mote', { left: c.x + rnd(-c.w / 2, c.w / 2) + 'px', top: c.y + c.h / 3 + 'px', width: '6px', height: '6px', borderRadius: '50%', background: o.moteColor || color, boxShadow: `0 0 8px ${color}` });
      motes.push(anim(m, [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-rnd(50, 110)}px)`, opacity: 0 }], rnd(500, 800), { delay: rnd(0, 250) / FX.speed }));
    }
    return Promise.all([p].concat(motes));
  };
  P.shape = (t, shape, color, o) => {
    o = o || {};
    const c = center(t);
    const n = el('shape', { left: c.x + 'px', top: c.y + 'px' }, `<div style="transform:translate(-50%,-50%) scale(${o.scale || 2})">${SHAPES[shape](color)}</div>`);
    return anim(n, [{ transform: 'translateY(10px) scale(.5)', opacity: 0 }, { transform: 'translateY(-10px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-40px) scale(1.1)', opacity: 0 }], o.ms || 700);
  };
  P.bubble = (t, color) => {
    const c = center(t);
    const s = Math.max(c.w, c.h) * 1.05;
    const n = el('bubble', { left: c.x - s / 2 + 'px', top: c.y - s / 2 + 'px', width: s + 'px', height: s + 'px', borderRadius: '50%', border: `2px solid ${color}`, background: `radial-gradient(circle at 35% 30%, #ffffff40, ${color}30 50%, transparent 70%)`, boxShadow: `0 0 20px ${color}` });
    return anim(n, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.5 }, { transform: 'scale(1)', opacity: 0 }], 750);
  };
  P.ringFloor = (t, color, o) => {
    o = o || {};
    const c = center(t);
    const s = (o.size || 1.4) * c.w;
    const n = el('ring', { left: c.x - s / 2 + 'px', top: c.y + c.h / 2 - s / 4 + 'px', width: s + 'px', height: s / 2 + 'px', borderRadius: '50%', border: `3px solid ${color}`, boxShadow: `0 0 16px ${color}` });
    return anim(n, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(90deg)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.2) rotate(180deg)', opacity: 0 }], o.ms || 800);
  };
  P.field = (sideEl, color, o) => {
    o = o || {};
    if (!sideEl) return Promise.resolve();
    const r = sideEl.getBoundingClientRect(), L = layerRect();
    const n = el('field', { left: r.left - L.left - 10 + 'px', top: r.top - L.top - 10 + 'px', width: r.width + 20 + 'px', height: r.height + 20 + 'px', borderRadius: '18px', background: `radial-gradient(ellipse at center, ${color}55, ${color}10 70%, transparent)`, border: `1px solid ${color}80` });
    return anim(n, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], o.ms || 1100);
  };
  P.wave = (s, targets, color, o) => {
    o = o || {};
    if (!targets.length) return Promise.resolve();
    const a = center(s);
    const ys = targets.map((t) => center(t).y);
    const y = ys.reduce((p, v) => p + v, 0) / ys.length;
    const L = layerRect();
    const n = el('wave', { left: '0px', top: y - 70 + 'px', width: L.width + 'px', height: '140px', background: `linear-gradient(90deg, transparent, ${color}aa, #ffffffcc, ${color}aa, transparent)`, filter: 'blur(2px)', borderRadius: '50%' });
    const fromY = a.y - y;
    return anim(n, [{ transform: `translateY(${fromY}px) scaleY(.2)`, opacity: 0 }, { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: 0.5 }, { transform: `translateY(${-fromY * 0.2}px) scaleY(.4)`, opacity: 0 }], o.ms || 800);
  };
  P.lunge = (s, t) => {
    if (!s || !t) return Promise.resolve();
    const a = center(s), b = center(t);
    const dx = (b.x - a.x) * 0.35, dy = (b.y - a.y) * 0.35;
    const x = s.querySelector('.tokwrap') || s;
    return x.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.4 }, { transform: 'translate(0,0)' }], { duration: 420 / FX.speed, easing: 'ease-in-out' }).finished.catch(() => {});
  };
  P.pulse = (s, color) => {
    if (!s) return Promise.resolve();
    const x = s.querySelector('.tokwrap') || s;
    return x.animate([{ filter: 'brightness(1)' }, { filter: `brightness(1.8) drop-shadow(0 0 10px ${color})`, offset: 0.4 }, { filter: 'brightness(1)' }], { duration: 500 / FX.speed }).finished.catch(() => {});
  };
  P.shake = (t, big) => {
    if (!t) return Promise.resolve();
    const x = t.querySelector('.tokwrap') || t;
    const d = big ? 8 : 4;
    return x.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-d}px,0)` }, { transform: `translate(${d}px,0)` }, { transform: `translate(${-d / 2}px,0)` }, { transform: 'translate(0,0)' }], { duration: 260 / FX.speed }).finished.catch(() => {});
  };
  P.screen = (color, ms) => {
    const L = layerRect();
    const n = el('screen', { left: 0, top: 0, width: L.width + 'px', height: L.height + 'px', background: color });
    return anim(n, [{ opacity: 0 }, { opacity: 0.55, offset: 0.2 }, { opacity: 0 }], ms || 500);
  };
  P.chainFall = (t, color) => {
    const c = center(t);
    const n = el('chainfall', { left: c.x - 3 + 'px', top: c.y - 160 + 'px', width: '6px', height: '160px', background: `repeating-linear-gradient(180deg, ${color} 0 6px, transparent 6px 9px)` });
    return anim(n, [{ transform: 'scaleY(0)', transformOrigin: 'top' }, { transform: 'scaleY(1)', transformOrigin: 'top', offset: 0.5 }, { opacity: 0 }], 520);
  };
  FX.P = P;

  // NP cut-in: an original banner (stand-in for servant art)
  FX.npBanner = function (title, who, color, side) {
    const L = layerRect();
    const mono = window.ICONS ? ICONS.initials(who) : '';
    const n = el('npbanner ' + (side ? 'enemy' : 'ally'), { left: 0, top: L.height / 2 - 70 + 'px', width: L.width + 'px', height: '140px', '--c': color },
      `<div class="npb-band"></div><div class="npb-mono">${mono}</div><div class="npb-text"><div class="npb-kind">NOBLE PHANTASM</div><div class="npb-name">${title}</div><div class="npb-who">${who}</div></div>`);
    const ms = FX.short ? 650 : 1500;
    return anim(n, [
      { opacity: 0, transform: `translateX(${side ? 40 : -40}%) skewX(-12deg)` },
      { opacity: 1, transform: 'translateX(0) skewX(-12deg)', offset: 0.18 },
      { opacity: 1, transform: `translateX(${side ? -3 : 3}%) skewX(-12deg)`, offset: 0.82 },
      { opacity: 0, transform: `translateX(${side ? -30 : 30}%) skewX(-12deg)` },
    ], ms, { easing: 'cubic-bezier(.2,.8,.2,1)' });
  };

  // floating text over a unit
  FX.float = function (t, text, cls) {
    if (!t) return;
    const c = center(t);
    const n = el('float ' + (cls || ''), { left: c.x + rnd(-14, 14) + 'px', top: c.y - c.h * 0.15 + 'px' }, text);
    anim(n, [{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-26px) scale(1.12)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-46px) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-64px) scale(.95)', opacity: 0 }], 1150);
  };

  // ---------------------------------------------------------------- recipes
  // Each returns a promise. ctx: {src, targets, color, sideEl, allyEl, kind}
  const all = (arr) => Promise.all(arr);
  const each = async (ts, fn, gap) => { for (const t of ts) { fn(t); await wait(gap || 90); } };
  const R = {};
  const T = (ctx) => (ctx.targets.length ? ctx.targets : [null]);
  const melee = (fn) => async (ctx) => { P.lunge(ctx.src, ctx.targets[0]); await wait(160); await fn(ctx); };

  // --- basic attack styles
  R.slash = melee((c) => all(T(c).map((t) => P.slash(t, c.color))));
  R.heavyslash = melee((c) => all(T(c).map((t) => all([P.slash(t, c.color, { width: 12, angle: -55, len: 1.5 }), P.impact(t, c.color)]))));
  R.wideslash = melee((c) => all(T(c).map((t) => P.slash(t, c.color, { width: 10, angle: -8, len: 2.2 }))));
  R.twinslash = melee(async (c) => { await all(T(c).map((t) => P.slash(t, c.color, { angle: -35 }))); await all(T(c).map((t) => P.slash(t, c.color, { angle: 35 }))); });
  R.longslash = melee((c) => all(T(c).map((t) => P.slash(t, c.color, { width: 4, angle: -15, len: 2.4, ms: 300 }))));
  R.darkslash = melee((c) => all(T(c).map((t) => all([P.slash(t, '#6b1fb3', { width: 14, angle: -45, len: 1.8 }), P.impact(t, c.color, { size: 120 })]))));
  R.goldslash = melee((c) => all(T(c).map((t) => all([P.slash(t, '#ffd24a', { width: 12, angle: -30, len: 2 }), P.slash(t, '#fff3b0', { width: 6, angle: 30, len: 1.6 })]))));
  R.holyslash = melee((c) => all(T(c).map((t) => all([P.slash(t, '#fff4c2', { width: 12, angle: -60, len: 1.8 }), P.aura(t, '#fff4c2', { motes: 4, ms: 500 })]))));
  R.thrust = melee((c) => all(T(c).map((t) => P.thrust(t, c.color))));
  R.stab = melee((c) => all(T(c).map((t) => all([P.thrust(t, c.color, { ms: 260 }), P.impact(t, c.color, { size: 50 })]))));
  R.pierce = melee((c) => all(T(c).map((t) => all([P.thrust(t, c.color, { ms: 420 }), P.impact(t, '#fff', { size: 120 })]))));
  R.bash = melee((c) => all(T(c).map((t) => all([P.impact(t, c.color, { size: 110 }), P.shake(t, true)]))));
  R.punch = R.bash;
  R.push = melee((c) => all(T(c).map((t) => all([P.impact(t, c.color, { size: 130 }), P.thrust(t, c.color)]))));
  R.smash = melee((c) => all(T(c).map((t) => all([P.impact(t, c.color, { size: 140 }), P.impact(t, '#fff', { size: 70 }), P.shake(t, true)]))));
  R.axe = melee((c) => all(T(c).map((t) => all([P.slash(t, c.color, { width: 14, angle: -80, len: 1.2 }), P.impact(t, c.color)]))));
  R.sweep = melee((c) => all(T(c).map((t) => P.slash(t, c.color, { width: 9, angle: 0, len: 2.4 }))));
  R.claw = melee(async (c) => { for (let i = 0; i < 3; i++) { T(c).forEach((t) => P.slash(t, c.color, { width: 4, angle: -60 + i * 6, len: 1, ms: 260 })); await wait(70); } await wait(200); });
  R.triple = melee(async (c) => { for (const a of [-30, 30, 0]) { T(c).forEach((t) => P.slash(t, c.color, { angle: a, ms: 260 })); await wait(110); } await wait(150); });
  R.lash = melee(async (c) => { for (const a of [-10, 10]) { T(c).forEach((t) => P.slash(t, '#fff', { angle: a, width: 3, len: 2, ms: 260 })); T(c).forEach((t) => P.slash(t, c.color, { angle: a, width: 8, len: 1.8, ms: 300 })); await wait(130); } await wait(150); });
  R.riposte = melee((c) => all(T(c).map((t) => all([P.thrust(t, c.color), P.slash(t, '#fff', { angle: 10, width: 3, len: 1.6 }), P.bubble(c.src, c.color)]))));
  R.staff = R.bash;
  R.fist = melee((c) => all(T(c).map((t) => all([P.impact(t, '#fff3c2', { size: 150 }), P.impact(t, c.color, { size: 90 }), P.shake(t, true)]))));
  R.kick = melee((c) => all(T(c).map((t) => all([P.slash(t, c.color, { width: 6, angle: 60, len: 1 }), P.shape(t, 'heart', c.color, { scale: 1.2 })]))));
  R.banner = melee((c) => all(T(c).map((t) => all([P.slash(t, c.color, { width: 10, angle: -70 }), P.impact(t, c.color)]))));
  R.gunslash = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'bullet', c.color, { ms: 200 }))); await all(T(c).map((t) => P.slash(t, c.color))); };
  R.arrow = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'arrow', c.color, { arc: 30 }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 50 }))); };
  R.poisonarrow = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'arrow', '#a36bff', { arc: 40 }))); await all(T(c).map((t) => P.impact(t, '#a36bff', { size: 100 }))); };
  R.bolt = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'orb', c.color))); await all(T(c).map((t) => P.impact(t, c.color))); };
  R.fireball = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'fire', c.color, { spin: true }))); await all(T(c).map((t) => P.impact(t, '#ffb03d', { size: 110 }))); };
  R.sparkle = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'star', c.color, { spin: true }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 60 }))); };
  R.dagger = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'dagger', c.color, { ms: 240 }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 40 }))); };
  R.chain = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'chain', c.color, { ms: 260 }))); await all(T(c).map((t) => P.slash(t, c.color, { width: 3 }))); };
  R.ink = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'ink', '#1b2a55', { arc: 50 }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 50 }))); };
  R.quill = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'page', c.color, { spin: true }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 50 }))); };
  R.scissors = melee(async (c) => { T(c).forEach((t) => P.slash(t, c.color, { angle: -40, width: 4 })); T(c).forEach((t) => P.slash(t, c.color, { angle: 40, width: 4 })); await wait(300); });
  R.baton = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'note', c.color, { arc: 50, spin: true }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 50 }))); };
  R.fan = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'fire', c.color, { arc: 30 }))); await all(T(c).map((t) => P.impact(t, '#ff6a2b', { size: 90 }))); };
  R.tentacle = async (c) => { await all(T(c).map((t) => all([P.thrust(t, c.color, { fromBelow: true, ms: 420 }), P.thrust(t, '#1b5b5b', { fromBelow: true, ms: 480 })]))); };
  R.wing = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'feather', c.color, { arc: 70 }))); await all(T(c).map((t) => P.impact(t, '#fff', { size: 80 }))); };
  R.flames = async (c) => all(T(c).map((t) => all([P.rain([t], 'fire', c.color, 3, { fromBelow: true, gap: 60 }), P.impact(t, '#ff8a3d', { size: 120 })])));
  R.gates = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'blade', c.color, { ms: 240 }))); await all(T(c).map((t) => P.impact(t, c.color, { size: 50 }))); };
  R.bounce = async (c) => each(T(c), (t) => P.projectile(c.src, t, c.shape || 'orb', c.color, { ms: 220 }), 110);

  // --- skills (buffs / setups / attacks)
  R.charge = async (c) => { await all([P.aura(c.src, c.color), P.ringFloor(c.src, c.color)]); };
  R.focus = async (c) => { await all([P.aura(c.src, '#fff', { motes: 4, ms: 500 }), P.pulse(c.src, c.color)]); };
  R.darkaura = async (c) => { await P.aura(c.src, '#3a2a7a', { moteColor: '#8a6bff' }); };
  R.barrier = async (c) => { await all(c.allies.map((a) => P.bubble(a, c.color))); };
  R.guard = async (c) => { await all([P.bubble(c.src, c.color), P.ringFloor(c.src, c.color), ...T(c).filter(Boolean).filter((t) => t !== c.src).map((t) => P.bubble(t, c.color))]); };
  R.command = async (c) => { await all([P.pulse(c.src, c.color), ...(c.targets.length ? c.targets : c.allies).map((a) => P.aura(a, c.color, { motes: 5 }))]); };
  R.banner_buff = R.command;
  R.formation = async (c) => { await all([P.ringFloor(c.src, c.color, { size: 2 }), ...T(c).filter(Boolean).map((a) => P.aura(a, c.color))]); };
  R.roots = async (c) => { await all([P.ringFloor(c.src, '#3a8f3a'), ...T(c).filter(Boolean).map((a) => P.aura(a, '#c0392b'))]); };
  R.roses = async (c) => { await all([P.rain([c.src], 'petal', '#ff3b47', 8, { fromBelow: true, gap: 40 }), P.aura(c.src, c.color)]); };
  R.rune = async (c) => { await all([P.ringFloor(c.src, c.color), P.shape(c.src, 'star', c.color)]); };
  R.runes = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'star', c.color, { spin: true }))); await all(T(c).map((t) => P.ringFloor(t, c.color))); };
  R.runefire = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'fire', c.color, { spin: true }))); await all(T(c).map((t) => P.impact(t, '#ff6a2b', { size: 130 }))); };
  R.sound = async (c) => { await all(T(c).map((t) => all([P.impact(t, c.color, { size: 70 }), P.impact(t, c.color, { size: 120, ms: 600 }), P.shape(t, 'note', c.color)]))); };
  R.notes = async (c) => { await all(T(c).filter(Boolean).map((t) => P.projectile(c.src, t, 'note', c.color, { arc: 60, spin: true }))); await all(T(c).filter(Boolean).map((t) => P.aura(t, c.color))); };
  R.heal = async (c) => { await all(T(c).filter(Boolean).concat(c.targets.length ? [] : c.allies).map((t) => P.aura(t, '#7dffb0', { moteColor: '#c8ffd9' }))); };
  R.eyes = async (c) => { await all(T(c).map((t) => all([P.impact(t, c.color, { size: 140 }), P.shape(t, 'star', '#c7a2ff')]))); };
  R.charm = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'heart', c.color, { arc: 40, spin: true }))); await all(T(c).map((t) => P.shape(t, 'heart', c.color))); };
  R.drain = async (c) => { await all(T(c).map((t) => all([P.impact(t, c.color), P.projectile(t, c.src, 'orb', '#ffd34a', { ms: 450 })]))); };
  R.plunder = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'bullet', c.color, { ms: 200 }))); await all(T(c).map((t) => all([P.slash(t, c.color), P.projectile(t, c.src, 'star', '#ffd34a', { ms: 420 })]))); };
  R.dash = async (c) => { await all([P.pulse(c.src, c.color), P.aura(c.src, c.color, { motes: 3, ms: 450 })]); };
  R.blades = async (c) => P.rain(c.foes, 'blade', c.color, Math.min(10, (c.hits || 4)), { rot: 0, gap: 55 });
  R.gatestorm = async (c) => P.rain(c.foes, 'blade', '#ffcc33', Math.min(12, (c.hits || 5)), { rot: 0, gap: 45, dx: -120 });
  R.daggers = async (c) => each(c.foes.slice(0, 3), (t) => P.projectile(c.src, t, 'dagger', c.color, { ms: 220 }), 120);
  R.summon = async (c) => { await all([P.ringFloor(c.src, c.color, { size: 2 }), P.aura(c.src, c.color)]); };
  R.pages = async (c) => { await all(T(c).filter(Boolean).map((t) => P.rain([t], 'page', c.color, 5, { fromBelow: true, gap: 50 }))); };
  R.scripts = async (c) => P.rain(c.foes, 'page', c.color, 8, { gap: 45, rot: 0 });
  R.bombs = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'bomb', c.color, { arc: 70, spin: true }))); };
  R.research = async (c) => { await all([...T(c).map((t) => P.shape(t, 'star', c.color)), P.aura(c.src, c.color, { motes: 3 })]); };
  R.perfume = async (c) => P.field(c.foeRow, '#ff9fb0');
  R.stakes = async (c) => { await all([P.aura(c.src, '#8b0000'), P.rain([c.src], 'spear', '#8b0000', 3, { fromBelow: true, rot: -90 })]); };
  R.moon = async (c) => { await all([P.aura(c.src, '#d4b0ff'), ...T(c).map((t) => P.impact(t, '#d4b0ff', { size: 120 }))]); };
  R.bloodaxe = melee((c) => all([P.aura(c.src, '#a3241c', { motes: 4 }), ...T(c).map((t) => all([P.slash(t, '#a3241c', { width: 14, angle: -70 }), P.impact(t, '#ff3b2b')]))]));
  R.hearts = async (c) => { await all([P.rain([c.src], 'heart', '#ff8fc8', 6, { fromBelow: true, gap: 50, rot: 0 }), P.aura(c.src, c.color)]); };

  // --- noble phantasms (played after the cut-in banner)
  R.beam = async (c) => { await all([P.beam(c.src, c.foes, c.color, { width: 90 }), P.screen(c.color + '55', 700)]); await all(c.foes.map((t) => P.impact(t, '#fff', { size: 140 }))); };
  R.darkbeam = async (c) => { await all([P.beam(c.src, c.foes, '#7a1fff', { width: 100 }), P.screen('#1a0033aa', 800)]); await all(c.foes.map((t) => P.impact(t, '#b13cff', { size: 150 }))); };
  R.photon = async (c) => { await all([P.beam(c.src, c.foes, '#ff6fd8', { width: 60 }), P.beam(c.src, c.foes, '#6fd8ff', { width: 30 })]); await all(c.foes.map((t) => P.impact(t, '#fff', { size: 120 }))); };
  R.lightpierce = async (c) => { await P.beam(c.src, T(c).filter(Boolean), '#bfe8ff', { width: 44 }); await all(T(c).map((t) => P.impact(t, '#fff', { size: 150 }))); };
  R.wave = async (c) => { await P.wave(c.src, c.foes, c.color); await all(c.foes.map((t) => P.impact(t, c.color, { size: 120 }))); };
  R.dragonwave = R.wave;
  R.treeburst = async (c) => { await all(c.foes.map((t) => P.rain([t], 'spear', '#3a8f3a', 3, { fromBelow: true, rot: -90 }))); await all(c.foes.map((t) => P.impact(t, '#c0392b', { size: 130 }))); };
  R.theater = async (c) => { await P.field(c.foeRow, '#ff3b47'); await all(T(c).map((t) => all([P.rain([t], 'petal', '#ff3b47', 10, { gap: 30 }), P.slash(t, '#ffd24a', { width: 14, angle: -45, len: 2 })]))); };
  R.lilies = async (c) => { await all([P.field(c.foeRow, '#cfe0ff'), P.rain(c.foes, 'petal', '#e6ecff', 14, { gap: 35 })]); };
  R.bladeworld = async (c) => { await P.screen('#ff8a3a55', 600); await P.rain(c.foes, 'blade', '#d9d9e6', 14, { rot: 0, gap: 40 }); };
  R.enuma = async (c) => { await all([P.screen('#ff2a2a66', 900), P.beam(c.src, c.foes, '#ff4a2a', { width: 120, ms: 1100 })]); await all(c.foes.map((t) => P.impact(t, '#ffcc33', { size: 160 }))); };
  R.yew = async (c) => { await all(T(c).map((t) => all([P.field(c.foeRow, '#2f7a2f'), P.thrust(t, '#4fbf4f', { fromBelow: true, ms: 500 })]))); await all(T(c).map((t) => P.impact(t, '#a36bff', { size: 160 }))); };
  R.arrowrain = async (c) => P.rain(c.foes, 'arrow', c.color, 16, { gap: 30 });
  R.gaze = async (c) => { await all(T(c).map((t) => all([P.projectile(c.src, t, 'heart', '#ff8fc8', { spin: true }), P.impact(t, '#ff8fc8', { size: 160 })]))); };
  R.smile = R.gaze;
  R.stella = async (c) => { await P.projectile(c.src, c.foes[0] || null, 'arrow', '#4ad0e0', { arc: 160, ms: 700 }); await all([P.screen('#ffffffcc', 700), ...c.foes.map((t) => P.impact(t, '#4ad0e0', { size: 220 }))]); };
  R.spear = async (c) => { await all(T(c).map((t) => P.projectile(c.src, t, 'spear', c.color, { arc: 90, ms: 500 }))); await all(T(c).map((t) => all([P.impact(t, c.color, { size: 170 }), P.thrust(t, '#fff', { fromBelow: true })]))); };
  R.concert = async (c) => { await all([P.field(c.foeRow, '#ff5fa2'), ...c.foes.map((t) => all([P.impact(t, '#ff5fa2', { size: 140 }), P.shape(t, 'note', '#ff5fa2')]))]); };
  R.arhats = async (c) => { await all(c.foes.map((t) => P.rain([t], 'spear', '#c9a36a', 4, { rot: 90, gap: 50 }))); };
  R.phalanx = async (c) => { await all([P.ringFloor(c.src, c.color, { size: 2.4 }), ...c.allies.map((a) => P.bubble(a, c.color))]); };
  R.wall = async (c) => { await all([P.screen('#9b8cff44', 700), ...c.allies.map((a) => all([P.bubble(a, '#c9c0ff'), P.aura(a, '#9b8cff', { motes: 4 })]))]); };
  R.comet = async (c) => { await P.beam(c.src, c.foes, '#e8ddff', { width: 50, ms: 600 }); await all(c.foes.map((t) => P.impact(t, '#a05cff', { size: 150 }))); };
  R.ascalon = async (c) => { await all(T(c).map((t) => all([P.slash(t, '#e8f0ff', { width: 16, angle: -60, len: 2 }), P.aura(t, '#d8e4ff', { motes: 4 })]))); };
  R.cannons = async (c) => { await all(c.foes.map((t, i) => P.projectile(c.src, t, 'bomb', '#333', { arc: 90 + i * 20, spin: true, ms: 500 }))); await all(c.foes.map((t) => P.impact(t, '#ff8a3a', { size: 150 }))); };
  R.chariot = async (c) => { await all(c.allies.map((a) => all([P.bubble(a, '#6fd17a'), P.aura(a, '#9effa8')]))); };
  R.leaps = async (c) => { for (let i = 0; i < 8; i++) { T(c).forEach((t) => P.slash(t, c.color, { angle: -60 + i * 17, width: 4, ms: 220 })); await wait(70); } await wait(200); };
  R.gallop = async (c) => { await all(T(c).map((t) => all([P.thrust(t, '#ffe2a6'), P.impact(t, c.color, { size: 140 })]))); await P.pulse(c.src, c.color); };
  R.crystal = async (c) => { await all(c.allies.map((a) => all([P.aura(a, '#bfefff'), P.rain([a], 'petal', '#bfefff', 4, { fromBelow: true })]))); };
  R.rulebreaker = async (c) => { await all(T(c).map((t) => all([P.thrust(t, '#c89bff', { ms: 400 }), P.impact(t, '#7a4dff', { size: 180 }), P.ringFloor(t, '#7a4dff')]))); };
  R.abyss = async (c) => { await all([P.field(c.foeRow, '#1b5b5b'), ...c.foes.map((t) => P.thrust(t, '#3a8f8f', { fromBelow: true, ms: 500 }))]); };
  R.storybook = async (c) => { await all(c.allies.map((a) => all([P.rain([a], 'page', '#f5ecd5', 4, { fromBelow: true }), P.aura(a, c.color)]))); };
  R.folio = async (c) => { await all([P.field(c.foeRow, '#c79a4a'), P.rain(c.foes, 'page', '#c79a4a', 12, { gap: 30, rot: 0 })]); };
  R.detonate = async (c) => { await all(c.foes.map((t) => P.impact(t, '#ff7a3d', { size: 180 }))); };
  R.requiem = async (c) => { await all([P.field(c.foeRow, '#3a3a5a'), P.rain(c.foes, 'note', '#e8d27a', 10, { gap: 40, rot: 0 })]); };
  R.eightgates = async (c) => { await all([P.field(c.foeRow, '#e05a5a'), ...c.foes.map((t) => P.ringFloor(t, '#ffd65a', { size: 1.8 }))]); await all(c.foes.map((t) => P.impact(t, '#e05a5a'))); };
  R.wickerman = async (c) => { await all([P.ringFloor(c.src, '#ff8a3d', { size: 2.4 }), P.rain([c.src], 'fire', '#ff8a3d', 8, { fromBelow: true, gap: 40 })]); };
  R.tsubame = async (c) => { for (const a of [-50, 10, 70]) { T(c).forEach((t) => P.slash(t, '#e8ecff', { angle: a, width: 3, len: 2.2, ms: 280 })); await wait(70); } await all(T(c).map((t) => P.impact(t, '#b8c4ff', { size: 150 }))); };
  R.heart = async (c) => { await all(T(c).map((t) => all([P.projectile(c.src, t, 'dagger', '#7d5cff', { ms: 200 }), P.shape(t, 'heart', '#c2183a', { scale: 2.5 })]))); await all(T(c).map((t) => P.impact(t, '#c2183a', { size: 170 }))); };
  R.execute = async (c) => { await P.screen('#00000099', 300); await all(T(c).map((t) => P.slash(t, '#4ac8a0', { width: 6, angle: -20, len: 3 }))); };
  R.guillotine = async (c) => { await all(T(c).map((t) => all([P.thrust(t, '#d0d6e8', { ms: 300 }), P.impact(t, '#fff', { size: 160 })]))); };
  R.organ = async (c) => { await all([P.field(c.foeRow, '#9c2b4b'), ...c.foes.map((t) => all([P.impact(t, '#9c2b4b', { size: 150 }), P.shape(t, 'note', '#ffd0dc')]))]); };
  R.dance = async (c) => { await all([P.field(c.foeRow, '#ff9fb0'), P.rain(c.foes, 'heart', '#ff9fb0', 8, { gap: 40, rot: 0 })]); };
  R.maiden = async (c) => { await all(T(c).map((t) => all([P.chainFall(t, '#c2183a'), P.impact(t, '#c2183a', { size: 160 })]))); };
  R.ninelives = async (c) => { for (let i = 0; i < 6; i++) { const t = c.foes[i % Math.max(1, c.foes.length)]; if (t) { P.impact(t, '#8a5a3c', { size: 130 }); P.shake(t, true); } await wait(110); } await wait(200); };
  R.gatling = async (c) => { for (let i = 0; i < 10; i++) { T(c).forEach((t) => P.projectile(c.src, t, 'bullet', '#4a5a9b', { ms: 160 })); await wait(50); } await wait(250); };
  R.godforce = async (c) => { await all(T(c).map((t) => P.beam(c.src, [t], '#ff5a2b', { width: 60, ms: 700 }))); await all(T(c).map((t) => P.impact(t, '#fff', { size: 180 }))); };
  R.skypierce = R.godforce;
  R.warmonger = async (c) => { await all([P.screen('#ff7a3a66', 700), ...c.foes.map((t) => P.impact(t, '#e07a3a', { size: 190 }))]); };
  R.golden = async (c) => { await all(T(c).map((t) => all([P.thrust(t, '#ffd400', { ms: 400 }), P.impact(t, '#fff7a0', { size: 190 })]))); await P.screen('#ffd40044', 400); };
  R.thunder = async (c) => { await all(T(c).map((t) => all([P.thrust(t, '#fff7a0', { ms: 300 }), P.impact(t, '#ffd400', { size: 150 })]))); };
  R.impale = async (c) => { await all(T(c).map((t) => P.rain([t], 'spear', '#8b0000', 6, { fromBelow: true, rot: -90, gap: 60 }))); };
  R.labyrinth = async (c) => { await all([P.field(c.foeRow, '#7a6248', { ms: 1400 }), ...c.foes.map((t) => P.ringFloor(t, '#d8b38a', { size: 2 }))]); };
  R.moonlight = async (c) => { await all([P.field(c.foeRow, '#d4b0ff', { ms: 1400 }), P.screen('#1a103388', 900)]); };
  R.army = async (c) => { await P.rain(c.foes, 'spear', '#c08a2a', 12, { rot: 0, gap: 35, dx: -160 }); };
  R.serpent = async (c) => { await all([P.wave(c.src, c.foes, '#ff6a2b'), ...T(c).map((t) => P.rain([t], 'fire', '#ff6a2b', 6, { fromBelow: true }))]); };
  R.crown = async (c) => { await all(T(c).map((t) => all([P.slash(t, '#a3241c', { width: 18, angle: -75, len: 2 }), P.impact(t, '#ff3b2b', { size: 170 })]))); };
  R.feast = async (c) => { for (let i = 0; i < 6; i++) { T(c).forEach((t) => P.slash(t, c.color, { angle: -60 + i * 22, width: 5, ms: 240 })); await wait(80); } await wait(200); };
  R.luminosite = async (c) => { await all([P.screen('#fff6d0aa', 900), ...c.allies.map((a) => all([P.aura(a, '#fff1a8'), P.bubble(a, '#fff1a8')]))]); };
  R.tristar = async (c) => { await P.rain(c.foes, 'star', '#7fb8ff', 12, { gap: 35, rot: 0 }); await all(c.foes.map((t) => P.impact(t, '#ffb0e0', { size: 130 }))); };
  R.photonray = R.photon;

  // generic fallbacks by action kind
  R._fallback = async (c) => {
    if (c.kind === 'np') return R.beam(c);
    if (c.targets.length && c.targets[0] && c.targets[0].dataset && c.targets[0].dataset.side !== c.src.dataset.side) return R.slash(c);
    return R.charge(c);
  };

  FX.R = R;
  FX.has = (k) => !!R[k];
  FX.play = async function (style, ctx) {
    if (!FX.layer) return;
    const fn = R[style] || R._fallback;
    try { await fn(ctx); } catch (e) { console.warn('fx', style, e); }
  };

  if (typeof window !== 'undefined') window.FX = FX;
})();
