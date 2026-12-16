/* Fate War Order — battle engine (shared by browser and server).
 * Deterministic: all randomness comes from the seeded RNG stored in the state,
 * so the server and a replay produce identical results.
 */
(function (root) {
  'use strict';

  const FWO = {};
  const KITS = {};
  FWO.KITS = KITS;
  FWO.ORDER = [];
  FWO.registerKit = (k) => { KITS[k.key] = k; FWO.ORDER.push(k.key); };

  // ---------------------------------------------------------------- constants
  const C = FWO.CONST = {
    BASE_AV: 10000,
    SP_MAX: 5,
    SP_START: 3,
    START_ENERGY: 0.5,
    FIRST_CYCLE: 150,
    CYCLE: 100,
    CYCLE_LIMIT: 10,
    BASIC_ENERGY: 20,
    SKILL_ENERGY: 30,
    NP_ENERGY: 5,
    HIT_ENERGY: 10,
    KILL_ENERGY: 10,
    BASE_CRIT: 0.05,
    BASE_CRITDMG: 0.5,
    DEF_K: 1200,
    HP_MULT: 2.4,
  };

  // ---------------------------------------------------------------- classes & paths
  FWO.CLASSES = {
    Shielder: { passive: 'Shielder', desc: '+15% DEF.', mods: { defPct: 0.15 } },
    Saber: { passive: 'Magic Resistance', desc: '+Effect RES.', mods: {} },
    Archer: { passive: 'Independent Action', desc: '+10% Crit Rate.', mods: { critRate: 0.10 } },
    Lancer: { passive: 'Magic Resistance', desc: '+10% Effect RES.', mods: { effRes: 0.10 } },
    Rider: { passive: 'Riding', desc: '+5 SPD.', mods: { spd: 5 } },
    Caster: { passive: 'Territory Creation', desc: '+10% energy regen.', mods: { energyRegen: 0.10 } },
    Assassin: { passive: 'Presence Concealment', desc: 'Enemy Bounce hits are half as likely to land on this servant.', mods: { bounceWeight: -0.5 } },
    Berserker: { passive: 'Mad Enhancement', desc: '+20% ATK, +10% DMG taken.', mods: { atkPct: 0.20, dmgTaken: 0.10 } },
    Ruler: { passive: 'Ruler', desc: '+20% Effect RES.', mods: { effRes: 0.20 } },
  };
  FWO.PATHS = {
    Conquest: { role: 'Single-target damage', bonus: '+10% DMG against a target another ally has hit this cycle.' },
    Calamity: { role: 'Multi-target damage', bonus: '+3 energy for each extra enemy hit by one action.' },
    Command: { role: 'Buffs, action advance, energy', bonus: 'Buffs given to an ally of a different Path last 1 turn longer.' },
    Curse: { role: 'Debuffs, damage over time, marks', bonus: '+15% Effect Hit Rate; cleanses remove their debuffs last.' },
    Aegis: { role: 'Shields, taunt, protection', bonus: '+5 energy when another ally is attacked.' },
    Grace: { role: 'Healing, cleansing', bonus: 'Overhealing becomes a shield (50% of the excess, 2 turns).' },
    Madness: { role: 'HP-cost bruisers', bonus: '+3% DMG for every 10% HP missing.' },
    Legend: { role: 'Summons', bonus: 'Summons inherit half of the servant\'s DMG bonuses.' },
  };

  // ---------------------------------------------------------------- status catalog
  // kind: buff | debuff | mark (neutral).  icon key is drawn by icons.js
  const ST = FWO.STATUS = {
    atk_up: { name: 'ATK Up', kind: 'buff', desc: 'Increases ATK.' },
    atk_down: { name: 'ATK Down', kind: 'debuff', desc: 'Lowers ATK.' },
    def_up: { name: 'DEF Up', kind: 'buff', desc: 'Increases DEF.' },
    def_down: { name: 'DEF Down', kind: 'debuff', desc: 'Lowers DEF.' },
    dmg_up: { name: 'DMG Up', kind: 'buff', desc: 'Deals more damage.' },
    dmg_down: { name: 'DMG Down', kind: 'debuff', desc: 'Deals less damage.' },
    reduce: { name: 'DMG Reduction', kind: 'buff', desc: 'Takes less damage.' },
    vuln: { name: 'Vulnerable', kind: 'debuff', desc: 'Takes more damage.' },
    spd_up: { name: 'SPD Up', kind: 'buff', desc: 'Acts more often.' },
    spd_down: { name: 'SPD Down', kind: 'debuff', desc: 'Acts less often.' },
    res_up: { name: 'Effect RES Up', kind: 'buff', desc: 'Resists debuffs more often.' },
    res_down: { name: 'Effect RES Down', kind: 'debuff', desc: 'Resists debuffs less often.' },
    crit_up: { name: 'Crit Up', kind: 'buff', desc: 'Higher Crit Rate or Crit DMG.' },
    taunt: { name: 'Taunt', kind: 'buff', desc: 'Enemies must aim single-target and Blast attacks at this servant.' },
    shield: { name: 'Shield', kind: 'buff', desc: 'Absorbs damage before HP.' },
    invincible: { name: 'Invincible', kind: 'buff', desc: 'Blocks the next hit completely. Some attacks pierce it.' },
    healblock: { name: 'Heal Block', kind: 'debuff', desc: 'Cannot be healed.' },
    poison: { name: 'Poison', kind: 'debuff', desc: 'Takes damage per stack at the start of each turn.' },
    burn: { name: 'Burn', kind: 'debuff', desc: 'Takes damage per stack at the start of each turn.' },
    bomb: { name: 'Curse Bomb', kind: 'debuff', desc: 'Explodes for damage per stack when the timer ends.' },
    earache: { name: 'Earache', kind: 'debuff', desc: '-8% DEF per stack.' },
    enthralled: { name: 'Enthralled', kind: 'debuff', desc: 'Deals 30% less damage and cannot use its Skill.' },
    ctrl_immune: { name: 'Control Immunity', kind: 'buff', desc: 'Cannot be Enthralled.' },
    script: { name: 'Script', kind: 'debuff', desc: 'Takes damage the next time it acts.' },
    shaitan: { name: 'Shaitan\'s Mark', kind: 'debuff', desc: 'Zabaniya deals more damage per Mark.' },
    sentence: { name: 'Sentence', kind: 'debuff', desc: 'At 3 stacks, takes 25% more damage from everyone.' },
    seduction: { name: 'Seduction', kind: 'debuff', desc: 'Deals 15% less damage and gains 20% less energy.' },
    lunacy: { name: 'Lunacy', kind: 'debuff', desc: '-20% Effect RES and -10% DEF.' },
    allure: { name: 'Allure', kind: 'debuff', desc: '-10% ATK per stack.' },
    guarded: { name: 'Guarded', kind: 'buff', desc: 'Georgios takes half of the damage this servant takes.' },
    petal: { name: 'Glass Petal', kind: 'buff', desc: '-5% DMG taken per stack.' },
    beloved: { name: 'Beloved', kind: 'mark', desc: 'Kiyohime\'s target: her Burn on it never expires and she deals +20% DMG to it.' },
    labyrinth: { name: 'Labyrinth', kind: 'debuff', desc: '-20% ATK, -20% DEF, -10 SPD. Cannot be cleansed.' },
    reality_marble: { name: 'Reality Marble', kind: 'buff', desc: 'Enhanced state: Basic becomes Blast and Blades fire each turn.' },
    rampage: { name: 'Nine Lives Fury', kind: 'buff', desc: 'Basic becomes Blast.' },
    standing: { name: 'Standing Death', kind: 'buff', desc: 'Cannot drop below 1 HP. KO\'d when this ends.' },
    marshal: { name: 'Marshal\'s Wrath', kind: 'buff', desc: '+15% ATK per stack for the rest of the battle.' },
    lure: { name: 'Fleur de Lys', kind: 'buff', desc: 'The next enemy NP must target this servant.' },
    research: { name: 'Human Research', kind: 'buff', desc: '+20% DMG against debuffed enemies.' },
    burn_boost: { name: 'Flame Dragon', kind: 'buff', desc: 'Her Burn deals +50% damage.' },
    loved: { name: 'Goddess\'s Love', kind: 'buff', desc: 'Orion\'s follow-ups gain +1 hit.' },
  };

  // ---------------------------------------------------------------- rng
  function rand(S) {
    S.seed = (S.seed + 0x6D2B79F5) | 0;
    let t = S.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  FWO.rand = rand;

  // ---------------------------------------------------------------- helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const unit = (S, id) => S.units.find((u) => u.id === id);
  const kitOf = (u) => KITS[u.key] || (u.summonOf && KITS[u.summonOf] && KITS[u.summonOf].summons[u.key]) || {};
  const talentOf = (u) => (u.summon ? (kitOf(u) || {}) : (KITS[u.key] ? KITS[u.key].talent : {})) || {};
  FWO.unit = unit;
  FWO.kitOf = kitOf;

  function emit(S, ev) { S._ev.push(ev); }

  function servants(S, side) { return S.units.filter((u) => u.side === side && !u.summon); }
  function aliveUnits(S, side) { return S.units.filter((u) => u.side === side && u.alive); }
  function aliveServants(S, side) { return S.units.filter((u) => u.side === side && u.alive && !u.summon); }
  function targetable(S, side) { return S.units.filter((u) => u.side === side && u.alive && !u.untargetable); }
  FWO.aliveServants = aliveServants;
  FWO.targetable = targetable;

  // ---------------------------------------------------------------- stats
  function sumMods(S, u, key) {
    let v = 0;
    const cls = FWO.CLASSES[u.cls];
    if (cls && cls.mods && cls.mods[key]) v += cls.mods[key];
    if (u.passiveMods && u.passiveMods[key]) v += u.passiveMods[key];
    for (const s of u.statuses) {
      if (s.mods && s.mods[key]) v += s.mods[key] * (s.perStack ? s.stacks : 1);
    }
    const tal = talentOf(u);
    if (tal.statMods) { const m = tal.statMods(api(S), u); if (m && m[key]) v += m[key]; }
    // auras from allies (e.g. Leonidas' Phalanx)
    for (const a of S.units) {
      if (!a.alive || a.side !== u.side || a.summon) continue;
      const t = talentOf(a);
      if (t.aura) { const m = t.aura(api(S), a, u); if (m && m[key]) v += m[key]; }
    }
    return v;
  }
  function stat(S, u, name) {
    if (u.summon && u.ownerId != null && (name === 'atk')) {
      const o = unit(S, u.ownerId);
      if (o) return stat(S, o, 'atk');
    }
    if (name === 'spd') {
      let base = u.base.spd;
      if (u.spdFrom) base = u.spdFrom(S, u);
      return Math.max(30, base * (1 + sumMods(S, u, 'spdPct')) + sumMods(S, u, 'spd'));
    }
    if (name === 'critRate') return C.BASE_CRIT + sumMods(S, u, 'critRate');
    if (name === 'critDmg') return C.BASE_CRITDMG + sumMods(S, u, 'critDmg');
    if (name === 'effRes') return sumMods(S, u, 'effRes');
    if (name === 'effHit') return sumMods(S, u, 'effHit') + (u.path === 'Curse' ? 0.15 : 0);
    const base = name === 'hp' ? u.maxHp : u.base[name];
    return Math.max(0, base * (1 + sumMods(S, u, name + 'Pct')) + sumMods(S, u, name));
  }
  FWO.stat = stat;
  FWO.sumMods = sumMods;

  // ---------------------------------------------------------------- statuses

  // short human text for a status' numbers, e.g. "+20% ATK, -10 SPD"
  const MOD_LABEL = { atkPct: ['ATK', 1], defPct: ['DEF', 1], dmgPct: ['DMG', 1], dmgTaken: ['DMG taken', 1], spd: ['SPD', 0], spdPct: ['SPD', 1], effRes: ['Effect RES', 1], critRate: ['Crit Rate', 1], critDmg: ['Crit DMG', 1], energyRegen: ['Energy regen', 1] };
  function modsText(s) {
    if (s.key === 'shield') return Math.round(s.value || 0) + ' shield';
    if (!s.mods) return '';
    const m = s.perStack ? s.stacks : 1;
    return Object.entries(s.mods).filter(([k, v]) => MOD_LABEL[k] && v).map(([k, v]) => {
      const [lab, pct] = MOD_LABEL[k];
      const val = v * m;
      return (val > 0 ? '+' : '') + (pct ? Math.round(val * 100) + '%' : Math.round(val)) + ' ' + lab;
    }).join(', ');
  }
  FWO.modsText = modsText;
  function getStatus(u, key, srcId) {
    return u.statuses.find((s) => s.key === key && (srcId == null || s.src === srcId));
  }
  function stacks(u, key) { return u.statuses.filter((s) => s.key === key).reduce((a, s) => a + (s.stacks || 1), 0); }
  function hasStatus(u, key) { return u.statuses.some((s) => s.key === key); }

  function removeStatus(S, u, s, reason) {
    const i = u.statuses.indexOf(s);
    if (i < 0) return;
    u.statuses.splice(i, 1);
    emit(S, { t: 'status', unit: u.id, key: s.key, name: s.name, kind: s.kind, op: 'remove', reason });
    if (reason === 'expire' && s.onExpire) {
      const fn = STATUS_EXPIRE[s.onExpire];
      if (fn) fn(S, u, s);
    }
  }

  function applyStatus(S, src, tgt, spec) {
    if (!tgt || !tgt.alive) return null;
    const def = ST[spec.key] || { name: spec.key, kind: 'buff' };
    const kind = spec.kind || def.kind;
    // debuff resistance
    if (kind === 'debuff' && src && src.side !== tgt.side) {
      if (spec.key === 'enthralled' && hasStatus(tgt, 'ctrl_immune')) {
        emit(S, { t: 'status', unit: tgt.id, key: spec.key, name: spec.name || def.name, kind, op: 'resist', reason: 'immune' });
        return null;
      }
      const base = spec.chance == null ? 1 : spec.chance;
      const chance = base * (1 + stat(S, src, 'effHit')) * (1 - clamp(stat(S, tgt, 'effRes'), 0, 0.9));
      if (chance < 1 && rand(S) >= chance) {
        emit(S, { t: 'status', unit: tgt.id, key: spec.key, name: spec.name || def.name, kind, op: 'resist' });
        return null;
      }
    }
    let dur = spec.dur == null ? null : spec.dur;
    // Command path bonus
    if (src && kind === 'buff' && dur != null && src.path === 'Command' && tgt.side === src.side && tgt.id !== src.id && tgt.path !== 'Command') dur += 1;
    const fresh = S.actor === tgt.id;
    const stackable = !!spec.max;
    let s = (stackable || spec.key === 'shield' || spec.key === 'invincible') ? getStatus(tgt, spec.key) : getStatus(tgt, spec.key, src ? src.id : null);
    if (s && spec.key === 'shield' && src && (spec.value || 0) > (s.value || 0)) s.src = src.id;
    if (s) {
      if (stackable) s.stacks = Math.min(spec.max, s.stacks + (spec.stacks || 1));
      if (dur == null) s.dur = null; else if (s.dur != null) s.dur = Math.max(s.dur, dur);
      if (spec.mods) s.mods = spec.mods;
      if (spec.value != null) s.value = spec.key === 'shield' ? Math.max(s.value || 0, spec.value) : spec.value;
      s.fresh = s.fresh || fresh;
    } else {
      s = {
        key: spec.key, name: spec.name || def.name, kind, src: src ? src.id : null, srcSide: src ? src.side : null,
        srcPath: src ? src.path : null, dur, fresh, stacks: spec.stacks || 1, max: spec.max || 0,
        perStack: !!spec.perStack, mods: spec.mods || null, value: spec.value, cleansable: spec.cleansable !== false,
        onExpire: spec.onExpire || null, note: spec.note || '', data: spec.data || null,
      };
      if (stackable) s.stacks = Math.min(spec.max, s.stacks);
      tgt.statuses.push(s);
    }
    s.txt = modsText(s);
    emit(S, { t: 'status', unit: tgt.id, key: s.key, name: s.name, kind, op: 'add', stacks: s.stacks, dur: s.dur, value: s.value, txt: s.txt });
    // global listeners (Lancelot copies buffs)
    if (kind === 'buff' && src) {
      for (const l of S.units) {
        if (!l.alive || l.summon || l.side === tgt.side) continue;
        const t = talentOf(l);
        if (t.onEnemyBuffed && !S._copying) { S._copying = true; t.onEnemyBuffed(api(S), l, tgt, s); S._copying = false; }
      }
    }
    return s;
  }

  const STATUS_EXPIRE = {
    ctrl: (S, u) => applyStatus(S, u, u, { key: 'ctrl_immune', dur: 1 }),
    standing: (S, u) => { if (u.alive) kill(S, u, null); },
    bomb: (S, u, s) => {
      const src = unit(S, s.src);
      const atk = src ? stat(S, src, 'atk') : 500;
      emit(S, { t: 'fx', fx: 'bomb', unit: u.id });
      dealDamage(S, src, u, { flat: atk * 0.6 * s.stacks, isDot: true, tag: 'Curse Bomb' });
    },
  };

  function cleanse(S, u, n) {
    let list = u.statuses.filter((s) => s.kind === 'debuff' && s.cleansable);
    list.sort((a, b) => (a.srcPath === 'Curse') - (b.srcPath === 'Curse'));
    let c = 0;
    for (const s of list) { if (n != null && c >= n) break; removeStatus(S, u, s, 'cleanse'); c++; }
    return c;
  }
  function dispel(S, u, n, opts) {
    opts = opts || {};
    const list = u.statuses.filter((s) => s.kind === 'buff' && (opts.all || s.dur != null || s.key === 'shield'));
    const out = [];
    for (const s of list.slice().reverse()) { if (n != null && out.length >= n) break; out.push(s); removeStatus(S, u, s, 'dispel'); }
    return out;
  }

  // ---------------------------------------------------------------- energy / sp
  function gainEnergy(S, u, n, raw) {
    if (!u || !u.alive || u.summon) return;
    let amt = n;
    if (!raw) {
      amt = n * (1 + sumMods(S, u, 'energyRegen'));
      if (hasStatus(u, 'seduction')) amt *= 0.8;
    }
    const before = u.energy;
    u.energy = clamp(u.energy + amt, 0, u.maxEnergy);
    if (u.energy !== before) emit(S, { t: 'energy', unit: u.id, value: u.energy, max: u.maxEnergy, delta: u.energy - before });
  }
  function gainSP(S, side, n) {
    const sd = S.sides[side];
    const before = sd.sp;
    sd.sp = clamp(sd.sp + n, 0, C.SP_MAX);
    if (sd.sp !== before) emit(S, { t: 'sp', side, value: sd.sp, delta: sd.sp - before });
  }

  // ---------------------------------------------------------------- timeline
  function baseAV(S, u) { return C.BASE_AV / stat(S, u, 'spd'); }
  function advance(S, u, pct) {
    if (!u || !u.alive) return;
    if (S.actor === u.id) { u.pendingAdv = (u.pendingAdv || 0) + pct; return; }
    u.av = Math.max(0, u.av - pct * baseAV(S, u));
    emit(S, { t: pct >= 0 ? 'advance' : 'delay', unit: u.id, pct: Math.abs(pct) });
  }
  function extraTurn(S, u) {
    if (!u || !u.alive) return;
    if (S.actor === u.id) u.pendingExtra = true;
    else { u.av = 0; u.prio = true; }
    emit(S, { t: 'extra', unit: u.id });
  }
  function cycleOf(S) {
    if (S.elapsed < C.FIRST_CYCLE) return 1;
    return 2 + Math.floor((S.elapsed - C.FIRST_CYCLE) / C.CYCLE);
  }
  FWO.cycleOf = cycleOf;
  function predictTimeline(S, n) {
    const sim = S.units.filter((u) => u.alive && u.av != null).map((u) => ({ id: u.id, av: u.av, base: baseAV(S, u), prio: u.prio, cur: S.actor === u.id }));
    const out = [];
    if (S.actor != null) out.push(S.actor);
    for (const s of sim) if (s.cur) s.av = s.base + 0;
    for (let i = 0; i < n && sim.length; i++) {
      sim.sort((a, b) => a.av - b.av || (b.prio ? 1 : 0) - (a.prio ? 1 : 0));
      const x = sim[0];
      const d = x.av;
      for (const s of sim) s.av -= d;
      out.push(x.id);
      x.av = x.base; x.prio = false;
    }
    return out;
  }
  FWO.predictTimeline = predictTimeline;

  // ---------------------------------------------------------------- damage
  function addHitTarget(S, tgt) {
    if (S.cur && tgt) S.cur.hit.add(tgt.id);
  }

  function computeDamage(S, src, tgt, o) {
    let base = o.flat != null ? o.flat : stat(S, src, o.stat || 'atk') * (o.scale || 0);
    let dmgPct = 0;
    if (src && !o.flat) {
      dmgPct += sumMods(S, src, 'dmgPct') + (o.bonus || 0);
      const tal = talentOf(src);
      if (tal.dmgBonus) dmgPct += tal.dmgBonus(api(S), src, tgt, o) || 0;
      if (src.summon && src.ownerId != null) {
        const ow = unit(S, src.ownerId);
        if (ow) dmgPct += sumMods(S, ow, 'dmgPct') * 0.5;
      }
      if (src.path === 'Madness') dmgPct += 0.03 * Math.floor((1 - src.hp / src.maxHp) * 10);
      if (src.path === 'Conquest' && tgt.hitBy) {
        const cyc = cycleOf(S);
        if (Object.keys(tgt.hitBy).some((id) => +id !== src.id && tgt.hitBy[id] === cyc && unit(S, +id) && unit(S, +id).side === src.side)) dmgPct += 0.10;
      }
      if (tgt.research && false) dmgPct += 0;
    } else if (src && o.bonus) dmgPct += o.bonus;
    let crit = false;
    if (!o.isDot && !o.noCrit && src) {
      const rate = o.crit === true ? 1 : stat(S, src, 'critRate') + (o.critRate || 0);
      if (o.crit === true || rand(S) < rate) crit = true;
    }
    const critMult = crit ? 1 + stat(S, src, 'critDmg') : 1;
    let defMult = 1;
    if (!o.isDot) {
      let def;
      if (o.ignoreDefBuffs) {
        let pct = 0;
        for (const s of tgt.statuses) if (s.mods && s.mods.defPct && s.mods.defPct < 0) pct += s.mods.defPct * (s.perStack ? s.stacks : 1);
        def = tgt.base.def * (1 + pct + (((FWO.CLASSES[tgt.cls] || {}).mods || {}).defPct || 0));
      } else def = stat(S, tgt, 'def');
      let ign = o.ignoreDef || 0;
      if (src) { const tal = talentOf(src); if (tal.ignoreDef) ign += tal.ignoreDef(api(S), src) || 0; }
      def = Math.max(0, def * (1 - clamp(ign, 0, 1)));
      defMult = 1 - def / (def + C.DEF_K);
    }
    const taken = Math.max(0.1, 1 + sumMods(S, tgt, 'dmgTaken'));
    const dmg = Math.max(1, Math.round(base * (1 + dmgPct) * critMult * defMult * taken));
    return { dmg, crit };
  }

  // core: one hit on one target
  function dealDamage(S, src, tgt, o) {
    if (!tgt || !tgt.alive) return 0;
    o = o || {};
    // Mind's Eye style evasion
    if (S.cur && S.cur.negate && S.cur.negate.has(tgt.id) && !o.isDot) {
      emit(S, { t: 'hit', src: src ? src.id : null, unit: tgt.id, dmg: 0, blocked: 'evade', fx: o.fx });
      return 0;
    }
    if (!o.isDot && hasStatus(tgt, 'invincible') && !o.pierce) {
      const inv = getStatus(tgt, 'invincible');
      inv.stacks -= 1;
      if (inv.stacks <= 0) removeStatus(S, tgt, inv, 'used');
      emit(S, { t: 'hit', src: src ? src.id : null, unit: tgt.id, dmg: 0, blocked: 'invincible', fx: o.fx });
      if (!o.isDot) addHitTarget(S, tgt);
      return 0;
    }
    let { dmg, crit } = computeDamage(S, src, tgt, o);
    // Georgios' guard: half goes to the guardian
    if (!o.isDot && !o.redirected) {
      const g = tgt.statuses.find((s) => s.key === 'guarded');
      if (g) {
        const guardian = unit(S, g.src);
        if (guardian && guardian.alive && guardian.id !== tgt.id) {
          const half = Math.round(dmg / 2);
          dmg -= half;
          emit(S, { t: 'fx', fx: 'guard', unit: guardian.id, from: tgt.id });
          applyLoss(S, src, guardian, half, false, { redirected: true, tag: 'Guard' });
          gainEnergy(S, guardian, 5);
        }
      }
    }
    applyLoss(S, src, tgt, dmg, crit, o);
    if (!o.isDot) addHitTarget(S, tgt);
    if (src && src.alive !== undefined && !o.isDot) {
      const tal = talentOf(src);
      if (tal.onDealHit) tal.onDealHit(api(S), src, tgt, dmg, o);
    }
    return dmg;
  }

  function applyLoss(S, src, tgt, dmg, crit, o) {
    let rest = dmg;
    let absorbed = 0;
    const sh = getStatus(tgt, 'shield');
    if (sh && !o.ignoreShield) {
      absorbed = Math.min(sh.value, rest);
      sh.value -= absorbed;
      rest -= absorbed;
      if (sh.value <= 0) removeStatus(S, tgt, sh, 'broken');
    }
    const before = tgt.hp;
    tgt.hp -= rest;
    if (hasStatus(tgt, 'standing')) tgt.hp = Math.max(1, tgt.hp);
    const tal = talentOf(tgt);
    if (tal.onDamaged && rest > 0) tal.onDamaged(api(S), tgt, rest, src);
    if (src && !o.isDot && src.side !== tgt.side) {
      tgt.hitBy = tgt.hitBy || {};
      tgt.hitBy[src.id] = cycleOf(S);
    }
    emit(S, {
      t: 'hit', src: src ? src.id : null, unit: tgt.id, dmg, crit, absorbed, hp: Math.max(0, tgt.hp), maxHp: tgt.maxHp,
      dot: !!o.isDot, tag: o.tag || null, fx: o.fx || null,
    });
    if (tgt.hp <= 0) {
      tgt.hp = 0;
      if (!tryDefy(S, tgt, src)) kill(S, tgt, src);
    }
    return before - tgt.hp;
  }

  function tryDefy(S, u, src) {
    if (u.noRevive) return false;
    const tal = talentOf(u);
    if (tal.onLethal) {
      const ok = tal.onLethal(api(S), u, src);
      if (ok) { emit(S, { t: 'revive', unit: u.id, hp: u.hp, maxHp: u.maxHp, name: ok === true ? 'Survived' : ok }); return true; }
    }
    return false;
  }

  function kill(S, u, killer) {
    if (!u.alive) return;
    u.alive = false;
    u.hp = 0;
    u.statuses = [];
    emit(S, { t: 'ko', unit: u.id, killer: killer ? killer.id : null });
    if (killer && killer.alive && killer.side !== u.side) gainEnergy(S, killer.summon ? unit(S, killer.ownerId) : killer, C.KILL_ENERGY);
    // listeners
    for (const l of S.units.slice()) {
      const t = talentOf(l);
      if (t.onAnyKO) t.onAnyKO(api(S), l, u, killer);
    }
    // summons that vanish with their owner
    if (!u.summon) {
      for (const s of S.units) {
        if (s.summon && s.ownerId === u.id && s.alive && s.vanishWithOwner) {
          s.alive = false; emit(S, { t: 'ko', unit: s.id, vanish: true });
        }
      }
    }
  }

  function heal(S, src, tgt, amt) {
    if (!tgt || !tgt.alive) return 0;
    if (hasStatus(tgt, 'healblock')) { emit(S, { t: 'heal', unit: tgt.id, amt: 0, blocked: true }); return 0; }
    amt = Math.round(amt * (1 + sumMods(S, tgt, 'healIn')));
    const room = tgt.maxHp - tgt.hp;
    const h = Math.min(room, amt);
    tgt.hp += h;
    emit(S, { t: 'heal', unit: tgt.id, amt: h, hp: tgt.hp, maxHp: tgt.maxHp, src: src ? src.id : null });
    if (src && src.path === 'Grace' && amt > room) {
      const over = Math.round((amt - room) * 0.5);
      if (over > 0) applyStatus(S, src, tgt, { key: 'shield', value: over, dur: 2 });
    }
    if (src) {
      const tal = talentOf(src);
      if (tal.onHeal) tal.onHeal(api(S), src, tgt, h);
    }
    return h;
  }

  // ---------------------------------------------------------------- targeting
  function lineup(S, side) { return targetable(S, side).sort((a, b) => a.slot - b.slot); }
  function adjacent(S, t) {
    const l = lineup(S, t.side);
    const i = l.indexOf(t);
    return [l[i - 1], l[i + 1]].filter(Boolean);
  }
  function taunters(S, side) { return targetable(S, side).filter((u) => hasStatus(u, 'taunt')); }

  function legalTargets(S, u, ttype) {
    const enemy = 1 - u.side;
    switch (ttype) {
      case 'enemy':
      case 'blast': {
        const t = taunters(S, enemy);
        return (t.length ? t : lineup(S, enemy)).map((x) => x.id);
      }
      case 'ally': return aliveServants(S, u.side).map((x) => x.id);
      case 'allyOther': {
        const l = aliveServants(S, u.side).filter((x) => x.id !== u.id);
        return (l.length ? l : [u]).map((x) => x.id);
      }
      default: return [];
    }
  }
  FWO.legalTargets = legalTargets;
  FWO.needsTarget = (tt) => ['enemy', 'blast', 'ally', 'allyOther'].includes(tt);
  FWO.lineup = lineup;
  FWO.adjacent = adjacent;

  function pickBounce(S, src) {
    const l = targetable(S, 1 - src.side);
    if (!l.length) return null;
    const w = l.map((x) => {
      let v = 1 + sumMods(S, x, 'bounceWeight');
      if (hasStatus(x, 'taunt')) v *= 3;
      return Math.max(0.1, v);
    });
    let r = rand(S) * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < l.length; i++) { r -= w[i]; if (r <= 0) return l[i]; }
    return l[l.length - 1];
  }

  // ---------------------------------------------------------------- api object handed to kits
  function api(S) {
    if (S._api) return S._api;
    const E = {
      S,
      C,
      rand: () => rand(S),
      unit: (id) => unit(S, id),
      stat: (u, n) => stat(S, u, n),
      cycle: () => cycleOf(S),
      allies: (u, incSummons) => (incSummons ? aliveUnits(S, u.side) : aliveServants(S, u.side)),
      enemies: (u) => targetable(S, 1 - u.side),
      enemyServants: (u) => aliveServants(S, 1 - u.side),
      adjacent: (t) => adjacent(S, t),
      has: (u, k) => hasStatus(u, k),
      stacks: (u, k) => stacks(u, k),
      status: (u, k, src) => getStatus(u, k, src),
      buffCount: (u) => u.statuses.filter((s) => s.kind === 'buff' && s.key !== 'shield').length,
      debuffCount: (u) => u.statuses.filter((s) => s.kind === 'debuff').length,
      hit: (src, tgt, scale, o) => { o = Object.assign({ scale }, o || {}); return dealDamage(S, src, tgt, o); },
      hits: (src, tgt, n, scale, o) => { let d = 0; for (let i = 0; i < n; i++) { if (!tgt.alive) break; d += E.hit(src, tgt, scale, Object.assign({ hitIndex: i, hitCount: n }, o)); } return d; },
      blast: (src, tgt, main, adj, o) => {
        const sides = adjacent(S, tgt);
        emit(S, { t: 'targets', main: tgt.id, adj: sides.map((x) => x.id) });
        let d = E.hit(src, tgt, main, Object.assign({ role: 'main' }, o));
        for (const a of sides) d += E.hit(src, a, adj, Object.assign({ role: 'adj' }, o));
        E._calamity(src, 1 + sides.length);
        return d;
      },
      aoe: (src, scale, o, per) => {
        const list = targetable(S, 1 - src.side);
        emit(S, { t: 'targets', all: list.map((x) => x.id) });
        let d = 0;
        for (const x of list) d += E.hit(src, x, scale, Object.assign({ role: 'aoe' }, o, per ? { bonus: ((o && o.bonus) || 0) + (per(x) || 0) } : null));
        E._calamity(src, list.length);
        return d;
      },
      bounce: (src, n, scale, o) => {
        let d = 0;
        const seen = new Set();
        for (let i = 0; i < n; i++) {
          const t = pickBounce(S, src);
          if (!t) break;
          seen.add(t.id);
          d += E.hit(src, t, scale, Object.assign({ role: 'bounce', hitIndex: i }, o));
        }
        E._calamity(src, seen.size);
        return d;
      },
      _calamity: (src, n) => { if (src && src.path === 'Calamity' && n > 1) gainEnergy(S, src, 3 * (n - 1)); },
      heal: (src, tgt, amt) => heal(S, src, tgt, amt),
      shield: (src, tgt, amt, dur) => applyStatus(S, src, tgt, { key: 'shield', value: Math.round(amt), dur: dur == null ? 2 : dur }),
      buff: (src, tgt, key, spec) => applyStatus(S, src, tgt, Object.assign({ key, kind: 'buff' }, spec)),
      debuff: (src, tgt, key, spec) => applyStatus(S, src, tgt, Object.assign({ key, kind: 'debuff' }, spec)),
      mark: (src, tgt, key, spec) => applyStatus(S, src, tgt, Object.assign({ key, kind: 'mark' }, spec)),
      remove: (u, k) => { for (const s of u.statuses.filter((x) => x.key === k)) removeStatus(S, u, s, 'consume'); },
      cleanse: (u, n) => cleanse(S, u, n),
      dispel: (u, n, o) => dispel(S, u, n, o),
      steal: (src, tgt, n) => {
        const got = dispel(S, tgt, n);
        for (const s of got) if (s.key !== 'shield') applyStatus(S, src, src, { key: s.key, name: s.name, kind: 'buff', dur: s.dur, mods: s.mods, stacks: s.stacks, perStack: s.perStack, value: s.value });
        if (got.length) emit(S, { t: 'fx', fx: 'steal', unit: src.id, from: tgt.id });
        return got.length;
      },
      advance: (u, pct) => advance(S, u, pct),
      delay: (u, pct) => advance(S, u, -pct),
      energy: (u, n) => gainEnergy(S, u, n),
      drain: (from, to, n) => {
        const amt = Math.min(from.energy, n);
        if (amt > 0) { from.energy -= amt; emit(S, { t: 'energy', unit: from.id, value: from.energy, max: from.maxEnergy, delta: -amt }); }
        if (to) gainEnergy(S, to, amt, true);
        return amt;
      },
      sp: (side, n) => gainSP(S, side, n),
      spOf: (side) => S.sides[side].sp,
      res: (u, k) => (u.res[k] || 0),
      setRes: (u, k, v) => {
        const r = (KITS[u.key] && KITS[u.key].res) || [];
        const def = r.find((x) => x.key === k);
        const max = def ? def.max : 99;
        const nv = clamp(v, 0, max);
        if (nv !== u.res[k]) { u.res[k] = nv; emit(S, { t: 'res', unit: u.id, key: k, value: nv }); }
      },
      addRes: (u, k, n) => E.setRes(u, k, (u.res[k] || 0) + n),
      flag: (u, k, v) => { if (v === undefined) return u.flags[k]; u.flags[k] = v; return v; },
      extraTurn: (u) => extraTurn(S, u),
      summon: (owner, key) => summon(S, owner, key),
      summonsOf: (owner, key) => S.units.filter((x) => x.summon && x.ownerId === owner.id && x.alive && (!key || x.key === key)),
      actNow: (u) => summonAct(S, u),
      followup: (u, name, fn) => S.followups.push({ id: u.id, name, fn }),
      kill: (u, by) => kill(S, u, by),
      fx: (fx, u, extra) => emit(S, Object.assign({ t: 'fx', fx, unit: u ? u.id : null }, extra || {})),
      log: (text) => emit(S, { t: 'log', text }),
      cur: () => S.cur,
      selfLoss: (u, amt) => {
        amt = Math.min(Math.round(amt), u.hp - 1);
        if (amt <= 0) return 0;
        u.hp -= amt;
        emit(S, { t: 'hit', src: u.id, unit: u.id, dmg: amt, hp: u.hp, maxHp: u.maxHp, self: true });
        const tal = talentOf(u);
        if (tal.onDamaged) tal.onDamaged(api(S), u, amt, u);
        return amt;
      },
      isEnemy: (a, b) => a.side !== b.side,
    };
    Object.defineProperty(S, '_api', { value: E, enumerable: false, configurable: true, writable: true });
    return E;
  }
  FWO.api = api;

  // ---------------------------------------------------------------- summons
  function summon(S, owner, key) {
    const kit = KITS[owner.key];
    const spec = kit && kit.summons && kit.summons[key];
    if (!spec) return null;
    const hp = Math.round(spec.hpPct ? owner.maxHp * spec.hpPct : spec.hp || 1);
    const u = {
      id: S.nextId++, side: owner.side, key, summonOf: owner.key, name: spec.name, cls: 'Summon', path: owner.path,
      base: { hp, atk: owner.base.atk, def: Math.round(owner.base.def * (spec.defPct || 0.6)), spd: spec.spd },
      maxHp: hp, hp, energy: 0, maxEnergy: 0, av: 0, alive: true, statuses: [], res: {}, flags: {},
      summon: true, ownerId: owner.id, untargetable: !!spec.untargetable, vanishWithOwner: spec.vanishWithOwner !== false,
      slot: 10 + S.nextId, life: spec.life || null,
    };
    u.av = C.BASE_AV / stat(S, u, 'spd');
    if (spec.spdFromOwner) u.spdFrom = null; // handled through spdRes below
    S.units.push(u);
    emit(S, { t: 'summon', unit: u.id, owner: owner.id, snap: snapUnit(S, u) });
    if (spec.onSummon) spec.onSummon(api(S), u, owner);
    return u;
  }

  function summonAct(S, s) {
    if (!s.alive) return;
    const spec = KITS[s.summonOf].summons[s.key];
    const owner = unit(S, s.ownerId);
    const prev = S.cur;
    S.cur = { actor: s.id, kind: 'summon', hit: new Set(), ttype: spec.ttype || 'enemy', negate: new Set() };
    emit(S, { t: 'action', unit: s.id, kind: 'summon', name: spec.actName || spec.name, desc: spec.actDesc || '', fx: spec.fx || null });
    spec.act(api(S), s, owner);
    postAttack(S, s);
    S.cur = prev;
  }

  // ---------------------------------------------------------------- snapshot helpers
  function snapUnit(S, u) {
    return {
      id: u.id, side: u.side, key: u.key, name: u.name, cls: u.cls, path: u.path, summon: !!u.summon, ownerId: u.ownerId,
      hp: u.hp, maxHp: u.maxHp, energy: u.energy, maxEnergy: u.maxEnergy, alive: u.alive, untargetable: !!u.untargetable,
      slot: u.slot, res: Object.assign({}, u.res),
      statuses: u.statuses.map((s) => ({ key: s.key, name: s.name, kind: s.kind, stacks: s.stacks, dur: s.dur, value: s.value, txt: s.txt || modsText(s) })),
    };
  }
  FWO.snapUnit = snapUnit;

  // ---------------------------------------------------------------- setup
  function makeUnit(S, key, side, slot) {
    const k = KITS[key];
    if (!k) throw new Error('Unknown servant ' + key);
    const u = {
      id: S.nextId++, side, key, name: k.name, cls: k.cls, path: k.path,
      base: { hp: Math.round(k.hp * C.HP_MULT), atk: k.atk, def: k.def, spd: k.spd },
      maxHp: Math.round(k.hp * C.HP_MULT), hp: Math.round(k.hp * C.HP_MULT), maxEnergy: k.np.cost, energy: Math.round(k.np.cost * C.START_ENERGY),
      av: 0, alive: true, statuses: [], res: {}, flags: {}, slot, passiveMods: k.passiveMods || null,
    };
    for (const r of k.res || []) u.res[r.key] = r.start || 0;
    return u;
  }

  FWO.newBattle = function (opts) {
    const S = {
      seed: (opts.seed == null ? Date.now() : opts.seed) | 0,
      nextId: 1,
      units: [],
      sides: [0, 1].map((i) => ({ name: (opts.names && opts.names[i]) || (i ? 'Player 2' : 'Player 1'), sp: C.SP_START, cpu: !!(opts.cpu && opts.cpu[i]) })),
      phase: null,
      actor: null,
      elapsed: 0,
      turn: 0,
      followups: [],
      over: null,
      _ev: [],
    };
    opts.teams.forEach((team, side) => team.forEach((key, i) => S.units.push(makeUnit(S, key, side, i))));
    for (const u of S.units) u.av = C.BASE_AV / stat(S, u, 'spd');
    emit(S, { t: 'start' });
    for (const u of S.units.slice()) {
      const t = talentOf(u);
      if (t.onBattleStart) t.onBattleStart(api(S), u);
    }
    run(S);
    return S;
  };

  // ---------------------------------------------------------------- main loop
  function checkOver(S) {
    if (S.over) return true;
    const a = aliveServants(S, 0).length, b = aliveServants(S, 1).length;
    if (!a || !b) {
      S.over = { winner: a ? 0 : b ? 1 : -1, reason: 'ko' };
      S.phase = { type: 'over' };
      emit(S, { t: 'over', winner: S.over.winner, reason: 'ko' });
      return true;
    }
    if (cycleOf(S) > C.CYCLE_LIMIT) {
      const pct = (side) => servants(S, side).reduce((acc, u) => acc + (u.alive ? u.hp / u.maxHp : 0), 0) / servants(S, side).length;
      const pa = pct(0), pb = pct(1);
      S.over = { winner: Math.abs(pa - pb) < 0.0001 ? -1 : pa > pb ? 0 : 1, reason: 'time', hp: [pa, pb] };
      S.phase = { type: 'over' };
      emit(S, { t: 'over', winner: S.over.winner, reason: 'time', hp: [pa, pb] });
      return true;
    }
    return false;
  }

  function nextActor(S) {
    const list = S.units.filter((u) => u.alive);
    list.sort((a, b) => a.av - b.av || (b.prio ? 1 : 0) - (a.prio ? 1 : 0) || a.side - b.side || a.slot - b.slot);
    return list[0];
  }

  function processFollowups(S) {
    let guard = 0;
    while (S.followups.length && guard++ < 30) {
      const f = S.followups.shift();
      const u = unit(S, f.id);
      if (!u || !u.alive || S.over) continue;
      const prev = S.cur;
      S.cur = { actor: u.id, kind: 'followup', hit: new Set(), ttype: 'bounce', negate: new Set() };
      emit(S, { t: 'action', unit: u.id, kind: 'followup', name: f.name, desc: 'Follow-up attack' });
      f.fn(api(S), u);
      postAttack(S, u);
      S.cur = prev;
      if (checkOver(S)) return;
    }
  }

  function postAttack(S, actor) {
    // energy for being attacked + on-attacked hooks
    const E = api(S);
    for (const id of S.cur.hit) {
      const t = unit(S, id);
      if (!t) continue;
      if (t.side === actor.side) continue;
      if (t.alive) gainEnergy(S, t, C.HIT_ENERGY);
      if (t.alive) { const tal = talentOf(t); if (tal.onAttacked) tal.onAttacked(E, t, actor, S.cur); }
      for (const a of S.units) {
        if (!a.alive || a.side !== t.side || a.summon) continue;
        const tal = talentOf(a);
        if (tal.onAllyAttacked) tal.onAllyAttacked(E, a, t, actor, S.cur);
        if (a.path === 'Aegis' && a.id !== t.id) gainEnergy(S, a, 5);
      }
    }
  }

  function turnStart(S, u) {
    S.turn++;
    emit(S, { t: 'turn', unit: u.id, cycle: cycleOf(S), turn: S.turn });
    const E = api(S);
    // damage over time & marks that trigger when acting
    for (const s of u.statuses.slice()) {
      if (!u.alive) break;
      const src = unit(S, s.src);
      if (s.key === 'poison' || s.key === 'burn') {
        let per = (s.key === 'poison' ? 0.25 : 0.2) * (src ? stat(S, src, 'atk') : 500);
        if (s.key === 'burn' && src && hasStatus(src, 'burn_boost')) per *= 1.5;
        emit(S, { t: 'fx', fx: s.key, unit: u.id });
        dealDamage(S, src, u, { flat: per * s.stacks, isDot: true, tag: s.name });
      } else if (s.key === 'script') {
        emit(S, { t: 'fx', fx: 'script', unit: u.id });
        removeStatus(S, u, s, 'trigger');
        dealDamage(S, src, u, { flat: (src ? stat(S, src, 'atk') : 500) * 0.6, isDot: true, tag: 'Script' });
      }
    }
    if (u.alive) {
      const tal = talentOf(u);
      if (tal.onTurnStart) tal.onTurnStart(E, u);
    }
  }

  function turnEnd(S, u) {
    if (u.alive) {
      const tal = talentOf(u);
      if (tal.onTurnEnd) tal.onTurnEnd(E_(S), u);
      processFollowups(S);
    }
    if (u.alive) {
      for (const s of u.statuses.slice()) {
        if (s.fresh) { s.fresh = false; continue; }
        if (s.dur != null) {
          s.dur -= 1;
          if (s.dur <= 0) removeStatus(S, u, s, 'expire');
          else emit(S, { t: 'status', unit: u.id, key: s.key, name: s.name, kind: s.kind, op: 'tick', stacks: s.stacks, dur: s.dur, value: s.value });
        }
      }
    }
    if (u.summon && u.alive && u.life != null) {
      u.life -= 1;
      if (u.life <= 0) { u.alive = false; emit(S, { t: 'ko', unit: u.id, vanish: true }); }
    }
    if (u.alive) {
      u.av = baseAV(S, u);
      if (u.pendingAdv) { u.av = Math.max(0, u.av - u.pendingAdv * baseAV(S, u)); emit(S, { t: u.pendingAdv > 0 ? 'advance' : 'delay', unit: u.id, pct: Math.abs(u.pendingAdv) }); u.pendingAdv = 0; }
      if (u.pendingExtra) { u.av = 0; u.prio = true; u.pendingExtra = false; }
    }
    S.actor = null;
  }
  function E_(S) { return api(S); }

  function readyNPs(S, side) {
    return aliveServants(S, side).filter((u) => u.energy >= u.maxEnergy);
  }
  FWO.readyNPs = readyNPs;

  // advance the battle until a player decision is needed
  function run(S) {
    let guard = 0;
    while (!S.over && guard++ < 500) {
      if (S.phase && (S.phase.type === 'choose' || S.phase.type === 'window')) {
        const a = unit(S, S.actor);
        if (a && a.alive) return;
        // actor died while waiting (e.g. to an enemy NP in the window)
        if (a) turnEnd(S, a);
        S.phase = null;
        if (checkOver(S)) return;
        continue;
      }
      const u = nextActor(S);
      if (!u) { checkOver(S); return; }
      const d = Math.max(0, u.av);
      for (const x of S.units) if (x.alive) x.av -= d;
      S.elapsed += d;
      u.prio = false;
      if (checkOver(S)) return;
      S.actor = u.id;
      turnStart(S, u);
      if (checkOver(S)) return;
      if (!u.alive) { turnEnd(S, u); S.phase = null; continue; }
      if (u.summon) {
        summonAct(S, u);
        processFollowups(S);
        turnEnd(S, u);
        if (checkOver(S)) return;
        continue;
      }
      // response window for the other side
      const opp = 1 - u.side;
      if (readyNPs(S, opp).length) {
        S.phase = { type: 'window', side: opp, actor: u.id };
        emit(S, { t: 'phase', phase: S.phase });
        return;
      }
      S.phase = { type: 'choose', side: u.side, actor: u.id };
      emit(S, { t: 'phase', phase: S.phase });
      return;
    }
  }

  // ---------------------------------------------------------------- actions
  function actionDef(u, kind) {
    const k = KITS[u.key];
    if (kind === 'basic') return k.basic;
    if (kind === 'enh') return k.enh;
    if (kind === 'skill') return k.skill;
    if (kind === 'np') return k.np;
    return null;
  }
  FWO.actionDef = actionDef;

  function enhancedReady(S, u) {
    const k = KITS[u.key];
    return !!(k.enh && k.enh.ready && k.enh.ready(api(S), u));
  }
  FWO.enhancedReady = enhancedReady;

  function skillCost(S, u) {
    const k = KITS[u.key];
    const c = typeof k.skill.cost === 'function' ? k.skill.cost(api(S), u) : k.skill.cost;
    return c == null ? 1 : c;
  }
  FWO.skillCost = skillCost;

  function ttypeOf(S, u, kind) {
    const d = actionDef(u, kind);
    if (!d) return null;
    return typeof d.target === 'function' ? d.target(api(S), u) : d.target;
  }
  FWO.ttypeOf = ttypeOf;

  // which actions can the current actor take?
  FWO.options = function (S, side) {
    const out = { basic: null, skill: null, nps: [] };
    if (!S.phase || S.over) return out;
    if (S.phase.type === 'choose' && S.phase.side === side) {
      const u = unit(S, S.actor);
      const kind = enhancedReady(S, u) ? 'enh' : 'basic';
      out.basic = { kind, ttype: ttypeOf(S, u, kind), targets: legalTargets(S, u, ttypeOf(S, u, kind)) };
      const cost = skillCost(S, u);
      const spOk = typeof cost === 'number' ? S.sides[side].sp >= cost : true;
      const blocked = hasStatus(u, 'enthralled');
      out.skill = { kind: 'skill', cost, ok: spOk && !blocked, blocked: blocked ? 'Enthralled' : !spOk ? 'Not enough SP' : null, ttype: ttypeOf(S, u, 'skill'), targets: legalTargets(S, u, ttypeOf(S, u, 'skill')) };
    }
    if ((S.phase.type === 'choose' || S.phase.type === 'window') && S.phase.side === side) {
      for (const n of readyNPs(S, side)) {
        let tt = ttypeOf(S, n, 'np');
        let targets = legalTargets(S, n, tt);
        // Fleur de Lys
        if (tt === 'enemy' || tt === 'blast') {
          const lure = targetable(S, 1 - side).find((x) => hasStatus(x, 'lure'));
          if (lure) targets = [lure.id];
        }
        out.nps.push({ unit: n.id, kind: 'np', ttype: tt, targets });
      }
    }
    return out;
  };

  function doAction(S, u, kind, target) {
    const def = actionDef(u, kind);
    const E = api(S);
    const tt = ttypeOf(S, u, kind);
    const tgt = target != null ? unit(S, target) : null;
    S.cur = { actor: u.id, kind, hit: new Set(), ttype: tt, main: tgt ? tgt.id : null, negate: new Set() };
    // pay costs
    if (kind === 'skill') {
      const cost = skillCost(S, u);
      if (typeof cost === 'number') { if (cost > 0) gainSP(S, u.side, -cost); }
      else if (cost && cost.hp) E.selfLoss(u, u.hp * cost.hp);
    }
    if (kind === 'np') {
      emit(S, { t: 'energy', unit: u.id, value: 0, max: u.maxEnergy, delta: -u.energy });
      u.energy = 0;
    }
    emit(S, {
      t: 'action', unit: u.id, kind, name: def.name, desc: def.short || def.desc, ttype: tt, target: tgt ? tgt.id : null,
      fx: (KITS[u.key].fx || {})[kind === 'enh' ? 'enh' : kind] || null,
    });
    // Mind's Eye style pre-hooks
    if (tgt && tgt.side !== u.side) {
      const tal = talentOf(tgt);
      if (tal.onTargeted) tal.onTargeted(E, tgt, u, S.cur, def);
    }
    def.run(E, u, tgt);
    // generation
    if (kind === 'basic' || kind === 'enh') { gainSP(S, u.side, 1); gainEnergy(S, u, C.BASIC_ENERGY); }
    if (kind === 'skill') gainEnergy(S, u, C.SKILL_ENERGY);
    if (kind === 'np') gainEnergy(S, u, C.NP_ENERGY);
    postAttack(S, u);
    // after-action hooks
    const tal = talentOf(u);
    if (u.alive && tal.onAfterAction) tal.onAfterAction(E, u, kind, S.cur);
    for (const a of S.units) {
      if (!a.alive || a.summon) continue;
      const t = talentOf(a);
      if (a.side === u.side && a.id !== u.id && t.onAllyAction) t.onAllyAction(E, a, u, kind, S.cur);
      if (a.side === u.side && t.onTeamAction) t.onTeamAction(E, a, u, kind, S.cur);
    }
    processFollowups(S);
    S.cur = null;
  }

  // public: apply a player command; returns the list of events produced
  FWO.submit = function (S, side, cmd) {
    S._ev = [];
    const err = (m) => { S._ev = []; return { error: m, events: [] }; };
    if (S.over) return err('Battle is over');
    const ph = S.phase;
    if (!ph || ph.side !== side) return err('Not your decision');
    if (cmd.type === 'pass') {
      if (ph.type !== 'window') return err('Nothing to pass');
      S.phase = { type: 'choose', side: 1 - side, actor: ph.actor };
      emit(S, { t: 'phase', phase: S.phase });
      return { events: S._ev.splice(0) };
    }
    if (cmd.type === 'np') {
      const opts = FWO.options(S, side);
      const o = opts.nps.find((n) => n.unit === cmd.unit);
      if (!o) return err('NP not ready');
      if (FWO.needsTarget(o.ttype) && !o.targets.includes(cmd.target)) return err('Bad target');
      const u = unit(S, cmd.unit);
      doAction(S, u, 'np', FWO.needsTarget(o.ttype) ? cmd.target : null);
      // consume Fleur de Lys
      if (o.ttype === 'enemy' || o.ttype === 'blast') {
        const lure = S.units.find((x) => x.alive && x.side !== side && hasStatus(x, 'lure'));
        if (lure && cmd.target === lure.id) lure.statuses.filter((s) => s.key === 'lure').forEach((s) => removeStatus(S, lure, s, 'consume'));
      }
      if (!checkOver(S)) {
        // after an NP the same decision continues (window stays open while NPs remain)
        const a = unit(S, S.actor);
        if (ph.type === 'window' && !readyNPs(S, side).length) S.phase = { type: 'choose', side: 1 - side, actor: ph.actor };
        if (a && a.alive) emit(S, { t: 'phase', phase: S.phase });
        run(S);
      }
      return { events: S._ev.splice(0) };
    }
    if (cmd.type === 'basic' || cmd.type === 'skill') {
      if (ph.type !== 'choose') return err('Not your turn');
      const opts = FWO.options(S, side);
      const o = cmd.type === 'basic' ? opts.basic : opts.skill;
      if (!o) return err('No action');
      if (cmd.type === 'skill' && !o.ok) return err(o.blocked || 'Cannot use skill');
      if (FWO.needsTarget(o.ttype) && !o.targets.includes(cmd.target)) return err('Bad target');
      const u = unit(S, S.actor);
      doAction(S, u, o.kind, FWO.needsTarget(o.ttype) ? cmd.target : null);
      if (!checkOver(S)) {
        turnEnd(S, u);
        S.phase = null;
        if (!checkOver(S)) run(S);
      }
      return { events: S._ev.splice(0) };
    }
    return err('Unknown command');
  };

  FWO.drainEvents = (S) => S._ev.splice(0);

  // serializable public view
  FWO.view = function (S) {
    return {
      sides: S.sides.map((s) => ({ name: s.name, sp: s.sp, cpu: s.cpu })),
      units: S.units.map((u) => snapUnit(S, u)),
      phase: S.phase,
      actor: S.actor,
      cycle: Math.min(cycleOf(S), C.CYCLE_LIMIT),
      cycleLimit: C.CYCLE_LIMIT,
      timeline: predictTimeline(S, 9),
      over: S.over,
    };
  };

  FWO.clone = (S) => {
    const c = JSON.parse(JSON.stringify(S, (k, v) => (k === '_api' ? undefined : v)));
    c._ev = [];
    // restore functions on summons (spdFrom)
    for (const u of c.units) {
      const orig = S.units.find((x) => x.id === u.id);
      if (orig && orig.spdFrom) u.spdFrom = orig.spdFrom;
    }
    return c;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = FWO;
  else root.FWO = FWO;
})(typeof window !== 'undefined' ? window : globalThis);
