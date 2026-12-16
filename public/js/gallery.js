/* Gallery page logic (shared by public/gallery.html and the single-file artifact). */
(function () {
  const K = FWO.KITS;
  const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (id) => document.getElementById(id);

  // statuses
  const keys = Object.keys(FWO.STATUS);
  $('stcount').textContent = keys.length + ' icons';
  $('statuses').innerHTML = keys.map((k) => {
    const s = FWO.STATUS[k];
    return `<div class="icard"><div class="ibig">${ICONS.status(k, s.kind, 52)}</div><div><code>icon:${k}</code><div class="iname">${h(s.name)}</div><div class="idesc"><span class="kind ${s.kind}">${s.kind}</span> ${h(s.desc)}</div></div></div>`;
  }).join('');
  $('paths').innerHTML = Object.entries(FWO.PATHS).map(([p, v]) => `<div class="icard"><div class="ibig">${ICONS.path(p, 52)}</div><div><code>path:${p.toLowerCase()}</code><div class="iname">${p}</div><div class="idesc">${h(v.role)}. ${h(v.bonus)}</div></div></div>`).join('');
  $('classes').innerHTML = Object.entries(Object.assign({}, FWO.CLASSES, { Summon: { passive: 'Summoned unit', desc: 'Pegasus, Horrors, Wicker Man, Immortals.' } })).map(([c, v]) => `<div class="icard"><div class="ibig">${ICONS.cls(c, 52)}</div><div><code>class:${c.toLowerCase()}</code><div class="iname">${c}</div><div class="idesc">${h(v.passive)} — ${h(v.desc)}</div></div></div>`).join('');
  $('tokens').innerHTML = FWO.ORDER.map((k) => `<div class="tcard">${ICONS.token(K[k])}<div class="tname">${h(K[k].name)}</div><code>token:${k}</code></div>`).join('');

  // stage
  FX.layer = $('sfx');
  const dummy = (name, cls, color, i) => ({ key: 'dummy' + i, name, cls, path: 'Conquest', fx: { color }, no: null });
  const enemies = [dummy('Training Dummy A', 'Saber', '#777', 1), dummy('Training Dummy B', 'Lancer', '#777', 2), dummy('Training Dummy C', 'Archer', '#777', 3), dummy('Training Dummy D', 'Caster', '#777', 4)];
  function card(kit, id, side) {
    return `<div class="ucard" data-id="${id}" data-side="${side}"><div class="tokwrap">${ICONS.token(kit, { uid: 'st' + id })}</div><div class="uname">${h(kit.name)}</div>
      <div class="bar"><div class="fill" style="width:${side ? 70 : 100}%"></div><div class="txt"></div></div><div class="ebar"><div class="fill" style="width:60%"></div></div><div class="stline"></div></div>`;
  }
  const sel = $('who');
  sel.innerHTML = FWO.ORDER.map((k) => `<option value="${k}">No.${K[k].no} ${h(K[k].name)}</option>`).join('');
  let cur = FWO.ORDER[0];
  function drawStage() {
    const kit = K[cur];
    const allies = [kit].concat(FWO.ORDER.filter((k) => k !== cur).slice(0, 3).map((k) => K[k]));
    $('srow0').innerHTML = allies.map((k, i) => card(k, 'a' + i, 0)).join('');
    $('srow1').innerHTML = enemies.map((k, i) => card(k, 'e' + i, 1)).join('');
    $('enhbtn').disabled = !kit.enh;
    const f = kit.fx;
    $('fxinfo').innerHTML = `IDs: <code>fx:basic:${cur}</code> = ${f.basic} · ${kit.enh ? `<code>fx:enh:${cur}</code> = ${f.enh || f.basic} · ` : ''}<code>fx:skill:${cur}</code> = ${f.skill} · <code>fx:np:${cur}</code> = ${f.np} · tint <span style="color:${f.color}">${f.color}</span>`;
  }
  sel.onchange = () => { cur = sel.value; drawStage(); };
  $('spd').onchange = (e) => { FX.speed = +e.target.value; };
  const E = (i) => document.querySelector(`#stage .ucard[data-id="e${i}"]`);
  const A = (i) => document.querySelector(`#stage .ucard[data-id="a${i}"]`);
  const shapeTargets = (tt) => {
    if (tt === 'all' || tt === 'bounce') return [0, 1, 2, 3].map(E);
    if (tt === 'blast') return [E(1), E(0), E(2)];
    if (tt === 'self') return [A(0)];
    if (tt === 'team') return [0, 1, 2, 3].map(A);
    if (tt === 'ally' || tt === 'allyOther') return [A(1)];
    return [E(1)];
  };
  let busy = false;
  async function playAction(kind, styleOverride) {
    if (busy) return;
    busy = true;
    const kit = K[cur];
    const def = kit[kind];
    const tt = def ? (typeof def.target === 'function' ? 'enemy' : def.target) : 'enemy';
    const style = styleOverride || kit.fx[kind] || kit.fx.basic;
    const ban = $('sbanner');
    const label = { basic: 'BASIC', enh: 'ENHANCED', skill: 'SKILL', np: 'NOBLE PHANTASM' }[kind] || 'STYLE';
    const col = { basic: 'var(--k-basic)', enh: 'var(--k-enh)', skill: 'var(--k-skill)', np: 'var(--k-np)' }[kind] || 'var(--k-followup)';
    ban.className = 'actbanner show ally';
    ban.style.borderLeftColor = col;
    ban.innerHTML = `<div class="ab-tok">${ICONS.token(kit, { uid: 'sb' })}</div><div><div class="ab-who">${h(kit.name)}</div><div><span class="ab-kind" style="background:${col}">${label}</span><span class="ab-name">${h(def ? def.name : style)}</span></div>${def ? `<div class="ab-desc">${h(def.desc)}</div>` : ''}</div>`;
    const targets = shapeTargets(tt).filter(Boolean);
    const ctx = { src: A(0), color: kit.fx.color, kind, hits: 6, targets, foes: [0, 1, 2, 3].map(E), allies: [0, 1, 2, 3].map(A), foeRow: $('srow1') };
    await FX.wait(300);
    if (kind === 'np') await FX.npBanner(def.name, kit.name, kit.fx.color, 0);
    await FX.play(style, ctx);
    targets.forEach((t) => { if (t && t.dataset.side === '1') { FX.float(t, (Math.random() < 0.2 ? 'CRIT ' : '') + (800 + Math.floor(Math.random() * 1400)).toLocaleString(), 'dmg'); FX.P.shake(t); } else if (t) FX.float(t, kind === 'skill' ? 'ATK Up ▲' : '+420', kind === 'skill' ? 'buff' : 'heal'); });
    await FX.wait(700);
    ban.classList.remove('show');
    busy = false;
  }
  document.querySelectorAll('.stage-ctl [data-k]').forEach((b) => b.onclick = () => playAction(b.dataset.k));

  const styles = Object.keys(FX.R).filter((s) => !s.startsWith('_')).sort();
  $('fxlist').innerHTML = styles.map((s) => `<button class="chip" data-s="${s}">fx:${s}</button>`).join('');
  $('fxlist').querySelectorAll('[data-s]').forEach((b) => b.onclick = () => playAction('style', b.dataset.s));
  const floats = [['dmg', '1,234'], ['crit', 'CRIT 2,468'], ['heal', '+512'], ['dot', 'Poison 300'], ['shieldtxt', 'Shield 450'], ['buff', 'ATK Up ▲'], ['debuff', 'DEF Down ▼'], ['info', 'BLOCKED'], ['big', 'EXTRA TURN!'], ['resist', 'RESIST']];
  $('floats').innerHTML = floats.map(([c, t]) => `<button class="chip" data-f="${c}" data-t="${t}">float:${c}</button>`).join('');
  $('floats').querySelectorAll('[data-f]').forEach((b) => b.onclick = () => FX.float(E(1), b.dataset.t, b.dataset.f));

  $('map').innerHTML = `<tr><th>No.</th><th>Servant</th><th>Tint</th><th>Basic</th><th>Enhanced</th><th>Skill</th><th>NP</th></tr>` + FWO.ORDER.map((k) => {
    const f = K[k].fx;
    return `<tr><td>${K[k].no}</td><td>${h(K[k].name)}</td><td><span class="sw" style="background:${f.color}"></span>${f.color}</td><td>${f.basic}</td><td>${K[k].enh ? (f.enh || f.basic) : '—'}</td><td>${f.skill}</td><td>${f.np}</td></tr>`;
  }).join('');
  drawStage();
})();
