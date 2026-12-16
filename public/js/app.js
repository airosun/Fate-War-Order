/* Fate War Order — client app: menus, team builder, battle screen, vs CPU, online PvP. */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const $tip = document.getElementById('tip');
  const K = FWO.KITS;
  const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('fwo_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('fwo_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  const App = {
    team: store.get('team', ['artoria', 'mash', 'zhuge', 'emiya']).filter((k) => K[k]),
    level: store.get('level', 'normal'),
    speed: store.get('speed', 1),
    shortNP: store.get('shortNP', false),
    name: store.get('name', ''),
    filters: { cls: null, path: null, q: '' },
    selKey: null,
  };
  FX.speed = App.speed;
  FX.short = App.shortNP;

  // ===================================================================== helpers
  const kindLabel = { basic: 'BASIC', enh: 'ENHANCED', skill: 'SKILL', np: 'NOBLE PHANTASM', followup: 'FOLLOW-UP', summon: 'SUMMON' };
  const kindColor = { basic: 'var(--k-basic)', enh: 'var(--k-enh)', skill: 'var(--k-skill)', np: 'var(--k-np)', followup: 'var(--k-followup)', summon: 'var(--k-summon)' };
  const shapeLabel = {
    enemy: 'Single target', blast: 'Blast · main + adjacent', all: 'All enemies', bounce: 'Bounce · random enemies', self: 'Self',
    ally: 'One ally', allyOther: 'One ally (other)', team: 'All allies',
  };
  function costText(kit, kind) {
    if (kind === 'skill') {
      const c = kit.skill.cost;
      if (typeof c === 'function') return '1 SP (0 at max Rune Stones)';
      if (c && typeof c === 'object') return Math.round(c.hp * 100) + '% current HP';
      return (c == null ? 1 : c) + ' SP';
    }
    if (kind === 'np') return kit.np.cost + ' energy';
    if (kind === 'basic' || kind === 'enh') return '+1 SP';
    return '';
  }
  function tt(kit, kind) {
    const d = kit[kind];
    if (!d) return '';
    return typeof d.target === 'function' ? 'enemy' : d.target;
  }
  function kitHtml(kit) {
    const cls = FWO.CLASSES[kit.cls];
    const path = FWO.PATHS[kit.path];
    const row = (tag, label, name, desc, meta) => `<div class="kit-row"><span class="ktag ${tag}">${label}</span><span class="kname">${h(name)}</span>${meta ? ` <span class="kmeta">· ${h(meta)}</span>` : ''}<div class="kdesc">${h(desc)}</div></div>`;
    let s = `<div class="kv"><span class="pill">${ICONS.cls(kit.cls, 14)} ${kit.cls}</span><span class="pill">${ICONS.path(kit.path, 14)} ${kit.path}</span>
      <span class="pill">HP ${Math.round(kit.hp * FWO.CONST.HP_MULT)}</span><span class="pill">ATK ${kit.atk}</span><span class="pill">DEF ${kit.def}</span><span class="pill">SPD ${kit.spd}</span><span class="pill">NP ${kit.np.cost}</span></div>`;
    s += row('talent', 'TALENT', kit.talent.name || '—', kit.talent.desc || '');
    s += row('basic', 'BASIC', kit.basic.name, kit.basic.desc, shapeLabel[tt(kit, 'basic')] + ' · +1 SP');
    if (kit.enh) s += row('enh', 'ENHANCED', kit.enh.name, kit.enh.desc, shapeLabel[kit.enh.target] + ' · +1 SP');
    s += row('skill', 'SKILL', kit.skill.name, kit.skill.desc, shapeLabel[kit.skill.target] + ' · ' + costText(kit, 'skill'));
    s += row('np', 'NP', kit.np.name, kit.np.desc, shapeLabel[kit.np.target] + ' · ' + kit.np.cost + ' energy');
    s += row('passive', 'CLASS', cls.passive, cls.desc);
    s += row('path', 'PATH', kit.path + ' — ' + path.role, path.bonus);
    return s;
  }
  function showModal(html, onClose) {
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal panel">${html}<div style="text-align:right;margin-top:12px"><button class="btn" data-close>Close</button></div></div>`;
    back.addEventListener('click', (e) => { if (e.target === back || e.target.hasAttribute('data-close')) { back.remove(); if (onClose) onClose(); } });
    document.body.appendChild(back);
    return back;
  }
  function tipFor(target, html) {
    target.addEventListener('mouseenter', () => { $tip.innerHTML = html(); $tip.classList.remove('hidden'); });
    target.addEventListener('mousemove', (e) => { $tip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px'; $tip.style.top = e.clientY + 14 + 'px'; });
    target.addEventListener('mouseleave', () => $tip.classList.add('hidden'));
  }

  // ===================================================================== menu
  function menu() {
    leaveBattle();
    $app.innerHTML = `<div class="menu"><div class="menu-inner">
      <h1 class="logo">FATE WAR ORDER</h1>
      <div class="logo-sub">Turn-based 4v4 servant battles · First iteration · 60 servants</div>
      <div class="menu-buttons">
        <button class="btn primary" data-go="cpu">Battle vs CPU</button>
        <button class="btn" data-go="online">Online PvP</button>
        <button class="btn" data-go="roster">Servant Roster</button>
        <button class="btn" data-go="help">How to Play</button>
        <a class="btn" href="gallery.html" style="text-decoration:none;color:inherit">Asset Gallery (icons &amp; animations)</a>
      </div>
      <div class="menu-foot">Servant art is placeholder. Kits are original designs for this game.</div>
    </div></div>`;
    $app.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => {
      const g = b.dataset.go;
      if (g === 'cpu') builder('cpu');
      if (g === 'online') lobby();
      if (g === 'roster') builder('roster');
      if (g === 'help') help();
    });
  }

  function help() {
    $app.innerHTML = `<div class="topbar"><button class="btn ghost" id="back">← Menu</button><h2>How to Play</h2></div>
    <div class="help">
      <h3>Goal</h3><p>Two teams of 4 servants. KO every enemy servant to win. If the battle reaches the end of Cycle ${FWO.CONST.CYCLE_LIMIT}, the team with more total HP% wins.</p>
      <h3>Turn order</h3><p>The bar at the top shows who acts next. Faster servants (higher SPD) act more often. Action Advance moves a servant forward on that bar; Delay pushes it back.</p>
      <h3>Skill Points (SP)</h3><p>Your team shares up to ${FWO.CONST.SP_MAX} SP (diamonds by each row) and starts with ${FWO.CONST.SP_START}. A <b>Basic</b> attack gives +1 SP. Most <b>Skills</b> cost 1 SP; a few cost HP instead.</p>
      <h3>Noble Phantasms</h3><p>Each servant fills an energy bar (the purple bar under HP) by acting and being hit. When it's full and glowing gold, that servant's NP is ready. You can fire it on your turn — or, when the enemy is about to act, you get a short window to fire it first.</p>
      <h3>Enhanced Basics &amp; Talents</h3><p>Every servant has a Talent with its own resource (dots under their card). Many Talents turn the Basic into a stronger <b>Enhanced</b> attack when the resource is full.</p>
      <h3>Targets</h3><p><b>Single</b> hits one enemy. <b>Blast</b> hits one enemy plus its neighbors. <b>Bounce</b> hits random enemies. <b>Taunt</b> forces single-target and Blast attacks onto the taunting servant.</p>
      <h3>Paths</h3><p>${Object.entries(FWO.PATHS).map(([k, v]) => `${ICONS.path(k, 16)} <b>${k}</b> — ${v.role}. ${v.bonus}`).join('<br>')}</p>
      <h3>Reading the battle</h3><p>Every action shows a banner with who used what, the kind (Basic / Enhanced / Skill / NP / Follow-up), and what it does. Hover any status icon for details. Click any servant card for their full kit. The log on the right keeps everything.</p>
    </div>`;
    document.getElementById('back').onclick = menu;
  }

  // ===================================================================== builder
  function builder(mode, onReady) {
    leaveBattle();
    const isRoster = mode === 'roster';
    App.selKey = App.selKey || App.team[0] || FWO.ORDER[0];
    const classes = Object.keys(FWO.CLASSES).filter((c) => FWO.ORDER.some((k) => K[k].cls === c));
    const paths = Object.keys(FWO.PATHS);
    const title = isRoster ? 'Servant Roster' : mode === 'online' ? 'Choose your team' : 'Battle vs CPU — Choose your team';
    $app.innerHTML = `<div class="topbar"><button class="btn ghost" id="back">← ${mode === 'online' ? 'Room' : 'Menu'}</button><h2>${title}</h2></div>
      <div class="builder">
        <div>
          <div class="filters" id="fcls">${classes.map((c) => `<button class="chip" data-cls="${c}">${ICONS.cls(c, 16)} ${c}</button>`).join('')}</div>
          <div class="filters" id="fpath">${paths.map((p) => `<button class="chip" data-path="${p}">${ICONS.path(p, 16)} ${p}</button>`).join('')}
            <input id="q" placeholder="Search…" style="flex:1;min-width:120px" value="${h(App.filters.q)}"></div>
          <div class="grid" id="grid"></div>
        </div>
        <div class="side">
          ${isRoster ? '' : `<div class="panel detail"><div style="display:flex;justify-content:space-between;align-items:center"><b>Your team</b><span class="pill">Order = lineup (Blast neighbors)</span></div>
            <div class="slots" id="slots" style="margin-top:8px"></div>
            ${mode === 'cpu' ? `<div style="display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap">
              <label>CPU <select id="lvl"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label>
              <button class="btn" id="rand">Random team</button>
              <button class="btn primary" id="go" style="flex:1">Battle!</button></div>` : `<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="rand">Random team</button><button class="btn primary" id="go" style="flex:1">Lock in team</button></div>`}
          </div>`}
          <div class="panel detail" id="detail"></div>
        </div>
      </div>`;
    document.getElementById('back').onclick = () => (mode === 'online' ? Online.showRoom() : menu());
    const draw = () => {
      $app.querySelectorAll('#fcls .chip').forEach((c) => c.classList.toggle('on', App.filters.cls === c.dataset.cls));
      $app.querySelectorAll('#fpath .chip').forEach((c) => c.classList.toggle('on', App.filters.path === c.dataset.path));
      const q = App.filters.q.toLowerCase();
      const list = FWO.ORDER.filter((k) => (!App.filters.cls || K[k].cls === App.filters.cls) && (!App.filters.path || K[k].path === App.filters.path) && (!q || K[k].name.toLowerCase().includes(q)));
      document.getElementById('grid').innerHTML = list.map((k) => {
        const i = App.team.indexOf(k);
        return `<button class="gcard ${App.selKey === k ? 'sel' : ''} ${i >= 0 && !isRoster ? 'picked' : ''}" data-k="${k}" data-slot="${i + 1}">${ICONS.token(K[k])}<span class="gico">${ICONS.cls(K[k].cls, 18)}${ICONS.path(K[k].path, 18)}</span><div class="gname">${h(K[k].name)}</div></button>`;
      }).join('');
      document.getElementById('grid').querySelectorAll('.gcard').forEach((b) => {
        b.onclick = () => { App.selKey = b.dataset.k; draw(); };
        b.ondblclick = () => { if (!isRoster) toggle(b.dataset.k); };
      });
      const kit = K[App.selKey];
      const inTeam = App.team.includes(App.selKey);
      document.getElementById('detail').innerHTML = kit ? `<div style="display:flex;gap:10px;align-items:center"><div style="width:64px;border-radius:8px;overflow:hidden">${ICONS.token(kit)}</div><div><div class="pill">No.${kit.no}</div><h3>${h(kit.name)}</h3></div></div>
        ${isRoster ? '' : `<button class="btn ${inTeam ? '' : 'primary'}" id="addrm" style="width:100%;margin:8px 0">${inTeam ? 'Remove from team' : App.team.length >= 4 ? 'Team is full' : 'Add to team'}</button>`}
        ${kitHtml(kit)}` : '';
      const ar = document.getElementById('addrm');
      if (ar) { ar.disabled = !inTeam && App.team.length >= 4; ar.onclick = () => toggle(App.selKey); }
      const slots = document.getElementById('slots');
      if (slots) {
        slots.innerHTML = [0, 1, 2, 3].map((i) => {
          const k = App.team[i];
          if (!k) return `<div class="slot empty">Empty</div>`;
          return `<button class="slot" data-i="${i}"><span class="snum">${i + 1}</span>${ICONS.token(K[k], { uid: 's' + i })}<span class="smove"><span data-mv="-1">◀</span><span data-mv="1">▶</span></span><span class="sname">${h(K[k].name)}</span></button>`;
        }).join('');
        slots.querySelectorAll('.slot[data-i]').forEach((s) => {
          s.onclick = (e) => {
            const i = +s.dataset.i;
            const mv = e.target.dataset.mv;
            if (mv) { const j = i + +mv; if (j >= 0 && j < App.team.length) { const t = App.team[i]; App.team[i] = App.team[j]; App.team[j] = t; } }
            else App.selKey = App.team[i];
            save(); draw();
          };
        });
        const go = document.getElementById('go');
        go.disabled = App.team.length !== 4;
      }
    };
    const save = () => store.set('team', App.team);
    const toggle = (k) => {
      const i = App.team.indexOf(k);
      if (i >= 0) App.team.splice(i, 1); else if (App.team.length < 4) App.team.push(k);
      save(); draw();
    };
    $app.querySelectorAll('#fcls .chip').forEach((c) => c.onclick = () => { App.filters.cls = App.filters.cls === c.dataset.cls ? null : c.dataset.cls; draw(); });
    $app.querySelectorAll('#fpath .chip').forEach((c) => c.onclick = () => { App.filters.path = App.filters.path === c.dataset.path ? null : c.dataset.path; draw(); });
    document.getElementById('q').oninput = (e) => { App.filters.q = e.target.value; draw(); };
    const rb = document.getElementById('rand');
    if (rb) rb.onclick = () => { App.team = FWO.AI.randomTeam(Math.random); save(); draw(); };
    const lvl = document.getElementById('lvl');
    if (lvl) { lvl.value = App.level; lvl.onchange = () => { App.level = lvl.value; store.set('level', App.level); }; }
    const go = document.getElementById('go');
    if (go) go.onclick = () => {
      if (App.team.length !== 4) return;
      if (mode === 'cpu') startCPU();
      else if (onReady) onReady(App.team.slice());
    };
    draw();
  }

  // ===================================================================== battle view
  let B = null; // current battle controller

  function leaveBattle() {
    if (B && B.timer) clearTimeout(B.timer);
    B = null;
    document.onkeydown = null;
  }

  function startCPU() {
    const cpuTeam = FWO.AI.randomTeam(Math.random);
    const S = FWO.newBattle({ teams: [App.team.slice(), cpuTeam], seed: (Math.random() * 1e9) | 0, names: ['You', 'CPU (' + App.level + ')'], cpu: [false, true] });
    const events = FWO.drainEvents(S);
    B = { mode: 'cpu', S, mySide: 0, view: FWO.view(S), busy: false, sel: null, log: [] };
    renderBattle();
    play(events, FWO.view(S));
  }

  function battleSkeleton() {
    $app.innerHTML = `<div class="battle" id="battle">
      <div class="bt-top">
        <button class="btn ghost" id="quit" title="Leave">✕</button>
        <span class="tl-label">NEXT</span><div class="timeline" id="timeline"></div>
        <span class="cycle" id="cycle"></span>
        <button class="btn speedbtn" id="speed" title="Animation speed">${App.speed}×</button>
        <button class="btn speedbtn" id="npshort" title="Short NP cut-ins">${App.shortNP ? 'NP: short' : 'NP: full'}</button>
        <button class="btn speedbtn" id="logbtn" title="Battle log">Log</button>
      </div>
      <div class="field" id="field">
        <div><div class="row enemy" id="row1"></div><div class="rowlabel" id="lab1"></div></div>
        <div class="center" id="center"><div class="prompt" id="prompt"></div></div>
        <div><div class="rowlabel" id="lab0"></div><div class="row ally" id="row0"></div></div>
        <div class="fxlayer" id="fxlayer"></div>
      </div>
      <aside class="logpanel" id="log"><h4>Battle log</h4><div id="loglist"></div></aside>
      <div class="controls" id="controls"></div>
    </div>`;
    FX.layer = document.getElementById('fxlayer');
    document.getElementById('quit').onclick = () => {
      if (B && B.mode === 'online') Online.leaveBattle(); else menu();
    };
    document.getElementById('speed').onclick = (e) => {
      App.speed = App.speed >= 3 ? 1 : App.speed + 1; FX.speed = App.speed; store.set('speed', App.speed); e.target.textContent = App.speed + '×';
    };
    document.getElementById('npshort').onclick = (e) => {
      App.shortNP = !App.shortNP; FX.short = App.shortNP; store.set('shortNP', App.shortNP); e.target.textContent = App.shortNP ? 'NP: short' : 'NP: full';
    };
    document.getElementById('logbtn').onclick = () => document.getElementById('battle').classList.toggle('showlog');
    document.onkeydown = (e) => { if (e.key === 'Escape' && B && B.sel) { B.sel = null; renderControls(); } };
  }

  // the "mirror" is the client-side picture of units, updated event by event during playback
  function renderBattle() {
    battleSkeleton();
    B.mirror = {};
    for (const u of B.view.units) B.mirror[u.id] = JSON.parse(JSON.stringify(u));
    B.sides = B.view.sides.map((s) => Object.assign({}, s));
    drawRows();
    drawTimeline(B.view);
    renderControls();
  }

  const rowSide = (side) => (side === B.mySide ? 0 : 1);
  function unitEl(id) { return document.querySelector(`.ucard[data-id="${id}"]`); }
  function kitOfSnap(u) {
    if (!u.summon) return K[u.key];
    const owner = Object.values(B.mirror).find((x) => x.id === u.ownerId);
    const ok = owner ? K[owner.key] : null;
    const sp = ok && ok.summons ? ok.summons[u.key] : null;
    return { key: u.key + u.id, name: u.name, cls: 'Summon', path: owner ? owner.path : 'Legend', fx: { color: (ok && ok.fx.color) || '#45d6c2' }, no: null, summonSpec: sp };
  }

  function cardHtml(u) {
    const kit = kitOfSnap(u);
    return `<div class="ucard ${u.summon ? 'summon' : ''}" data-id="${u.id}" data-side="${u.side}">
      <div class="tokwrap">${ICONS.token(kit, { uid: 'u' + u.id })}<div class="cornerbadge">${u.summon ? '' : ICONS.cls(u.cls, 20) + ICONS.path(u.path, 20)}</div><div class="npbadge hidden">NP READY</div></div>
      <div class="uname">${h(u.name)}</div>
      <div class="bar"><div class="ghost"></div><div class="fill"></div><div class="shield"></div><div class="txt"></div></div>
      ${u.summon ? '' : '<div class="ebar"><div class="fill"></div><div class="txt"></div></div>'}
      <div class="resline"></div>
      <div class="stline"></div>
    </div>`;
  }

  function drawRows() {
    for (const r of [0, 1]) {
      const side = r === 0 ? B.mySide : 1 - B.mySide;
      const units = Object.values(B.mirror).filter((u) => u.side === side && (u.alive || !u.summon)).sort((a, b) => a.slot - b.slot);
      const row = document.getElementById('row' + r);
      row.innerHTML = units.map(cardHtml).join('');
      row.querySelectorAll('.ucard').forEach((c) => {
        updateCard(+c.dataset.id);
        c.addEventListener('click', () => onCardClick(+c.dataset.id));
        c.addEventListener('mouseenter', () => onCardHover(+c.dataset.id, true));
        c.addEventListener('mouseleave', () => onCardHover(+c.dataset.id, false));
      });
    }
    drawSP();
  }
  function drawSP(bumpSide) {
    for (const r of [0, 1]) {
      const side = r === 0 ? B.mySide : 1 - B.mySide;
      const sd = B.sides[side];
      const lab = document.getElementById('lab' + r);
      if (!lab) continue;
      let pips = '';
      for (let i = 0; i < FWO.CONST.SP_MAX; i++) pips += `<i class="${i < sd.sp ? 'on' : ''}"></i>`;
      lab.innerHTML = `<b style="color:${r === 0 ? 'var(--ally)' : 'var(--enemy)'}">${h(sd.name)}</b><span class="sp ${bumpSide === side ? 'bump' : ''}" title="Skill Points">${pips}</span><span>${sd.sp}/${FWO.CONST.SP_MAX} SP</span>`;
    }
  }

  function updateCard(id) {
    const u = B.mirror[id];
    const c = unitEl(id);
    if (!u || !c) return;
    const hp = Math.max(0, u.hp) / u.maxHp;
    c.querySelector('.bar .fill').style.width = hp * 100 + '%';
    c.querySelector('.bar .ghost').style.width = hp * 100 + '%';
    const sh = (u.statuses.find((s) => s.key === 'shield') || {}).value || 0;
    c.querySelector('.bar .shield').style.width = Math.min(100, (sh / u.maxHp) * 100) + '%';
    c.querySelector('.bar .txt').textContent = `${Math.max(0, Math.round(u.hp)).toLocaleString()} / ${u.maxHp.toLocaleString()}${sh ? '  +' + Math.round(sh) + ' 🛡' : ''}`;
    c.classList.toggle('low', hp < 0.35);
    c.classList.toggle('dead', !u.alive);
    const eb = c.querySelector('.ebar');
    if (eb) {
      const e = u.energy / u.maxEnergy;
      eb.querySelector('.fill').style.width = Math.min(100, e * 100) + '%';
      eb.classList.toggle('full', e >= 1 && u.alive);
      eb.title = `Energy ${Math.floor(u.energy)}/${u.maxEnergy}`;
      eb.querySelector('.txt').textContent = !u.alive ? '' : e >= 1 ? 'NP READY' : 'NP ' + Math.floor(e * 100) + '%';
      c.classList.toggle('npready', e >= 1 && u.alive);
      c.querySelector('.npbadge').classList.toggle('hidden', !(e >= 1 && u.alive));
    }
    // resources
    const kit = K[u.key];
    const rl = c.querySelector('.resline');
    if (kit && kit.res && kit.res.length) {
      rl.innerHTML = kit.res.filter((r) => !r.hidden).map((r) => {
        const v = u.res[r.key] || 0;
        if (r.meter || r.max > 8) return `<span title="${h(r.label)}">${h(r.label)}</span><span class="rmeter" title="${h(r.label)}: ${v}"><span style="width:${(v / r.max) * 100}%"></span></span>`;
        let p = '';
        for (let i = 0; i < r.max; i++) p += `<i class="pip ${i < v ? 'on' : ''}"></i>`;
        return `<span title="${h(r.label)} ${v}/${r.max}" style="display:inline-flex;gap:3px;align-items:center">${p}<span style="margin-left:3px">${h(r.label)}</span></span>`;
      }).join('');
    } else rl.innerHTML = '';
    // statuses (shield shown in bar)
    const sl = c.querySelector('.stline');
    sl.innerHTML = u.statuses.filter((s) => s.key !== 'shield').map((s, i) => `<span class="st" data-i="${i}">${ICONS.status(s.key, s.kind, 20)}${s.stacks > 1 ? `<b>${s.stacks}</b>` : ''}${s.dur != null ? `<i>${s.dur}</i>` : ''}</span>`).join('');
    const list = u.statuses.filter((s) => s.key !== 'shield');
    sl.querySelectorAll('.st').forEach((el) => {
      const s = list[+el.dataset.i];
      tipFor(el, () => {
        const def = FWO.STATUS[s.key] || {};
        return `<b>${h(s.name)}${s.txt ? ' · ' + h(s.txt) : ''}</b>${h(def.desc || '')}<br><span style="color:var(--dim)">${s.kind === 'debuff' ? 'Debuff' : s.kind === 'buff' ? 'Buff' : 'Mark'}${s.stacks > 1 ? ' · ' + s.stacks + ' stacks' : ''}${s.dur != null ? ' · ' + s.dur + ' turn' + (s.dur > 1 ? 's' : '') + ' left' : ' · lasts until removed'}</span>`;
      });
    });
  }

  function drawTimeline(view) {
    const tl = document.getElementById('timeline');
    if (!tl) return;
    const ids = view.timeline.filter((id) => B.mirror[id] && B.mirror[id].alive).slice(0, 9);
    tl.innerHTML = ids.map((id, i) => {
      const u = B.mirror[id];
      return `<div class="tl-item ${u.side === B.mySide ? '' : 'enemy'} ${i === 0 && view.actor === id ? 'now' : ''}" title="${h(u.name)}">${ICONS.token(kitOfSnap(u), { uid: 'tl' + i })}</div>`;
    }).join('');
    document.getElementById('cycle').textContent = `Cycle ${view.cycle}/${view.cycleLimit}`;
    document.querySelectorAll('.ucard.actor').forEach((c) => c.classList.remove('actor'));
    if (view.actor != null && unitEl(view.actor)) unitEl(view.actor).classList.add('actor');
  }

  // --------------------------------------------------------------------- banner & log
  // ---- action card: header (who / kind / move) + live list of effects on each servant
  function newCard(u, kindKey, title, desc) {
    const center = document.getElementById('center');
    if (!center || !u) return null;
    center.querySelectorAll('.actcard').forEach((c) => c.remove());
    const prompt = document.getElementById('prompt');
    if (prompt) prompt.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'actcard ' + (u.side === B.mySide ? 'ally' : 'enemy');
    card.style.borderLeftColor = kindColor[kindKey] || 'var(--line)';
    card.innerHTML = `<div class="ac-head"><div class="ab-tok">${ICONS.token(kitOfSnap(u), { uid: 'ab' })}</div><div style="min-width:0"><div class="ab-who">${h(u.name)} · ${u.side === B.mySide ? 'your team' : 'enemy'}</div>
      <div>${kindLabel[kindKey] ? `<span class="ab-kind" style="background:${kindColor[kindKey]}">${kindLabel[kindKey]}</span>` : ''}<span class="ab-name">${h(title)}</span></div>
      ${desc ? `<div class="ab-desc">${h(desc)}</div>` : ''}</div><div class="ac-tag"></div></div><div class="effs"></div>`;
    center.appendChild(card);
    B.card = { el: card, rows: {} };
    return card;
  }
  function showBanner(ev) { newCard(B.mirror[ev.unit], ev.kind, ev.name, ev.desc); }
  function hideBanner() {
    if (B && B.card) { B.card.el.classList.add('last'); const t = B.card.el.querySelector('.ac-tag'); if (t) t.textContent = 'Last action'; }
  }
  function ensureCard(unitId) {
    if (B.card && B.card.el.isConnected) return true;
    const u = B.mirror[unitId];
    if (!u) return false;
    newCard(u, null, 'Start of turn', 'Effects that trigger as this servant\'s turn begins.');
    return true;
  }
  // effect rows keyed by unit; numbers aggregate (e.g. multi-hit damage)
  function effRow(key, label, side) {
    if (!B.card) return null;
    let r = B.card.rows[key];
    if (!r) {
      const el = document.createElement('div');
      el.className = 'eff-row';
      el.innerHTML = `<span class="eff-who ${side === B.mySide ? 'ally' : 'enemy'}">${h(label)}</span>`;
      B.card.el.querySelector('.effs').appendChild(el);
      r = B.card.rows[key] = { el, agg: {} };
    }
    return r;
  }
  function chip(unitId, aggKey, cls, html, update) {
    const u = B.mirror[unitId];
    if (!u || !ensureCard(unitId)) return;
    const r = effRow('u' + unitId, u.name, u.side);
    if (aggKey && r.agg[aggKey]) { update(r.agg[aggKey]); return; }
    const c = document.createElement('span');
    c.className = 'chip2 ' + cls;
    c.innerHTML = html;
    r.el.appendChild(c);
    if (aggKey) { r.agg[aggKey] = { el: c, n: 0, total: 0, crit: false }; if (update) update(r.agg[aggKey]); }
  }
  function sideChip(side, delta, value) {
    if (!B.card) return;
    const r = effRow('sp' + side, (side === B.mySide ? 'Your' : 'Enemy') + ' team', side);
    const a = r.agg.sp || (r.agg.sp = (() => { const c = document.createElement('span'); c.className = 'chip2 sp'; r.el.appendChild(c); return { el: c, d: 0 }; })());
    a.d += delta;
    a.el.textContent = `${a.d > 0 ? '+' : ''}${a.d} SP → ${value}/${FWO.CONST.SP_MAX}`;
  }
  function glow(unitId, cls) {
    const el = unitEl(unitId);
    if (!el) return;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 900 / FX.speed);
  }

  function logTurn(text) { const l = document.getElementById('loglist'); if (!l) return; l.insertAdjacentHTML('afterbegin', `<div class="log-turn">${h(text)}</div>`); }
  let curLog = null;
  function logAction(ev) {
    const l = document.getElementById('loglist');
    const u = B.mirror[ev.unit];
    if (!l || !u) return;
    const d = document.createElement('div');
    d.className = 'log-act ' + (u.side === B.mySide ? 'ally' : 'enemy');
    d.style.borderLeftColor = kindColor[ev.kind];
    d.innerHTML = `<div class="la-h">${h(u.name)} — <span style="color:${kindColor[ev.kind]}">${kindLabel[ev.kind]}</span> ${h(ev.name)}</div>`;
    l.prepend(d);
    curLog = d;
  }
  function logLine(text) {
    if (!curLog) { const l = document.getElementById('loglist'); if (!l) return; curLog = document.createElement('div'); curLog.className = 'log-act'; l.prepend(curLog); }
    curLog.insertAdjacentHTML('beforeend', `<div class="la-l">${text}</div>`);
  }
  const nm = (id) => (B.mirror[id] ? h(B.mirror[id].name) : '?');

  // --------------------------------------------------------------------- playback
  async function play(events, view) {
    B.busy = true;
    B.sel = null;
    renderControls();
    const sleep = FX.wait;
    for (let i = 0; i < events.length; i++) {
      if (!B) return;
      const ev = events[i];
      const u = ev.unit != null ? B.mirror[ev.unit] : null;
      switch (ev.t) {
        case 'turn':
          logTurn(`Cycle ${ev.cycle} · ${u ? u.name : ''}'s turn`);
          hideBanner(); B.card = null;
          document.querySelectorAll('.ucard.actor').forEach((c) => c.classList.remove('actor'));
          if (unitEl(ev.unit)) unitEl(ev.unit).classList.add('actor');
          break;
        case 'action': {
          if (B.pendingRead) { await sleep(650); B.pendingRead = false; }
          showBanner(ev);
          logAction(ev);
          // gather the targets this action touches
          const tgts = [];
          let hits = 0;
          for (let j = i + 1; j < events.length; j++) {
            const e2 = events[j];
            if (e2.t === 'action' || e2.t === 'turn') break;
            if (e2.t === 'hit' && !e2.self && !e2.dot && e2.unit !== ev.unit) { hits++; if (!tgts.includes(e2.unit)) tgts.push(e2.unit); }
            if (e2.t === 'targets') (e2.all || [e2.main].concat(e2.adj || [])).forEach((x) => { if (x != null && !tgts.includes(x)) tgts.push(x); });
          }
          if (ev.target != null && !tgts.includes(ev.target)) tgts.unshift(ev.target);
          const kit = u && (K[u.key] || null);
          const color = (kit && kit.fx.color) || (u && u.summon ? kitOfSnap(u).fx.color : '#fff');
          let style = ev.fx || (kit && kit.fx[ev.kind === 'enh' ? 'enh' : ev.kind]) || null;
          if (ev.kind === 'followup') style = ev.fx || 'bounce';
          if (!style && ev.kind === 'enh') style = kit && kit.fx.basic;
          const src = unitEl(ev.unit);
          const foeSide = u ? 1 - u.side : 1;
          const ctx = {
            src, color, kind: ev.kind, hits,
            targets: tgts.map(unitEl).filter(Boolean),
            foes: Object.values(B.mirror).filter((x) => x.side === foeSide && x.alive && !x.untargetable).map((x) => unitEl(x.id)).filter(Boolean),
            allies: Object.values(B.mirror).filter((x) => u && x.side === u.side && x.alive).map((x) => unitEl(x.id)).filter(Boolean),
            foeRow: document.getElementById('row' + rowSide(foeSide)),
          };
          if (ctx.foes.length && !ctx.targets.length && ['all', 'bounce'].includes(ev.ttype)) ctx.targets = ctx.foes;
          await sleep(ev.kind === 'np' ? 200 : 380);
          if (ev.kind === 'np') { await FX.npBanner(ev.name, u ? u.name : '', color, u && u.side !== B.mySide ? 1 : 0); }
          await FX.play(style || 'slash', ctx);
          B.pendingRead = true;
          break;
        }
        case 'targets': break;
        case 'hit': {
          if (!u) break;
          const el = unitEl(ev.unit);
          if (ev.blocked) {
            FX.float(el, ev.blocked === 'evade' ? 'EVADE' : 'BLOCKED', 'info');
            chip(ev.unit, null, 'info', ev.blocked === 'evade' ? 'Evaded' : 'Invincible blocked a hit');
            logLine(`${nm(ev.unit)}: ${ev.blocked === 'evade' ? 'evaded (Mind\'s Eye)' : 'Invincible blocked the hit'}`);
            await sleep(240);
            break;
          }
          const sh = u.statuses.find((s) => s.key === 'shield');
          if (sh && ev.absorbed) { sh.value -= ev.absorbed; if (sh.value <= 0) u.statuses.splice(u.statuses.indexOf(sh), 1); }
          if (ev.hp != null) u.hp = ev.hp;
          updateCard(ev.unit);
          const cls = ev.self ? 'dot' : ev.dot ? 'dot' : ev.crit ? 'crit' : 'dmg';
          const shown = ev.dmg - (ev.absorbed || 0);
          if (ev.absorbed) FX.float(el, `-${ev.absorbed} shield`, 'shieldtxt');
          if (shown > 0 || !ev.absorbed) FX.float(el, (ev.crit ? 'CRIT ' : '') + (ev.tag && ev.dot ? h(ev.tag) + ' ' : '') + shown.toLocaleString(), cls);
          if (!ev.dot && !ev.self) FX.P.shake(el, ev.crit);
          glow(ev.unit, 'hit-glow');
          chip(ev.unit, ev.self ? 'self' : ev.dot ? 'dot' + (ev.tag || '') : 'dmg', ev.crit ? 'crit' : 'dmg', '', (a) => {
            a.n++; a.total += ev.dmg; a.crit = a.crit || ev.crit;
            if (a.crit) a.el.className = 'chip2 crit';
            a.el.textContent = ev.self ? `−${a.total.toLocaleString()} HP (cost)` : `${ev.dot ? (ev.tag || 'DoT') + ' ' : ''}−${a.total.toLocaleString()}${a.n > 1 ? ` (${a.n} hits)` : ''}${a.crit ? ' CRIT' : ''}`;
          });
          if (ev.absorbed) chip(ev.unit, 'abs', 'shield', '', (a) => { a.total += ev.absorbed; a.el.textContent = `Shield absorbed ${a.total.toLocaleString()}`; });
          logLine(`${ev.self ? nm(ev.unit) + ' pays' : nm(ev.unit) + (ev.dot ? ' takes ' + (ev.tag || 'damage') : ' takes')} <b>${ev.dmg.toLocaleString()}</b>${ev.crit ? ' (crit)' : ''}${ev.absorbed ? ` (${ev.absorbed} absorbed)` : ''}${ev.self ? ' HP' : ''}`);
          await sleep(ev.dot ? 320 : 150);
          break;
        }
        case 'heal': {
          if (!u) break;
          if (ev.blocked) { chip(ev.unit, null, 'debuff', 'Heal blocked'); FX.float(unitEl(ev.unit), 'HEAL BLOCKED', 'debuff'); logLine(`${nm(ev.unit)}: heal blocked`); break; }
          if (ev.hp != null) u.hp = ev.hp;
          updateCard(ev.unit);
          if (ev.amt > 0) { glow(ev.unit, 'buff-glow'); chip(ev.unit, 'heal', 'heal', '', (a) => { a.total += ev.amt; a.el.textContent = `+${a.total.toLocaleString()} HP`; }); FX.float(unitEl(ev.unit), '+' + ev.amt.toLocaleString(), 'heal'); logLine(`${nm(ev.unit)} heals <b>${ev.amt}</b>`); }
          await sleep(120);
          break;
        }
        case 'status': {
          if (!u) break;
          const el = unitEl(ev.unit);
          if (ev.op === 'add') {
            let s = u.statuses.find((x) => x.key === ev.key && (x.name === ev.name || ev.key === 'shield' || ev.key === 'invincible' || x.stacks != null));
            if (s && !['shield', 'invincible'].includes(ev.key) && s.name !== ev.name) s = null;
            if (s) Object.assign(s, { stacks: ev.stacks, dur: ev.dur, value: ev.value, kind: ev.kind, name: ev.name });
            else u.statuses.push({ key: ev.key, name: ev.name, kind: ev.kind, stacks: ev.stacks, dur: ev.dur, value: ev.value });
            updateCard(ev.unit);
            const dtxt = ev.dur != null ? ` · ${ev.dur}t` : '';
            if (ev.key === 'shield') { FX.P.bubble(el, '#8fd8ff'); FX.float(el, `Shield ${ev.value}`, 'shieldtxt'); chip(ev.unit, null, 'shield', `${ICONS.status('shield', 'buff', 14)} Shield ${ev.value}${dtxt}`); }
            else {
              FX.float(el, (ev.txt || ev.name) + (ev.stacks > 1 ? ' ×' + ev.stacks : '') + (ev.kind === 'buff' ? ' ▲' : ev.kind === 'debuff' ? ' ▼' : ''), ev.kind === 'debuff' ? 'debuff' : 'buff');
              chip(ev.unit, 'st_' + ev.key + ev.name, ev.kind === 'debuff' ? 'debuff' : 'buff', '', (a) => { a.el.innerHTML = `${ICONS.status(ev.key, ev.kind, 14)} ${h(ev.name)}${ev.txt ? ' ' + h(ev.txt) : ''}${ev.stacks > 1 ? ' ×' + ev.stacks : ''}${dtxt}`; });
            }
            glow(ev.unit, ev.kind === 'debuff' ? 'hit-glow' : 'buff-glow');
            logLine(`${nm(ev.unit)} ${ev.kind === 'debuff' ? 'suffers' : 'gains'} ${h(ev.name)}${ev.stacks > 1 ? ' ×' + ev.stacks : ''}${ev.key === 'shield' ? ' (' + ev.value + ')' : ''}${ev.dur != null ? ' · ' + ev.dur + 't' : ''}`);
            await sleep(110);
          } else if (ev.op === 'remove') {
            const idx = u.statuses.findIndex((x) => x.key === ev.key && x.name === ev.name);
            const idx2 = idx >= 0 ? idx : u.statuses.findIndex((x) => x.key === ev.key);
            if (idx2 >= 0) u.statuses.splice(idx2, 1);
            updateCard(ev.unit);
            if (ev.reason === 'cleanse') { chip(ev.unit, null, 'buff', 'Cleansed ' + h(ev.name)); FX.float(unitEl(ev.unit), 'Cleansed ' + ev.name, 'buff'); logLine(`${nm(ev.unit)}: ${h(ev.name)} cleansed`); }
            if (ev.reason === 'dispel') { chip(ev.unit, null, 'debuff', 'Lost ' + h(ev.name)); FX.float(unitEl(ev.unit), 'Lost ' + ev.name, 'debuff'); logLine(`${nm(ev.unit)}: ${h(ev.name)} removed`); }
            if (ev.reason === 'broken') chip(ev.unit, null, 'shield', 'Shield broken');
            if (ev.reason === 'broken') logLine(`${nm(ev.unit)}: shield broken`);
          } else if (ev.op === 'tick') {
            const s = u.statuses.find((x) => x.key === ev.key && x.name === ev.name);
            if (s) { s.dur = ev.dur; s.stacks = ev.stacks; }
            updateCard(ev.unit);
          } else if (ev.op === 'resist') {
            FX.float(unitEl(ev.unit), ev.reason === 'immune' ? 'IMMUNE' : 'RESIST', 'resist');
            chip(ev.unit, null, 'info', (ev.reason === 'immune' ? 'Immune to ' : 'Resisted ') + h(ev.name));
            logLine(`${nm(ev.unit)} resisted ${h(ev.name)}`);
            await sleep(120);
          }
          break;
        }
        case 'energy':
          if (u) {
            u.energy = ev.value; updateCard(ev.unit);
            if (ev.delta && B.card) chip(ev.unit, 'np', 'np', '', (a) => { a.total += ev.delta; a.el.textContent = a.total < 0 && ev.value === 0 ? 'NP used' : `${a.total > 0 ? '+' : ''}${Math.round(a.total)} NP`; });
          }
          break;
        case 'sp':
          B.sides[ev.side].sp = ev.value;
          drawSP(ev.side);
          sideChip(ev.side, ev.delta, ev.value);
          break;
        case 'res':
          if (u) {
            u.res[ev.key] = ev.value; updateCard(ev.unit);
            const rd = (K[u.key] && K[u.key].res || []).find((r) => r.key === ev.key);
            if (rd && !rd.hidden && B.card) chip(ev.unit, 'res_' + ev.key, 'res', '', (a) => { a.el.textContent = `${rd.label} ${ev.value}${rd.meter || rd.max > 8 ? '' : '/' + rd.max}`; });
          }
          break;
        case 'advance':
        case 'delay':
          if (u) { chip(ev.unit, null, 'move', (ev.t === 'advance' ? '⏩ Advance ' : '⏪ Delay ') + Math.round(ev.pct * 100) + '%'); FX.float(unitEl(ev.unit), (ev.t === 'advance' ? 'Advance ' : 'Delay ') + Math.round(ev.pct * 100) + '%', ev.t === 'advance' ? 'buff' : 'debuff'); logLine(`${nm(ev.unit)} ${ev.t === 'advance' ? 'advanced' : 'delayed'} ${Math.round(ev.pct * 100)}%`); await sleep(100); }
          break;
        case 'extra':
          if (u) { chip(ev.unit, null, 'move', 'Extra turn!'); FX.float(unitEl(ev.unit), 'EXTRA TURN!', 'big'); logLine(`${nm(ev.unit)} gets an extra turn`); await sleep(300); }
          break;
        case 'ko':
          if (u) {
            u.alive = false; u.hp = 0; u.statuses = [];
            updateCard(ev.unit);
            if (!ev.vanish) FX.float(unitEl(ev.unit), 'KO', 'big');
            if (B.card) chip(ev.unit, null, 'ko', ev.vanish ? 'Leaves' : 'KO');
            logLine(`${nm(ev.unit)} ${ev.vanish ? 'leaves the field' : 'is defeated'}`);
            if (u.summon) { const el = unitEl(ev.unit); if (el) setTimeout(() => el.remove(), 500); }
            await sleep(350);
          }
          break;
        case 'revive':
          if (u) { chip(ev.unit, null, 'heal', h(ev.name) + ' — revived'); u.hp = ev.hp; updateCard(ev.unit); FX.P.aura(unitEl(ev.unit), '#fff1a8'); FX.float(unitEl(ev.unit), h(ev.name) + '!', 'big'); logLine(`${nm(ev.unit)} survives — ${h(ev.name)}`); await sleep(500); }
          break;
        case 'summon': {
          B.mirror[ev.unit] = ev.snap;
          const row = document.getElementById('row' + rowSide(ev.snap.side));
          if (row) {
            row.insertAdjacentHTML('beforeend', cardHtml(ev.snap));
            const c = unitEl(ev.unit);
            c.addEventListener('click', () => onCardClick(ev.unit));
            updateCard(ev.unit);
            FX.P.ringFloor(c, '#45d6c2', { size: 1.6 });
          }
          logLine(`${h(ev.snap.name)} joins the battle`);
          chip(ev.unit, null, 'buff', 'Summoned');
          await sleep(250);
          break;
        }
        case 'fx': {
          const el = ev.unit != null ? unitEl(ev.unit) : null;
          if (ev.fx === 'evade') FX.float(el, 'MIND\'S EYE', 'info');
          else if (ev.fx === 'poison') FX.P.impact(el, '#b06bff', { size: 70 });
          else if (ev.fx === 'burn') FX.P.impact(el, '#ff8a3d', { size: 70 });
          else if (ev.fx === 'bomb') { FX.P.impact(el, '#ff7a3d', { size: 140 }); FX.P.shake(el, true); }
          else if (ev.fx === 'script') FX.P.shape(el, 'page', '#e6c88a');
          else if (ev.fx === 'guard') { FX.P.bubble(el, '#d8e4ff'); FX.float(el, 'GUARD', 'info'); }
          else if (ev.fx === 'steal') FX.float(el, 'STOLEN!', 'info');
          else if (ev.fx === 'copy') FX.float(el, 'COPIED!', 'info');
          else if (ev.fx === 'field') FX.P.field(document.getElementById('row' + rowSide(ev.side)), ev.color || '#888');
          await sleep(160);
          break;
        }
        case 'over': B.over = ev; break;
        default: break;
      }
    }
    await sleep(B.pendingRead ? 700 : 250);
    B.pendingRead = false;
    hideBanner();
    if (!B) return;
    // sync to authority
    B.view = view;
    for (const u of view.units) B.mirror[u.id] = JSON.parse(JSON.stringify(u));
    B.sides = view.sides.map((s) => Object.assign({}, s));
    drawRows();
    drawTimeline(view);
    B.busy = false;
    if (view.over) return showResults(view.over);
    renderControls();
    if (B.mode === 'cpu') maybeCPU();
  }

  // --------------------------------------------------------------------- input
  function myDecision() { return B && !B.busy && B.view.phase && B.view.phase.side === B.mySide && !B.view.over; }

  function renderControls() {
    const box = document.getElementById('controls');
    const prompt = document.getElementById('prompt');
    if (!box || !B) return;
    clearTargeting();
    const v = B.view;
    const ph = v.phase;
    if (B.busy) { box.innerHTML = `<div class="waiting">Resolving<span class="dots"></span></div>`; prompt.innerHTML = ''; return; }
    if (!ph || v.over) { box.innerHTML = ''; prompt.innerHTML = ''; return; }
    if (ph.side !== B.mySide) {
      const actor = B.mirror[ph.actor];
      box.innerHTML = `<div class="waiting">${ph.type === 'window' ? 'Opponent may fire a Noble Phantasm' : `${actor ? h(actor.name) : 'Opponent'} is choosing`}<span class="dots"></span></div>`;
      prompt.innerHTML = '';
      return;
    }
    // compute options from the authoritative view: client calls the shared rules on a local state (cpu) or uses server-sent opts (online)
    const opts = B.mode === 'cpu' ? FWO.options(B.S, B.mySide) : B.opts;
    if (!opts) { box.innerHTML = ''; return; }
    B.opts = opts;
    if (ph.type === 'window') {
      const actor = B.mirror[ph.actor];
      prompt.innerHTML = '';
      box.innerHTML = `<div class="ctl-who"><div><div class="nm">Response window</div><div class="st2"><b>${h(actor ? actor.name : 'The enemy')}</b> is about to act</div></div></div>
        <div><div class="windowbar">${opts.nps.map((n) => npBtn(n)).join('')}<button class="btn" id="pass">Continue ▶</button></div><div class="ctl-info" id="info" style="margin-top:8px">Fire now to strike before the enemy acts, or Continue to save it.</div></div>`;
      wireNP(box);
      document.getElementById('pass').onclick = () => send({ type: 'pass' });
      return;
    }
    const actor = B.mirror[ph.actor];
    const kit = K[actor.key];
    const bk = opts.basic.kind;
    const sk = opts.skill;
    const skillCostLbl = typeof sk.cost === 'number' ? `${sk.cost} SP` : `${Math.round(sk.cost.hp * 100)}% HP`;
    prompt.innerHTML = document.querySelector('#center .actcard') ? '' : `<b>${h(actor.name)}</b>'s turn — choose an action`;
    box.innerHTML = `<div class="ctl-who"><div class="tok">${ICONS.token(kit, { uid: 'ctl' })}</div><div><div class="st2" style="color:var(--gold)">YOUR TURN</div><div class="nm">${h(actor.name)}</div><div class="st2">${ICONS.cls(kit.cls, 14)} ${kit.cls} · ${ICONS.path(kit.path, 14)} ${kit.path}</div><div class="st2">Talent: ${h(kit.talent.name || '')}</div></div></div>
      <div>
        <div class="ctl-actions">
          <button class="abtn ${bk === 'enh' ? 'enh' : 'basic'}" data-a="basic"><div class="t">${bk === 'enh' ? 'ENHANCED BASIC' : 'BASIC'}</div><div class="n">${h(kit[bk].name)}</div><div class="c" style="color:var(--sp)">+1 SP</div></button>
          <button class="abtn skill" data-a="skill" ${sk.ok ? '' : 'disabled'} title="${sk.blocked ? h(sk.blocked) : ''}"><div class="t">SKILL</div><div class="n">${h(kit.skill.name)}</div><div class="c" style="color:${typeof sk.cost === 'number' ? 'var(--sp)' : '#ff8a98'}">${skillCostLbl}</div></button>
          ${opts.nps.map((n) => npBtn(n)).join('')}
        </div>
        <div class="ctl-info" id="info" style="margin-top:8px"></div>
      </div>`;
    box.querySelectorAll('.abtn[data-a]').forEach((b) => {
      b.onmouseenter = () => describe(b.dataset.a);
      b.onclick = () => select({ type: b.dataset.a });
    });
    wireNP(box);
    describe(B.sel ? B.sel.type : 'basic');
    if (B.sel) applyTargeting();
  }

  function npBtn(n) {
    const u = B.mirror[n.unit];
    const kit = K[u.key];
    return `<button class="abtn np ready" data-np="${n.unit}"><div class="t">NOBLE PHANTASM</div><div class="n">${h(kit.np.name)}</div><div class="c" style="color:var(--np)">${h(u.name.split(' ')[0])}</div></button>`;
  }
  function wireNP(box) {
    box.querySelectorAll('.abtn[data-np]').forEach((b) => {
      b.onmouseenter = () => describe('np', +b.dataset.np);
      b.onclick = () => select({ type: 'np', unit: +b.dataset.np });
    });
  }

  function optFor(sel) {
    if (sel.type === 'basic') return B.opts.basic;
    if (sel.type === 'skill') return B.opts.skill;
    return B.opts.nps.find((n) => n.unit === sel.unit);
  }
  function describe(type, npUnit) {
    const info = document.getElementById('info');
    if (!info || !B.opts) return;
    let u, def, kind, o;
    if (type === 'np') {
      u = B.mirror[npUnit != null ? npUnit : (B.sel && B.sel.unit)];
      if (!u) return;
      def = K[u.key].np; kind = 'np'; o = B.opts.nps.find((n) => n.unit === u.id);
    } else {
      u = B.mirror[B.view.phase.actor];
      if (!u || !B.opts.basic) return;
      kind = type === 'basic' ? B.opts.basic.kind : 'skill';
      def = K[u.key][kind]; o = type === 'basic' ? B.opts.basic : B.opts.skill;
    }
    const sel = B.sel && (B.sel.type === type) && (type !== 'np' || B.sel.unit === (npUnit != null ? npUnit : B.sel.unit));
    const needs = o && FWO.needsTarget(o.ttype);
    info.innerHTML = `<div class="hd"><span style="color:${kindColor[kind]}">${kindLabel[kind]}</span> · ${h(def.name)} <span class="shape">— ${shapeLabel[o ? o.ttype : def.target] || ''}</span></div>${h(def.desc)}
      ${sel ? `<div style="margin-top:4px;color:var(--gold)">${needs ? 'Click a highlighted target. (Esc to cancel)' : `<button class="btn primary" id="confirm" style="padding:4px 12px">Use ${h(def.name)} ▶</button> <span class="shape">or click it again</span>`}</div>` : ''}`;
    const cf = document.getElementById('confirm');
    if (cf) cf.onclick = () => confirmSel();
  }

  function select(sel) {
    if (!myDecision()) return;
    const same = B.sel && B.sel.type === sel.type && B.sel.unit === sel.unit;
    if (same) {
      const o = optFor(sel);
      if (o && !FWO.needsTarget(o.ttype)) return confirmSel();
      B.sel = null; renderControls(); return;
    }
    B.sel = sel;
    renderControls();
  }
  function confirmSel(target) {
    const sel = B.sel;
    if (!sel) return;
    const cmd = { type: sel.type, unit: sel.unit, target: target != null ? target : null };
    B.sel = null;
    send(cmd);
  }

  function clearTargeting() {
    document.querySelectorAll('.ucard').forEach((c) => c.classList.remove('targetable', 'allytarget', 't-main', 't-adj', 't-ally'));
  }
  function applyTargeting() {
    clearTargeting();
    document.querySelectorAll('.abtn').forEach((b) => b.classList.toggle('sel', B.sel && ((b.dataset.a && b.dataset.a === B.sel.type) || (b.dataset.np && +b.dataset.np === B.sel.unit))));
    const o = optFor(B.sel);
    if (!o) return;
    const enemy = 1 - B.mySide;
    if (FWO.needsTarget(o.ttype)) {
      for (const id of o.targets) { const c = unitEl(id); if (c) c.classList.add(o.ttype === 'ally' || o.ttype === 'allyOther' ? 'allytarget' : 'targetable'); }
    } else {
      // preview who gets affected
      const list = Object.values(B.mirror).filter((x) => x.alive);
      const actorId = B.sel.type === 'np' ? B.sel.unit : B.view.phase.actor;
      let ids = [];
      if (o.ttype === 'all' || o.ttype === 'bounce') ids = list.filter((x) => x.side === enemy && !x.untargetable).map((x) => x.id);
      if (o.ttype === 'team') ids = list.filter((x) => x.side === B.mySide && !x.summon).map((x) => x.id);
      if (o.ttype === 'self') ids = [actorId];
      ids.forEach((id) => { const c = unitEl(id); if (c) c.classList.add(B.mirror[id].side === B.mySide ? 't-ally' : 't-main'); });
    }
  }
  function onCardHover(id, on) {
    if (!B || !B.sel || !on) { document.querySelectorAll('.ucard.t-adj').forEach((c) => c.classList.remove('t-adj')); return; }
    const o = optFor(B.sel);
    if (!o || o.ttype !== 'blast' || !o.targets.includes(id)) return;
    const u = B.mirror[id];
    const line = Object.values(B.mirror).filter((x) => x.side === u.side && x.alive && !x.untargetable).sort((a, b) => a.slot - b.slot);
    const i = line.findIndex((x) => x.id === id);
    [line[i - 1], line[i + 1]].filter(Boolean).forEach((x) => { const c = unitEl(x.id); if (c) c.classList.add('t-adj'); });
  }
  function onCardClick(id) {
    if (B && B.sel && myDecision()) {
      const o = optFor(B.sel);
      if (o && FWO.needsTarget(o.ttype) && o.targets.includes(id)) return confirmSel(id);
      if (o && !FWO.needsTarget(o.ttype) && document.querySelector(`.ucard[data-id="${id}"]`).matches('.t-main,.t-ally')) return confirmSel();
    }
    const u = B && B.mirror[id];
    if (!u) return;
    if (u.summon) {
      const k = kitOfSnap(u);
      showModal(`<h3>${h(u.name)}</h3><div class="kit-row"><span class="ktag talent">SUMMON</span>${k.summonSpec ? h(k.summonSpec.actName + ' — ' + k.summonSpec.actDesc) : ''}</div>`);
      return;
    }
    showModal(`<div style="display:flex;gap:12px;align-items:center"><div style="width:70px;border-radius:8px;overflow:hidden">${ICONS.token(K[u.key], { uid: 'm' })}</div><div><h3 style="margin:0">${h(u.name)}</h3><div class="pill">${u.side === B.mySide ? 'Your team' : 'Enemy'} · HP ${u.hp}/${u.maxHp} · Energy ${Math.floor(u.energy)}/${u.maxEnergy}</div></div></div>${kitHtml(K[u.key])}`);
  }

  function send(cmd) {
    if (!myDecision()) return;
    if (B.mode === 'cpu') {
      const r = FWO.submit(B.S, B.mySide, cmd);
      if (r.error) { console.warn(r.error); renderControls(); return; }
      play(r.events, FWO.view(B.S));
    } else Online.send(cmd);
  }

  function maybeCPU() {
    if (!B || B.mode !== 'cpu' || B.busy || B.view.over) return;
    const ph = B.view.phase;
    if (!ph || ph.side === B.mySide) return;
    B.timer = setTimeout(() => {
      if (!B) return;
      const cmd = FWO.AI.decide(B.S, ph.side, App.level);
      const r = FWO.submit(B.S, ph.side, cmd);
      if (r.error) { console.error('CPU error', r.error, cmd); return; }
      play(r.events, FWO.view(B.S));
    }, 420 / FX.speed);
  }

  function showResults(over) {
    const mine = over.winner === B.mySide;
    const draw = over.winner === -1;
    const reason = over.reason === 'time' ? `Cycle limit reached — team HP ${Math.round(over.hp[B.mySide] * 100)}% vs ${Math.round(over.hp[1 - B.mySide] * 100)}%` : 'All enemy servants defeated';
    const box = document.getElementById('controls');
    if (box) box.innerHTML = '';
    const m = showModal(`<div class="results" style="text-align:center"><h1 class="${draw ? '' : mine ? 'win' : 'lose'}">${draw ? 'DRAW' : mine ? 'VICTORY' : 'DEFEAT'}</h1><p>${h(draw ? reason : mine ? reason : over.reason === 'time' ? reason : 'Your servants were defeated')}</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${B.mode === 'cpu' ? '<button class="btn primary" id="again">Rematch (new CPU team)</button><button class="btn" id="team">Change team</button>' : '<button class="btn primary" id="room">Back to room</button>'}<button class="btn" id="tomenu">Menu</button></div></div>`);
    const q = (s) => m.querySelector(s);
    if (q('#again')) q('#again').onclick = () => { m.remove(); startCPU(); };
    if (q('#team')) q('#team').onclick = () => { m.remove(); builder('cpu'); };
    if (q('#room')) q('#room').onclick = () => { m.remove(); Online.backToRoom(); };
    q('#tomenu').onclick = () => { m.remove(); if (B && B.mode === 'online') Online.leave(); menu(); };
  }

  // ===================================================================== online
  const Online = {
    sock: null, room: null, me: null,
    connect() {
      if (this.sock) return this.sock;
      if (window.NO_SOCKET || typeof io === 'undefined') return null;
      this.sock = io();
      this.sock.on('room', (r) => { this.room = r; if (!B) this.showRoom(); });
      this.sock.on('err', (m) => alert(m));
      this.sock.on('battle:start', (d) => {
        B = { mode: 'online', mySide: d.side, view: d.view, busy: false, sel: null, opts: d.opts };
        renderBattle();
        play(d.events || [], d.view);
      });
      this.sock.on('battle:update', (d) => {
        if (!B || B.mode !== 'online') return;
        B.opts = d.opts;
        const run = () => play(d.events, d.view);
        if (B.busy) { B.pending = (B.pending || Promise.resolve()).then(() => new Promise((res) => { const w = setInterval(() => { if (!B || !B.busy) { clearInterval(w); res(); } }, 50); })).then(run); } else run();
      });
      this.sock.on('battle:opts', (d) => { if (B && B.mode === 'online') { B.opts = d.opts; if (!B.busy) renderControls(); } });
      this.sock.on('disconnect', () => { this.room = null; });
      return this.sock;
    },
    send(cmd) { if (this.sock) this.sock.emit('cmd', cmd); },
    leave() { if (this.sock) this.sock.emit('leave'); this.room = null; },
    leaveBattle() { this.leave(); menu(); },
    backToRoom() { if (this.sock) this.sock.emit('backToRoom'); leaveBattle(); this.showRoom(); },
    showRoom() {
      leaveBattle();
      const r = this.room;
      if (!r) return lobby();
      const me = r.players.find((p) => p.id === this.sock.id);
      $app.innerHTML = `<div class="topbar"><button class="btn ghost" id="back">← Leave room</button><h2>Online room</h2></div>
        <div class="lobby panel"><div style="color:var(--dim)">Room code — share it with your opponent</div><div class="roomcode">${h(r.code)}</div>
        <div class="players">${r.players.map((p) => `<div class="player"><span>${h(p.name)}${p.id === this.sock.id ? ' (you)' : ''}</span><span>${p.ready ? '✅ Ready' : p.team ? 'Team chosen' : 'Choosing team…'}</span></div>`).join('')}
        ${r.players.length < 2 ? '<div class="player" style="color:var(--dim)">Waiting for an opponent…</div>' : ''}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="pick">${me && me.team ? 'Change team' : 'Choose team'}</button>
        <button class="btn primary" id="ready" ${me && me.team ? '' : 'disabled'}>${me && me.ready ? 'Unready' : 'Ready'}</button></div>
        ${me && me.team ? `<div style="display:flex;gap:6px;margin-top:12px">${me.team.map((k, i) => `<div style="width:70px;border-radius:8px;overflow:hidden">${ICONS.token(K[k], { uid: 'rt' + i })}</div>`).join('')}</div>` : ''}
        </div>`;
      document.getElementById('back').onclick = () => { this.leave(); menu(); };
      document.getElementById('pick').onclick = () => builder('online', (team) => { this.sock.emit('team', team); });
      document.getElementById('ready').onclick = () => this.sock.emit('ready', !(me && me.ready));
    },
  };

  function lobby() {
    leaveBattle();
    const s = Online.connect();
    if (!s) {
      $app.innerHTML = `<div class="topbar"><button class="btn ghost" id="back">← Menu</button><h2>Online PvP</h2></div><div class="lobby panel">Online play needs the game server (run <code>npm start</code>). Battle vs CPU works anywhere.</div>`;
      document.getElementById('back').onclick = menu;
      return;
    }
    $app.innerHTML = `<div class="topbar"><button class="btn ghost" id="back">← Menu</button><h2>Online PvP</h2></div>
      <div class="lobby panel"><label>Your name<br><input id="nm" maxlength="20" value="${h(App.name)}" style="width:100%"></label>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn primary" id="create">Create room</button>
      <input id="code" placeholder="Room code" maxlength="6" style="text-transform:uppercase;width:130px"><button class="btn" id="join">Join</button></div></div>`;
    document.getElementById('back').onclick = menu;
    const nmv = () => { App.name = document.getElementById('nm').value.trim() || 'Master'; store.set('name', App.name); return App.name; };
    document.getElementById('create').onclick = () => s.emit('create', { name: nmv() });
    document.getElementById('join').onclick = () => s.emit('join', { name: nmv(), code: document.getElementById('code').value.trim().toUpperCase() });
  }

  window.addEventListener('resize', () => { /* fx positions are computed per animation */ });
  menu();
})();
