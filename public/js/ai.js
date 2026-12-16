/* Fate War Order — CPU opponent. Levels: easy | normal | hard */
(function () {
  'use strict';
  const FWO = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : window.FWO;
  const AI = {};

  const hpPct = (u) => u.hp / u.maxHp;
  const ehp = (S, u) => u.hp + ((u.statuses.find((s) => s.key === 'shield') || {}).value || 0);

  function pick(S, arr) { return arr[Math.floor(FWO.rand(S) * arr.length)]; }

  function chooseEnemy(S, ids, style) {
    const us = ids.map((id) => FWO.unit(S, id)).filter(Boolean);
    if (!us.length) return null;
    if (style === 'highAtk') return us.sort((a, b) => FWO.stat(S, b, 'atk') - FWO.stat(S, a, 'atk'))[0].id;
    if (style === 'highEnergy') return us.sort((a, b) => b.energy / (b.maxEnergy || 1) - a.energy / (a.maxEnergy || 1))[0].id;
    if (style === 'blast') {
      return us.map((u) => ({ u, score: FWO.adjacent(S, u).length * 300 - ehp(S, u) * 0.5 })).sort((a, b) => b.score - a.score)[0].u.id;
    }
    // prefer servants over summons, then lowest effective HP
    return us.sort((a, b) => (a.summon - b.summon) || ehp(S, a) - ehp(S, b))[0].id;
  }

  function chooseAlly(S, ids, style, self) {
    const us = ids.map((id) => FWO.unit(S, id)).filter(Boolean);
    if (!us.length) return null;
    if (style === 'heal') return us.sort((a, b) => hpPct(a) - hpPct(b))[0].id;
    if (style === 'energyAlly') return us.sort((a, b) => (b.energy / b.maxEnergy < 1 ? b.energy / b.maxEnergy : -1) - (a.energy / a.maxEnergy < 1 ? a.energy / a.maxEnergy : -1))[0].id;
    // buff: the hardest hitter that isn't self
    const dps = (u) => FWO.stat(S, u, 'atk') * (['Conquest', 'Calamity', 'Madness'].includes(u.path) ? 1.4 : 1) * (u.id === self.id ? 0.7 : 1);
    return us.sort((a, b) => dps(b) - dps(a))[0].id;
  }

  function target(S, u, o, aiTag) {
    if (!FWO.needsTarget(o.ttype)) return null;
    if (o.ttype === 'ally' || o.ttype === 'allyOther') return chooseAlly(S, o.targets, aiTag, u);
    if (o.ttype === 'blast') return chooseEnemy(S, o.targets, 'blast');
    if (aiTag === 'control' || aiTag === 'debuff') return chooseEnemy(S, o.targets, 'highAtk');
    if (aiTag === 'drain') return chooseEnemy(S, o.targets, 'highEnergy');
    return chooseEnemy(S, o.targets);
  }

  function npWorthIt(S, u, o, level) {
    const def = FWO.actionDef(u, 'np');
    const allies = FWO.aliveServants(S, u.side);
    const low = allies.some((a) => hpPct(a) < 0.6);
    if (level === 'easy') return FWO.rand(S) < 0.6;
    if (o.ttype === 'team' || /heal/i.test(def.desc)) {
      if (/heal/i.test(def.desc) && !/ATK to/i.test(def.desc)) return low || allies.some((a) => a.statuses.some((s) => s.kind === 'debuff'));
    }
    return true;
  }

  function skillWorth(S, u, sk, level) {
    const def = FWO.actionDef(u, 'skill');
    const tag = def.ai || 'attack';
    const sp = S.sides[u.side].sp;
    const allies = FWO.aliveServants(S, u.side);
    const hpCost = typeof sk.cost === 'object';
    if (!sk.ok) return false;
    if (hpCost) return hpPct(u) > 0.45;
    if (sk.cost === 0) return true;
    if (level === 'easy') return FWO.rand(S) < 0.4;
    switch (tag) {
      case 'heal': return allies.some((a) => hpPct(a) < 0.6);
      case 'shield': return allies.some((a) => hpPct(a) < 0.75) || sp >= 3;
      case 'taunt': return !u.statuses.some((s) => s.key === 'taunt') && (allies.some((a) => a !== u && hpPct(a) < 0.6) || sp >= 3);
      case 'buffSelf': return sp >= 2 && !u.statuses.some((s) => s.kind === 'buff' && s.src === u.id && s.dur != null && s.dur > 1);
      case 'buffAlly': case 'energyAlly': case 'buffTeam': return sp >= 2;
      case 'summon': return sp >= 2;
      case 'guard': return sp >= 2 && allies.length > 1;
      case 'attack': return sp >= (level === 'hard' ? 1 : 2) || FWO.rand(S) < 0.3;
      default: return sp >= 2 || FWO.rand(S) < 0.25;
    }
  }

  AI.decide = function (S, side, level) {
    level = level || 'normal';
    const ph = S.phase;
    if (!ph || ph.side !== side) return null;
    const opts = FWO.options(S, side);
    // NPs (window or own turn)
    for (const n of opts.nps) {
      const u = FWO.unit(S, n.unit);
      if (npWorthIt(S, u, n, level)) {
        const tag = (FWO.actionDef(u, 'np').ai) || 'attack';
        let tgt = target(S, u, n, tag);
        if (level === 'easy' && FWO.needsTarget(n.ttype)) tgt = pick(S, n.targets);
        return { type: 'np', unit: u.id, target: tgt };
      }
    }
    if (ph.type === 'window') return { type: 'pass' };
    const u = FWO.unit(S, S.actor);
    if (opts.skill && skillWorth(S, u, opts.skill, level) && !(opts.basic.kind === 'enh' && level !== 'easy')) {
      const tag = FWO.actionDef(u, 'skill').ai;
      let tgt = target(S, u, opts.skill, tag);
      if (level === 'easy' && FWO.needsTarget(opts.skill.ttype)) tgt = pick(S, opts.skill.targets);
      return { type: 'skill', target: tgt };
    }
    let tgt = target(S, u, opts.basic, 'attack');
    if (level === 'easy' && FWO.needsTarget(opts.basic.ttype)) tgt = pick(S, opts.basic.targets);
    return { type: 'basic', target: tgt };
  };

  // random team helper for CPU opponents (max 2 per Path, at least one sustain)
  AI.randomTeam = function (rng, exclude) {
    const keys = FWO.ORDER.filter((k) => !(exclude || []).includes(k));
    for (let tries = 0; tries < 200; tries++) {
      const pool = keys.slice();
      const team = [];
      while (team.length < 4 && pool.length) team.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
      const paths = {};
      team.forEach((k) => { const p = FWO.KITS[k].path; paths[p] = (paths[p] || 0) + 1; });
      if (Object.values(paths).some((v) => v > 2)) continue;
      if (!team.some((k) => ['Aegis', 'Grace'].includes(FWO.KITS[k].path)) && tries < 150) continue;
      return team;
    }
    return keys.slice(0, 4);
  };

  FWO.AI = AI;
  if (typeof module !== 'undefined' && module.exports) module.exports = AI;
})();
