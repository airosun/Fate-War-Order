/* Fate War Order — servant kits (FGO No. 1–60).
 * Each kit: stats, Basic, optional Enhanced Basic, Skill, Noble Phantasm, Talent hooks, fx styles.
 * Kit functions receive E (engine api), u (the servant) and t (target, when there is one).
 */
(function () {
  'use strict';
  const FWO = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : window.FWO;

  // ---- small helpers -------------------------------------------------------
  const pct = (u) => u.hp / u.maxHp;
  const missing10 = (u) => Math.floor((1 - u.hp / u.maxHp) * 10);
  const lowestHpAlly = (E, u) => E.allies(u).slice().sort((a, b) => pct(a) - pct(b))[0];
  const atkUp = (E, u, t, v, dur) => E.buff(u, t, 'atk_up', { mods: { atkPct: v }, dur });
  const dmgUp = (E, u, t, v, dur) => E.buff(u, t, 'dmg_up', { mods: { dmgPct: v }, dur });
  const defUp = (E, u, t, v, dur) => E.buff(u, t, 'def_up', { mods: { defPct: v }, dur });
  const taunt = (E, u, dur) => E.buff(u, u, 'taunt', { dur });
  const defDown = (E, u, t, v, dur) => E.debuff(u, t, 'def_down', { mods: { defPct: -v }, dur });
  const atkDown = (E, u, t, v, dur) => E.debuff(u, t, 'atk_down', { mods: { atkPct: -v }, dur });
  const isAttack = (k) => k === 'basic' || k === 'enh' || k === 'np' || k === 'skill';

  // fx shorthand: { color, basic, enh, skill, np }   (styles drawn by fx.js)
  function K(def) {
    def.passiveMods = def.passiveMods || null;
    def.talent = def.talent || {};
    def.res = def.res || [];
    FWO.registerKit(def);
  }

  // =========================================================================
  // 1 Mash Kyrielight
  K({
    key: 'mash', no: 1, name: 'Mash Kyrielight', cls: 'Shielder', path: 'Aegis', spd: 100, hp: 1250, atk: 480, def: 650,
    fx: { color: '#9b8cff', basic: 'bash', skill: 'barrier', np: 'wall' },
    basic: { name: 'Shield Bash', target: 'enemy', desc: '80% DEF to one enemy.', run: (E, u, t) => E.hit(u, t, 0.8, { stat: 'def' }) },
    skill: {
      name: 'Bulwark of Snowflakes', target: 'self', cost: 1, ai: 'shield',
      desc: 'Shield all allies (30% DEF + 200) for 2 turns; taunt for 1 turn.',
      run: (E, u) => { for (const a of E.allies(u)) E.shield(u, a, E.stat(u, 'def') * 0.3 + 200, 2); taunt(E, u, 1); },
    },
    np: {
      name: 'Lord Camelot', target: 'self', cost: 120,
      desc: 'Shield all allies (40% DEF + 300) and -20% DMG taken for 2 turns.',
      run: (E, u) => { for (const a of E.allies(u)) { E.shield(u, a, E.stat(u, 'def') * 0.4 + 300, 2); E.buff(u, a, 'reduce', { mods: { dmgTaken: -0.2 }, dur: 2 }); } },
    },
    talent: {
      name: 'Shield of Resolve', desc: 'When an ally with Mash\'s shield is hit, she follows up on the attacker for 60% DEF (once per enemy turn).',
      onAllyAttacked: (E, u, ally, attacker) => {
        const sh = E.status(ally, 'shield', u.id);
        if (!sh || !attacker.alive || E.flag(u, 'counterTurn') === E.S.turn) return;
        E.flag(u, 'counterTurn', E.S.turn);
        E.followup(u, 'Shield of Resolve', (E2, me) => E2.hit(me, attacker, 0.6, { stat: 'def', fx: 'bash' }));
      },
    },
  });

  // 2 Artoria Pendragon
  K({
    key: 'artoria', no: 2, name: 'Artoria Pendragon', cls: 'Saber', path: 'Calamity', spd: 102, hp: 1150, atk: 640, def: 520,
    passiveMods: { effRes: 0.15 },
    fx: { color: '#ffd24a', basic: 'slash', enh: 'wideslash', skill: 'charge', np: 'beam' },
    res: [{ key: 'mb', label: 'Mana Burst', max: 3 }],
    basic: { name: 'Sword of Victory', target: 'enemy', desc: '100% ATK to one enemy. +1 Mana Burst.', run: (E, u, t) => { E.hit(u, t, 1.0); E.addRes(u, 'mb', 1); } },
    enh: {
      name: 'Prana Strike', target: 'blast', desc: 'At 3 Mana Burst (uses all): 250% ATK main + 80% adjacent.',
      ready: (E, u) => E.res(u, 'mb') >= 3,
      run: (E, u, t) => { E.setRes(u, 'mb', 0); E.blast(u, t, 2.5, 0.8); E.energy(u, 15); },
    },
    skill: {
      name: 'Mana Burst', target: 'self', cost: 1, ai: 'buffSelf', desc: '+2 Mana Burst; +20% DMG for 2 turns.',
      run: (E, u) => { E.addRes(u, 'mb', 2); dmgUp(E, u, u, 0.2, 2); },
    },
    np: {
      name: 'Excalibur', target: 'all', cost: 130, desc: '220% ATK to all enemies; +60% DMG at 3 Mana Burst (not used up).',
      run: (E, u) => E.aoe(u, 2.2, { bonus: E.res(u, 'mb') >= 3 ? 0.6 : 0 }),
    },
    talent: { name: 'Mana Burst', desc: 'Basics build Mana Burst (max 3). Each Enhanced Basic restores 15 energy.' },
  });

  // 3 Artoria Pendragon (Alter)
  K({
    key: 'artoria_alter', no: 3, name: 'Artoria Pendragon (Alter)', cls: 'Saber', path: 'Madness', spd: 98, hp: 1300, atk: 660, def: 470,
    passiveMods: { effRes: 0.15 },
    fx: { color: '#b13cff', basic: 'heavyslash', skill: 'darkslash', np: 'darkbeam' },
    basic: { name: 'Black Blade', target: 'enemy', desc: '110% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.1) },
    skill: {
      name: 'Dark Mana Burst', target: 'blast', cost: { hp: 0.2 }, ai: 'attack',
      desc: 'Costs 20% current HP (no SP). 200% ATK main + 70% adjacent; team gains 1 SP.',
      run: (E, u, t) => { E.blast(u, t, 2.0, 0.7); E.sp(u.side, 1); },
    },
    np: {
      name: 'Excalibur Morgan', target: 'all', cost: 120, desc: '250% ATK to all enemies, then heal 20% max HP.',
      run: (E, u) => { E.aoe(u, 2.5); E.heal(u, u, u.maxHp * 0.2); },
    },
    talent: {
      name: 'Tyrant\'s Hunger', desc: '+4% DMG per 10% HP missing (max +32%). Heals 20% max HP after her NP.',
      dmgBonus: (E, u) => Math.min(0.32, 0.04 * missing10(u)),
    },
  });

  // 4 Artoria Pendragon (Lily)
  K({
    key: 'artoria_lily', no: 4, name: 'Artoria Pendragon (Lily)', cls: 'Saber', path: 'Conquest', spd: 96, hp: 1100, atk: 580, def: 500,
    passiveMods: { effRes: 0.15 },
    fx: { color: '#7fd0ff', basic: 'slash', enh: 'brightslash', skill: 'charge', np: 'lightpierce' },
    res: [{ key: 'journey', label: 'Journey', max: 5 }],
    basic: { name: 'Training Swing', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Knight\'s Oath', target: 'enemy', desc: 'At 5 Journey: 220% ATK to one enemy and heal 10% max HP (stacks stay).',
      ready: (E, u) => E.res(u, 'journey') >= 5,
      run: (E, u, t) => { E.hit(u, t, 2.2); E.heal(u, u, u.maxHp * 0.1); },
    },
    skill: {
      name: 'Hope of a Knight', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Heal self 15% max HP; +1 Journey; +15% ATK for 2 turns.',
      run: (E, u) => { E.heal(u, u, u.maxHp * 0.15); E.addRes(u, 'journey', 1); atkUp(E, u, u, 0.15, 2); },
    },
    np: { name: 'Caliburn', target: 'enemy', cost: 110, desc: '300% ATK to one enemy. +1 Journey.', run: (E, u, t) => { E.hit(u, t, 3.0); E.addRes(u, 'journey', 1); } },
    talent: {
      name: 'Journey', desc: '+1 Journey at the start of each of her turns (max 5). Each: +6% ATK and +2 SPD.',
      onTurnStart: (E, u) => E.addRes(u, 'journey', 1),
      statMods: (E, u) => ({ atkPct: 0.06 * (u.res.journey || 0), spd: 2 * (u.res.journey || 0) }),
    },
  });

  // 5 Nero Claudius
  K({
    key: 'nero', no: 5, name: 'Nero Claudius', cls: 'Saber', path: 'Conquest', spd: 104, hp: 1150, atk: 630, def: 500,
    passiveMods: { effRes: 0.10 },
    fx: { color: '#ff3b47', basic: 'slash', skill: 'roses', np: 'theater' },
    res: [{ key: 'encore', label: 'Encore', max: 3 }],
    basic: { name: 'Crimson Blade', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Imperial Privilege', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Heal self 20% max HP; +25% ATK for 2 turns.',
      run: (E, u) => { E.heal(u, u, u.maxHp * 0.2); atkUp(E, u, u, 0.25, 2); },
    },
    np: {
      name: 'Laus St. Claudius', target: 'enemy', cost: 130, desc: '320% ATK to one enemy; target -20% DEF for 2 turns.',
      run: (E, u, t) => { defDown(E, u, t, 0.2, 2); E.hit(u, t, 3.2); },
    },
    talent: {
      name: 'Encore', desc: '+1 Encore when an ally uses an NP (max 3). At 3, Nero acts again right away and resets (once per cycle).',
      onAllyAction: (E, u, ally, kind) => {
        if (kind !== 'np') return;
        E.addRes(u, 'encore', 1);
        if (E.res(u, 'encore') >= 3 && E.flag(u, 'encoreCycle') !== E.cycle()) {
          E.flag(u, 'encoreCycle', E.cycle()); E.setRes(u, 'encore', 0); E.extraTurn(u);
        }
      },
    },
  });

  // 6 Siegfried
  K({
    key: 'siegfried', no: 6, name: 'Siegfried', cls: 'Saber', path: 'Calamity', spd: 97, hp: 1350, atk: 560, def: 600,
    passiveMods: { effRes: 0.10 },
    fx: { color: '#5fae6e', basic: 'heavyslash', skill: 'wideslash', np: 'wave' },
    res: [{ key: 'blood', label: 'Dragon Blood', max: 4 }],
    basic: { name: 'Greatsword Slash', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Dragonslayer\'s Stand', target: 'blast', cost: 1, ai: 'attack', desc: '150% ATK main + 60% adjacent; taunt self for 1 turn.',
      run: (E, u, t) => { E.blast(u, t, 1.5, 0.6); taunt(E, u, 1); },
    },
    np: {
      name: 'Balmung', target: 'all', cost: 130, desc: '230% ATK to all enemies; +30% vs shielded targets; +50% at 4 Dragon Blood (uses all).',
      run: (E, u) => {
        const full = E.res(u, 'blood') >= 4;
        E.aoe(u, 2.3, { bonus: full ? 0.5 : 0 }, (x) => (E.has(x, 'shield') ? 0.3 : 0));
        if (full) E.setRes(u, 'blood', 0);
      },
    },
    talent: {
      name: 'Armor of Fafnir', desc: 'Takes 15% less DMG. +1 Dragon Blood when attacked (max 4).',
      statMods: () => ({ dmgTaken: -0.15 }),
      onAttacked: (E, u) => E.addRes(u, 'blood', 1),
    },
  });

  // 7 Gaius Julius Caesar
  K({
    key: 'caesar', no: 7, name: 'Gaius Julius Caesar', cls: 'Saber', path: 'Command', spd: 101, hp: 1150, atk: 560, def: 520,
    passiveMods: { effRes: 0.10 },
    fx: { color: '#e6b422', basic: 'stab', skill: 'command', np: 'goldslash' },
    res: [{ key: 'gold', label: 'Gold', max: 5 }],
    basic: { name: 'Gladius Strike', target: 'enemy', desc: '100% ATK to one enemy. +1 Gold.', run: (E, u, t) => { E.hit(u, t, 1.0); E.addRes(u, 'gold', 1); } },
    skill: {
      name: 'Military Tactics', target: 'allyOther', cost: 1, ai: 'buffAlly',
      desc: 'One ally +20% ATK for 2 turns. With 3+ Gold, spend 3 to also advance them 30%.',
      run: (E, u, t) => { atkUp(E, u, t, 0.2, 2); if (E.res(u, 'gold') >= 3) { E.addRes(u, 'gold', -3); E.advance(t, 0.3); } },
    },
    np: {
      name: 'Crocea Mors', target: 'enemy', cost: 120, desc: '260% ATK to one enemy; +2 Gold; all allies +10 energy.',
      run: (E, u, t) => { E.hit(u, t, 2.6); E.addRes(u, 'gold', 2); for (const a of E.allies(u)) if (a !== u) E.energy(a, 10); },
    },
    talent: {
      name: 'Spoils of War', desc: 'Gold (max 5): +1 per Basic, +1 when an ally KOs an enemy.',
      onAnyKO: (E, u, dead, killer) => { if (u.alive && killer && killer.side === u.side && dead.side !== u.side) E.addRes(u, 'gold', 1); },
    },
  });

  // 8 Altera
  K({
    key: 'altera', no: 8, name: 'Altera', cls: 'Saber', path: 'Calamity', spd: 103, hp: 1200, atk: 650, def: 470,
    passiveMods: { effRes: 0.10 },
    fx: { color: '#ff6fd8', basic: 'lash', enh: 'rainbow', skill: 'charge', np: 'photon' },
    res: [{ key: 'crest', label: 'Crest', max: 6 }],
    basic: { name: 'Photon Lash', target: 'enemy', desc: '2 hits of 55% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 2, 0.55) },
    enh: {
      name: 'Tears of the Star', target: 'blast', desc: 'At 6 Crests (uses all): 240% ATK main + 100% adjacent.',
      ready: (E, u) => E.res(u, 'crest') >= 6,
      run: (E, u, t) => { E.blast(u, t, 2.4, 1.0); E.setRes(u, 'crest', 0); },
    },
    skill: { name: 'Star Crest', target: 'self', cost: 1, ai: 'buffSelf', desc: '+20% ATK for 3 turns; +2 Crests.', run: (E, u) => { atkUp(E, u, u, 0.2, 3); E.addRes(u, 'crest', 2); } },
    np: { name: 'Photon Ray', target: 'all', cost: 130, desc: '240% ATK to all enemies; ignores enemy DEF buffs.', run: (E, u) => E.aoe(u, 2.4, { ignoreDefBuffs: true }) },
    talent: {
      name: 'Crest of the Star', desc: '+1 Crest per hit landed (max 6). Each Crest: attacks ignore 5% DEF.',
      onDealHit: (E, u, t, dmg) => { if (dmg > 0) E.addRes(u, 'crest', 1); },
      ignoreDef: (E, u) => 0.05 * (u.res.crest || 0),
    },
  });

  // 9 Gilles de Rais (Saber)
  K({
    key: 'gilles_saber', no: 9, name: 'Gilles de Rais (Saber)', cls: 'Saber', path: 'Command', spd: 99, hp: 1200, atk: 540, def: 540,
    passiveMods: { effRes: 0.10 },
    fx: { color: '#4f7cff', basic: 'slash', skill: 'banner', np: 'holyslash' },
    basic: { name: 'Commander\'s Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Tactics', target: 'self', cost: 1, ai: 'buffTeam', desc: 'All allies +15% ATK for 2 turns.', run: (E, u) => { for (const a of E.allies(u)) atkUp(E, u, a, 0.15, 2); } },
    np: {
      name: 'Saint\'s Gift', target: 'enemy', cost: 110, desc: '220% ATK to one enemy; all allies +10 energy.',
      run: (E, u, t) => { E.hit(u, t, 2.2); for (const a of E.allies(u)) if (a !== u) E.energy(a, 10); },
    },
    talent: {
      name: 'Marshal\'s Wrath', desc: 'When an ally is KO\'d, remaining allies get +15% ATK for the rest of the battle (max 2 stacks).',
      onAnyKO: (E, u, dead) => {
        if (!u.alive || dead.side !== u.side || dead.summon || dead === u) return;
        for (const a of E.allies(u)) E.buff(u, a, 'marshal', { mods: { atkPct: 0.15 }, perStack: true, max: 2, dur: null });
      },
    },
  });

  // 10 Chevalier d'Eon
  K({
    key: 'deon', no: 10, name: 'Chevalier d\'Eon', cls: 'Saber', path: 'Aegis', spd: 100, hp: 1300, atk: 500, def: 600,
    passiveMods: { effRes: 0.15 },
    fx: { color: '#8fb3ff', basic: 'thrust', enh: 'riposte', skill: 'guard', np: 'lilies' },
    res: [{ key: 'lys', label: 'Lys', max: 3 }],
    basic: { name: 'Rapier Thrust', target: 'enemy', desc: '90% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 0.9) },
    enh: {
      name: 'Riposte', target: 'enemy', desc: 'At 3 Lys (uses all): 200% ATK to one enemy; shield self 25% max HP for 2 turns.',
      ready: (E, u) => E.res(u, 'lys') >= 3,
      run: (E, u, t) => { E.setRes(u, 'lys', 0); E.hit(u, t, 2.0); E.shield(u, u, u.maxHp * 0.25, 2); },
    },
    skill: { name: 'Royal Guard', target: 'self', cost: 1, ai: 'taunt', desc: 'Taunt for 2 turns; +30% DEF for 2 turns.', run: (E, u) => { taunt(E, u, 2); defUp(E, u, u, 0.3, 2); } },
    np: {
      name: 'Fleur de Lys', target: 'self', cost: 120, desc: 'All enemies -20% ATK for 2 turns; the next enemy NP must target d\'Eon.',
      run: (E, u) => { for (const e of E.enemyServants(u)) atkDown(E, u, e, 0.2, 2); E.buff(u, u, 'lure', { dur: 3 }); },
    },
    talent: {
      name: 'Lys', desc: '+1 Lys when attacked while taunting (max 3). At 3, Basic becomes Riposte.',
      onAttacked: (E, u) => { if (E.has(u, 'taunt')) E.addRes(u, 'lys', 1); },
    },
  });

  // 11 EMIYA
  K({
    key: 'emiya', no: 11, name: 'EMIYA', cls: 'Archer', path: 'Calamity', spd: 102, hp: 1100, atk: 620, def: 490,
    fx: { color: '#d94a3a', basic: 'twinslash', skill: 'blades', np: 'bladeworld' },
    res: [{ key: 'blades', label: 'Blades', max: 8 }],
    basic: {
      name: 'Twin Blades', target: (E, u) => (E.has(u, 'reality_marble') ? 'blast' : 'enemy'),
      desc: '100% ATK to one enemy, +1 Blade. In Reality Marble: Blast (100% / 50%), +2 Blades.',
      run: (E, u, t) => {
        if (E.has(u, 'reality_marble')) { E.blast(u, t, 1.0, 0.5); E.addRes(u, 'blades', 2); } else { E.hit(u, t, 1.0); E.addRes(u, 'blades', 1); }
      },
    },
    skill: {
      name: 'Broken Phantasm', target: 'bounce', cost: 1, ai: 'attack', desc: 'Fires all Blades as Bounce hits of 40% ATK (at least 2).',
      run: (E, u) => { const n = Math.max(2, E.res(u, 'blades')); E.setRes(u, 'blades', 0); E.bounce(u, n, 0.4); },
    },
    np: {
      name: 'Unlimited Blade Works', target: 'self', cost: 140,
      desc: 'Reality Marble for 2 turns: Basic becomes Blast, and he fires 3 free Blades (Bounce, 40% each) at the end of each of his turns.',
      run: (E, u) => { E.buff(u, u, 'reality_marble', { dur: 2, cleansable: false }); E.bounce(u, 3, 0.4); },
    },
    talent: {
      name: 'Tracing', desc: '+1 Blade per Basic (max 8).',
      onTurnEnd: (E, u) => { if (E.has(u, 'reality_marble')) E.followup(u, 'Blade Rain', (E2, me) => E2.bounce(me, 3, 0.4, { fx: 'blades' })); },
    },
  });

  // 12 Gilgamesh
  K({
    key: 'gilgamesh', no: 12, name: 'Gilgamesh', cls: 'Archer', path: 'Calamity', spd: 100, hp: 1150, atk: 670, def: 470,
    fx: { color: '#ffcc33', basic: 'gates', skill: 'gatestorm', np: 'enuma' },
    res: [{ key: 'gates', label: 'Gates', max: 5 }],
    basic: {
      name: 'Treasure Volley', target: 'enemy', desc: '90% ATK to one enemy + 1 Bounce hit (20%) per Gate. Gates stay.',
      run: (E, u, t) => { E.hit(u, t, 0.9); const g = E.res(u, 'gates'); if (g) E.bounce(u, g, 0.2); },
    },
    skill: {
      name: 'Golden Rule', target: 'bounce', cost: 1, ai: 'attack', desc: 'Uses all Gates: (2 + Gates) Bounce hits of 50% ATK; +15 energy.',
      run: (E, u) => { const g = E.res(u, 'gates'); E.setRes(u, 'gates', 0); E.bounce(u, 2 + g, 0.5); E.energy(u, 15); },
    },
    np: {
      name: 'Enuma Elish', target: 'all', cost: 140, desc: '280% ATK to all enemies; +20% DMG per buff on each target (max +60%).',
      run: (E, u) => E.aoe(u, 2.8, {}, (x) => Math.min(0.6, 0.2 * E.buffCount(x))),
    },
    talent: { name: 'Gate of Babylon', desc: '+1 Gate at the start of each of his turns (max 5).', onTurnStart: (E, u) => E.addRes(u, 'gates', 1) },
  });

  // 13 Robin Hood
  K({
    key: 'robin', no: 13, name: 'Robin Hood', cls: 'Archer', path: 'Curse', spd: 104, hp: 1050, atk: 560, def: 480,
    fx: { color: '#4fbf4f', basic: 'arrow', skill: 'poisonarrow', np: 'yew' },
    basic: { name: 'Sniping Shot', target: 'enemy', desc: '100% ATK to one enemy; +1 Poison.', run: (E, u, t) => { E.hit(u, t, 1.0); poison(E, u, t, 1); } },
    skill: {
      name: 'Sabotage', target: 'blast', cost: 1, ai: 'attack', desc: '100% ATK main + 50% adjacent; +2 Poison on main, +1 on adjacent.',
      run: (E, u, t) => { const adj = E.adjacent(t); E.blast(u, t, 1.0, 0.5); poison(E, u, t, 2); for (const a of adj) poison(E, u, a, 1); },
    },
    np: {
      name: 'Yew Bow', target: 'enemy', cost: 120, desc: '200% ATK to one enemy, then instantly deal 75% of its remaining Poison damage (Poison stays).',
      run: (E, u, t) => {
        E.hit(u, t, 2.0);
        const p = E.status(t, 'poison');
        if (p && t.alive) { E.fx('poison', t); E.hit(u, t, 0, { flat: E.stat(u, 'atk') * 0.25 * p.stacks * (p.dur || 1) * 0.75, isDot: true, tag: 'Yew Bow' }); }
      },
    },
    talent: { name: 'Yew Poison', desc: 'Poison stacks per enemy (max 5); each deals 25% ATK at the start of that enemy\'s turn.' },
  });
  function poison(E, u, t, n) { if (t && t.alive) E.debuff(u, t, 'poison', { stacks: n, max: 5, dur: 3 }); }

  // 14 Atalante
  K({
    key: 'atalante', no: 14, name: 'Atalante', cls: 'Archer', path: 'Calamity', spd: 115, hp: 1000, atk: 590, def: 450,
    fx: { color: '#9ad94a', basic: 'arrow', skill: 'dash', np: 'arrowrain' },
    res: [{ key: 'hunt', label: 'Hunt', max: 3 }],
    basic: { name: 'Hunter\'s Arrow', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Arcadia Overrun', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Advance her own action 25%; +20% DMG for 2 turns.', run: (E, u) => { E.advance(u, 0.25); dmgUp(E, u, u, 0.2, 2); } },
    np: { name: 'Phoebus Catastrophe', target: 'bounce', cost: 120, desc: '8 Bounce hits of 45% ATK.', run: (E, u) => E.bounce(u, 8, 0.45) },
    talent: {
      name: 'Hunter\'s Pace', desc: '+1 Hunt each time she acts (max 3). At 3, uses all for a follow-up: 4 Bounce hits of 40% ATK.',
      onAfterAction: (E, u) => {
        E.addRes(u, 'hunt', 1);
        if (E.res(u, 'hunt') >= 3) { E.setRes(u, 'hunt', 0); E.followup(u, 'Hunter\'s Pace', (E2, me) => E2.bounce(me, 4, 0.4, { fx: 'arrow' })); }
      },
    },
  });

  // 15 Euryale
  K({
    key: 'euryale', no: 15, name: 'Euryale', cls: 'Archer', path: 'Curse', spd: 103, hp: 950, atk: 580, def: 450,
    passiveMods: { effRes: 0.10, critRate: -0.10 },
    fx: { color: '#ff8fc8', basic: 'arrow', skill: 'charm', np: 'gaze' },
    basic: { name: 'Goddess\'s Arrow', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Siren Song', target: 'enemy', cost: 1, ai: 'control', desc: 'Enthrall one enemy for 1 turn.', run: (E, u, t) => enthrall(E, u, t) },
    np: { name: 'Eye of the Euryale', target: 'enemy', cost: 120, desc: '260% ATK to one enemy; +100% DMG if it is Enthralled.', run: (E, u, t) => E.hit(u, t, 2.6, { bonus: E.has(t, 'enthralled') ? 1.0 : 0 }) },
    talent: { name: 'Enthrall', desc: 'Deals +20% DMG to Enthralled enemies.', dmgBonus: (E, u, t) => (t && E.has(t, 'enthralled') ? 0.2 : 0) },
  });
  function enthrall(E, u, t) { return E.debuff(u, t, 'enthralled', { dur: 1, mods: { dmgPct: -0.3 }, onExpire: 'ctrl' }); }

  // 16 Arash
  K({
    key: 'arash', no: 16, name: 'Arash', cls: 'Archer', path: 'Calamity', spd: 98, hp: 1200, atk: 600, def: 520,
    fx: { color: '#4ad0e0', basic: 'arrow', skill: 'charge', np: 'stella' },
    basic: { name: 'Bow Shot', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Toughness', target: 'self', cost: 1, ai: 'buffSelf', desc: '+30% DEF and +20% ATK for 2 turns.',
      run: (E, u) => { defUp(E, u, u, 0.3, 2); atkUp(E, u, u, 0.2, 2); },
    },
    np: {
      name: 'Stella', target: 'all', cost: 100, desc: '330% ATK to all enemies. Arash is then KO\'d and can\'t be revived.',
      run: (E, u) => { E.aoe(u, 3.3); u.noRevive = true; E.kill(u, null); },
    },
    talent: {
      name: 'Last Stand', desc: 'When Arash is KO\'d for any reason, all allies gain 30 energy.',
      onAnyKO: (E, u, dead) => { if (dead === u) for (const a of E.allies(u)) E.energy(a, 30); },
    },
  });

  // 17 Cú Chulainn
  K({
    key: 'cu', no: 17, name: 'Cú Chulainn', cls: 'Lancer', path: 'Conquest', spd: 106, hp: 1200, atk: 610, def: 500,
    fx: { color: '#3d6dff', basic: 'thrust', enh: 'pierce', skill: 'rune', np: 'spear' },
    res: [{ key: 'runes', label: 'Runes', max: 3 }],
    basic: { name: 'Spear Thrust', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Piercing Thrust', target: 'enemy', desc: 'At 3 Runes (uses all): 220% ATK to one enemy; cleanse 1 debuff from self.',
      ready: (E, u) => E.res(u, 'runes') >= 3,
      run: (E, u, t) => { E.setRes(u, 'runes', 0); E.hit(u, t, 2.2); E.cleanse(u, 1); },
    },
    skill: {
      name: 'Disengage', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Heal self 15% max HP; cleanse 1 debuff; +15% DEF for 2 turns.',
      run: (E, u) => { E.heal(u, u, u.maxHp * 0.15); E.cleanse(u, 1); defUp(E, u, u, 0.15, 2); },
    },
    np: {
      name: 'Gáe Bolg', target: 'enemy', cost: 120, desc: '320% ATK to one enemy; it can\'t be healed for 2 turns.',
      run: (E, u, t) => { E.hit(u, t, 3.2); E.debuff(u, t, 'healblock', { dur: 2 }); },
    },
    talent: {
      name: 'Battle Continuation', desc: 'Once per battle, survive a lethal hit with 30% HP. +1 Rune when attacked (max 3); at 3, Basic becomes Enhanced.',
      onAttacked: (E, u) => E.addRes(u, 'runes', 1),
      onLethal: (E, u) => { if (E.flag(u, 'bc')) return false; E.flag(u, 'bc', true); u.hp = Math.round(u.maxHp * 0.3); return 'Battle Continuation'; },
    },
  });

  // 18 Elisabeth Báthory
  K({
    key: 'elisabeth', no: 18, name: 'Elisabeth Báthory', cls: 'Lancer', path: 'Curse', spd: 101, hp: 1150, atk: 570, def: 500,
    fx: { color: '#ff5fa2', basic: 'thrust', skill: 'sound', np: 'concert' },
    basic: { name: 'Idol Strike', target: 'enemy', desc: '100% ATK to one enemy; +1 Earache.', run: (E, u, t) => { E.hit(u, t, 1.0); earache(E, u, t, 1); } },
    skill: {
      name: 'Torture Technique', target: 'enemy', cost: 1, ai: 'debuff', desc: 'One enemy -20% DEF for 2 turns; +1 Earache.',
      run: (E, u, t) => { defDown(E, u, t, 0.2, 2); earache(E, u, t, 1); },
    },
    np: {
      name: 'Báthory Erzsébet', target: 'all', cost: 120, desc: '200% ATK to all enemies, +15% per Earache on each; then +1 Earache on all.',
      run: (E, u) => { const list = E.enemies(u); E.aoe(u, 2.0, {}, (x) => 0.15 * E.stacks(x, 'earache')); for (const x of list) earache(E, u, x, 1); },
    },
    talent: { name: 'Encore Stage', desc: 'Earache: max 3 per enemy, -8% DEF each, 3 turns. When an enemy reaches 3, she gains 20 energy (once per enemy per cycle).' },
  });
  function earache(E, u, t, n) {
    if (!t || !t.alive) return;
    const s = E.debuff(u, t, 'earache', { stacks: n, max: 3, dur: 3, perStack: true, mods: { defPct: -0.08 } });
    if (s && s.stacks >= 3) {
      const k = 'ea_' + t.id;
      if (E.flag(u, k) !== E.cycle()) { E.flag(u, k, E.cycle()); E.energy(u, 20); }
    }
  }

  // 19 Musashibō Benkei
  K({
    key: 'benkei', no: 19, name: 'Musashibō Benkei', cls: 'Lancer', path: 'Aegis', spd: 96, hp: 1400, atk: 500, def: 620,
    fx: { color: '#c9a36a', basic: 'sweep', skill: 'guard', np: 'arhats' },
    basic: { name: 'Naginata Sweep', target: 'blast', desc: '90% ATK main + 40% adjacent.', run: (E, u, t) => E.blast(u, t, 0.9, 0.4) },
    skill: { name: 'Warrior Monk\'s Vow', target: 'self', cost: 1, ai: 'taunt', desc: 'Taunt for 2 turns; +25% DEF for 2 turns.', run: (E, u) => { taunt(E, u, 2); defUp(E, u, u, 0.25, 2); } },
    np: {
      name: 'Five Hundred Arhats', target: 'all', cost: 120, desc: '180% ATK to all enemies; delay all enemies 15%.',
      run: (E, u) => { const l = E.enemies(u); E.aoe(u, 1.8); for (const x of l) E.delay(x, 0.15); },
    },
    talent: {
      name: 'Standing Death', desc: 'The first time he would be KO\'d, he stays at 1 HP and taunts for 1 turn; then he falls.',
      onLethal: (E, u) => {
        if (E.flag(u, 'stood')) return false;
        E.flag(u, 'stood', true); u.hp = 1;
        E.buff(u, u, 'standing', { dur: 1, cleansable: false, onExpire: 'standing' }); taunt(E, u, 1);
        return 'Standing Death';
      },
    },
  });

  // 20 Cú Chulainn (Prototype)
  K({
    key: 'cu_proto', no: 20, name: 'Cú Chulainn (Prototype)', cls: 'Lancer', path: 'Conquest', spd: 103, hp: 1200, atk: 630, def: 490,
    fx: { color: '#e0453d', basic: 'thrust', enh: 'pierce', skill: 'rune', np: 'spear' },
    res: [{ key: 'vow', label: 'Vow', max: 3 }],
    basic: { name: 'Spear Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Spear of Ruin', target: 'enemy', desc: 'At 3 Vows (uses all): 300% ATK to one enemy; ignores shields.',
      ready: (E, u) => E.res(u, 'vow') >= 3,
      run: (E, u, t) => { E.setRes(u, 'vow', 0); E.hit(u, t, 3.0, { ignoreShield: true }); },
    },
    skill: { name: 'Rune Magic', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Taunt for 1 turn; +20% ATK for 2 turns.', run: (E, u) => { taunt(E, u, 1); atkUp(E, u, u, 0.2, 2); } },
    np: { name: 'Gáe Bolg Alternative', target: 'enemy', cost: 130, desc: '330% ATK to one enemy; pierces Invincible.', run: (E, u, t) => E.hit(u, t, 3.3, { pierce: true }) },
    talent: {
      name: 'Hound\'s Vow', desc: '+1 Vow when targeted by an enemy single-target attack (max 3). At 3, Basic becomes Spear of Ruin.',
      onTargeted: (E, u, attacker, cur) => { if (cur.ttype === 'enemy') E.addRes(u, 'vow', 1); },
    },
  });

  // 21 Leonidas I
  K({
    key: 'leonidas', no: 21, name: 'Leonidas I', cls: 'Lancer', path: 'Aegis', spd: 94, hp: 1450, atk: 450, def: 640,
    fx: { color: '#d9a13a', basic: 'thrust', enh: 'push', skill: 'guard', np: 'phalanx' },
    res: [{ key: 'phalanx', label: 'Phalanx', max: 4 }],
    basic: { name: 'Spear Line', target: 'enemy', desc: '90% DEF to one enemy.', run: (E, u, t) => E.hit(u, t, 0.9, { stat: 'def' }) },
    enh: {
      name: 'Spartan Push', target: 'enemy', desc: 'At 4 Phalanx (uses all): 200% DEF to one enemy; delay it 20%.',
      ready: (E, u) => E.res(u, 'phalanx') >= 4,
      run: (E, u, t) => { E.setRes(u, 'phalanx', 0); E.hit(u, t, 2.0, { stat: 'def' }); E.delay(t, 0.2); },
    },
    skill: { name: 'Hold the Line', target: 'self', cost: 1, ai: 'taunt', desc: 'Taunt for 2 turns; +20% DEF for 2 turns.', run: (E, u) => { taunt(E, u, 2); defUp(E, u, u, 0.2, 2); } },
    np: {
      name: 'Thermopylae Enomotia', target: 'self', cost: 110, desc: 'Taunt for 2 turns; +40% DEF self; all allies -15% DMG taken for 2 turns.',
      run: (E, u) => { taunt(E, u, 2); defUp(E, u, u, 0.4, 2); for (const a of E.allies(u)) E.buff(u, a, 'reduce', { mods: { dmgTaken: -0.15 }, dur: 2 }); },
    },
    talent: {
      name: 'Phalanx', desc: '+1 Phalanx when an ally is attacked while he taunts (max 4). Each: all allies +5% DEF.',
      onAllyAttacked: (E, u) => { if (E.has(u, 'taunt')) E.addRes(u, 'phalanx', 1); },
      aura: (E, u) => ({ defPct: 0.05 * (u.res.phalanx || 0) }),
    },
  });

  // 22 Romulus
  K({
    key: 'romulus', no: 22, name: 'Romulus', cls: 'Lancer', path: 'Command', spd: 100, hp: 1250, atk: 570, def: 520,
    fx: { color: '#c0392b', basic: 'thrust', skill: 'roots', np: 'treeburst' },
    res: [{ key: 'rome', label: 'Rome', max: 6 }],
    basic: { name: 'Branch Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Seven Hills', target: 'allyOther', cost: 1, ai: 'buffAlly', desc: 'One ally +20% ATK and +10 SPD for 2 turns.',
      run: (E, u, t) => { atkUp(E, u, t, 0.2, 2); E.buff(u, t, 'spd_up', { mods: { spd: 10 }, dur: 2 }); },
    },
    np: {
      name: 'Magna Voluisse Magnum', target: 'all', cost: 130, desc: '220% ATK to all enemies; all allies +15% ATK for 2 turns.',
      run: (E, u) => { E.aoe(u, 2.2); for (const a of E.allies(u)) atkUp(E, u, a, 0.15, 2); },
    },
    talent: {
      name: 'Roots of Rome', desc: '+1 when any ally acts (max 6). At 6, uses all: allies +10% DMG for 2 turns and +1 SP (once per cycle).',
      onTeamAction: (E, u) => {
        E.addRes(u, 'rome', 1);
        if (E.res(u, 'rome') >= 6 && E.flag(u, 'romeCycle') !== E.cycle()) {
          E.flag(u, 'romeCycle', E.cycle()); E.setRes(u, 'rome', 0);
          for (const a of E.allies(u)) dmgUp(E, u, a, 0.1, 2);
          E.sp(u.side, 1);
        }
      },
    },
  });

  // 23 Medusa
  K({
    key: 'medusa', no: 23, name: 'Medusa', cls: 'Rider', path: 'Legend', spd: 104, hp: 1100, atk: 590, def: 460,
    fx: { color: '#a05cff', basic: 'chain', skill: 'eyes', np: 'comet' },
    res: [{ key: 'peg', label: 'Pegasus SPD', max: 130, start: 90, hidden: true }],
    basic: { name: 'Chain Dagger', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Mystic Eyes', target: 'enemy', cost: 1, ai: 'debuff', desc: 'One enemy -20% SPD for 2 turns; Pegasus +10 SPD and advances 30%.',
      run: (E, u, t) => {
        E.debuff(u, t, 'spd_down', { mods: { spdPct: -0.2 }, dur: 2 });
        E.addRes(u, 'peg', 10);
        for (const p of E.summonsOf(u, 'pegasus')) { p.base.spd = E.res(u, 'peg'); E.advance(p, 0.3); }
      },
    },
    np: {
      name: 'Bellerophon', target: 'all', cost: 130, desc: '240% ATK to all enemies; Pegasus acts right after.',
      run: (E, u) => { E.aoe(u, 2.4); for (const p of E.summonsOf(u, 'pegasus')) E.extraTurn(p); },
    },
    talent: {
      name: 'Pegasus', desc: 'Pegasus joins at battle start: acts at SPD 90 (+10 per Mystic Eyes, max 130) for 2 Bounce hits of 50% ATK. Can\'t be targeted; leaves if Medusa falls.',
      onBattleStart: (E, u) => { const p = E.summon(u, 'pegasus'); if (p) p.base.spd = E.res(u, 'peg'); },
    },
    summons: {
      pegasus: {
        name: 'Pegasus', spd: 90, hpPct: 0.3, untargetable: true, actName: 'Pegasus Charge', actDesc: '2 Bounce hits of 50% Medusa ATK.', fx: 'wing',
        act: (E, s) => E.bounce(s, 2, 0.5, { fx: 'wing' }),
      },
    },
  });

  // 24 Saint Georgios
  K({
    key: 'georgios', no: 24, name: 'Saint Georgios', cls: 'Rider', path: 'Aegis', spd: 98, hp: 1400, atk: 460, def: 630,
    fx: { color: '#d8e4ff', basic: 'thrust', skill: 'guard', np: 'ascalon' },
    basic: { name: 'Ascalon Strike', target: 'enemy', desc: '80% DEF to one enemy.', run: (E, u, t) => E.hit(u, t, 0.8, { stat: 'def' }) },
    skill: {
      name: 'Protection of the Faith', target: 'allyOther', cost: 1, ai: 'guard', desc: 'Guard one ally for 2 turns; shield self 20% max HP.',
      run: (E, u, t) => { if (t !== u) E.buff(u, t, 'guarded', { dur: 2 }); E.shield(u, u, u.maxHp * 0.2, 2); },
    },
    np: {
      name: 'Ascalon', target: 'enemy', cost: 110, desc: '200% DEF to one enemy; remove 1 buff; -20% ATK for 2 turns.',
      run: (E, u, t) => { E.dispel(t, 1); E.hit(u, t, 2.0, { stat: 'def' }); atkDown(E, u, t, 0.2, 2); },
    },
    talent: { name: 'Guardian\'s Oath', desc: 'A Guarded ally passes half of the damage it takes to Georgios, who gains 5 energy per redirected hit.' },
  });

  // 25 Edward Teach
  K({
    key: 'teach', no: 25, name: 'Edward Teach', cls: 'Rider', path: 'Curse', spd: 99, hp: 1250, atk: 600, def: 480,
    fx: { color: '#6b4a2b', basic: 'gunslash', skill: 'plunder', np: 'cannons' },
    basic: { name: 'Pistol & Cutlass', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Voyager of the Storm', target: 'enemy', cost: 1, ai: 'attack', desc: '150% ATK to one enemy; steal 1 buff.', run: (E, u, t) => { E.steal(u, t, 1); E.hit(u, t, 1.5); } },
    np: {
      name: 'Queen Anne\'s Revenge', target: 'all', cost: 130, desc: '230% ATK to all enemies; steal 1 buff from up to 2 enemies.',
      run: (E, u) => { let n = 0; for (const x of E.enemies(u)) { if (n >= 2) break; if (E.buffCount(x)) { E.steal(u, x, 1); n++; } } E.aoe(u, 2.3); },
    },
    talent: { name: 'Plunder', desc: 'Stolen buffs keep their time. +5% DMG per buff Teach holds (max +25%).', dmgBonus: (E, u) => Math.min(0.25, 0.05 * E.buffCount(u)) },
  });

  // 26 Boudica
  K({
    key: 'boudica', no: 26, name: 'Boudica', cls: 'Rider', path: 'Grace', spd: 99, hp: 1300, atk: 470, def: 580,
    fx: { color: '#6fd17a', basic: 'slash', skill: 'heal', np: 'chariot' },
    res: [{ key: 'veng', label: 'Vengeance', max: 5 }],
    basic: { name: 'Rebel\'s Sword', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Battle Cry of Victory', target: 'ally', cost: 1, ai: 'heal', desc: 'Heal one ally 15% max HP (+5% per Vengeance, uses all); +15% DEF for 2 turns.',
      run: (E, u, t) => { const v = E.res(u, 'veng'); E.setRes(u, 'veng', 0); E.heal(u, t, t.maxHp * (0.15 + 0.05 * v)); defUp(E, u, t, 0.15, 2); },
    },
    np: {
      name: 'Chariot of Boudica', target: 'team', cost: 120, desc: 'All allies +25% DEF for 3 turns; heal all allies 10% max HP.',
      run: (E, u) => { for (const a of E.allies(u)) { defUp(E, u, a, 0.25, 3); E.heal(u, a, a.maxHp * 0.1); } },
    },
    talent: { name: 'Vengeance', desc: '+1 when an ally is attacked (max 5).', onAllyAttacked: (E, u) => E.addRes(u, 'veng', 1) },
  });

  // 27 Ushiwakamaru
  K({
    key: 'ushiwaka', no: 27, name: 'Ushiwakamaru', cls: 'Rider', path: 'Conquest', spd: 112, hp: 1050, atk: 620, def: 450,
    fx: { color: '#8fe3ff', basic: 'twinslash', skill: 'dash', np: 'leaps' },
    basic: { name: 'Swift Cut', target: 'enemy', desc: '2 hits of 55% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 2, 0.55) },
    skill: {
      name: 'Tengu Strategy', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Advance her own action 30%; all allies +5 energy.',
      run: (E, u) => { E.advance(u, 0.3); for (const a of E.allies(u)) E.energy(a, 5); },
    },
    np: { name: 'Dan-no-Ura Hassō', target: 'enemy', cost: 120, desc: '8 hits of 40% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 8, 0.4) },
    talent: {
      name: 'Eight Leaps', desc: 'When she KOs an enemy, she acts again right away (once per cycle).',
      onAnyKO: (E, u, dead, killer) => { if (killer === u && u.alive && dead.side !== u.side && !dead.summon && E.flag(u, 'leapCycle') !== E.cycle()) { E.flag(u, 'leapCycle', E.cycle()); E.extraTurn(u); } },
    },
  });

  // 28 Alexander
  K({
    key: 'alexander', no: 28, name: 'Alexander', cls: 'Rider', path: 'Command', spd: 110, hp: 1100, atk: 560, def: 480,
    fx: { color: '#e04a2a', basic: 'slash', skill: 'command', np: 'gallop' },
    basic: { name: 'Prince\'s Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Charisma of the Young King', target: 'team', cost: 1, ai: 'buffTeam', desc: 'All allies +15% ATK and +8 SPD for 2 turns.',
      run: (E, u) => { for (const a of E.allies(u)) { atkUp(E, u, a, 0.15, 2); E.buff(u, a, 'spd_up', { mods: { spd: 8 }, dur: 2 }); } },
    },
    np: { name: 'Bucephalus', target: 'enemy', cost: 110, desc: '220% ATK to one enemy; Alexander advances 50%.', run: (E, u, t) => { E.hit(u, t, 2.2); E.advance(u, 0.5); } },
    talent: {
      name: 'Bucephalus\' Charge', desc: 'When Alexander acts, the ally next on the timeline advances 10%.',
      onAfterAction: (E, u) => {
        const nx = E.allies(u).filter((a) => a !== u).sort((a, b) => a.av - b.av)[0];
        if (nx) E.advance(nx, 0.1);
      },
    },
  });

  // 29 Marie Antoinette
  K({
    key: 'marie', no: 29, name: 'Marie Antoinette', cls: 'Rider', path: 'Grace', spd: 101, hp: 1200, atk: 440, def: 540,
    fx: { color: '#9fe6ff', basic: 'sparkle', skill: 'heal', np: 'crystal' },
    basic: {
      name: 'Royal Step', target: 'enemy', desc: '90% ATK to one enemy; heal the lowest-HP ally 5% of Marie\'s max HP.',
      run: (E, u, t) => { E.hit(u, t, 0.9); const a = lowestHpAlly(E, u); if (a) E.heal(u, a, u.maxHp * 0.05); },
    },
    skill: {
      name: 'Beauty of the Queen', target: 'ally', cost: 1, ai: 'heal', desc: 'Heal one ally 20% max HP; cleanse 1 debuff.',
      run: (E, u, t) => { E.heal(u, t, t.maxHp * 0.2); E.cleanse(t, 1); },
    },
    np: {
      name: 'Guillotine Breaker', target: 'team', cost: 130, desc: 'Heal all allies 25% max HP; cleanse all debuffs.',
      run: (E, u) => { for (const a of E.allies(u)) { E.heal(u, a, a.maxHp * 0.25); E.cleanse(a); } },
    },
    talent: {
      name: 'Glass Petals', desc: 'Allies she heals gain 1 Petal (max 3, 3 turns): -5% DMG taken each.',
      onHeal: (E, u, t) => E.buff(u, t, 'petal', { stacks: 1, max: 3, dur: 3, perStack: true, mods: { dmgTaken: -0.05 } }),
    },
  });

  // 30 Martha
  K({
    key: 'martha', no: 30, name: 'Martha', cls: 'Rider', path: 'Grace', spd: 100, hp: 1250, atk: 560, def: 520,
    fx: { color: '#7fe0b0', basic: 'staff', enh: 'fist', skill: 'heal', np: 'dragonwave' },
    res: [{ key: 'dev', label: 'Devotion', max: 3 }],
    basic: { name: 'Staff Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Holy Fist', target: 'enemy', desc: 'At 3 Devotion (uses all): 230% ATK to one enemy; heal all allies 8% of Martha\'s max HP.',
      ready: (E, u) => E.res(u, 'dev') >= 3,
      run: (E, u, t) => { E.setRes(u, 'dev', 0); E.hit(u, t, 2.3); u.flags.noDev = true; for (const a of E.allies(u)) E.heal(u, a, u.maxHp * 0.08); u.flags.noDev = false; },
    },
    skill: { name: 'Miracle of the Saint', target: 'ally', cost: 1, ai: 'heal', desc: 'Heal one ally 18% max HP.', run: (E, u, t) => E.heal(u, t, t.maxHp * 0.18) },
    np: {
      name: 'Tarasque', target: 'all', cost: 130, desc: '220% ATK to all enemies; heal all allies 10% max HP.',
      run: (E, u) => { E.aoe(u, 2.2); for (const a of E.allies(u)) E.heal(u, a, a.maxHp * 0.1); },
    },
    talent: {
      name: 'Holy Fist', desc: '+1 Devotion each time she heals (max 3). At 3, Basic becomes Holy Fist.',
      onAfterAction: (E, u, kind) => { if (u.flags.healedThisAction) { E.addRes(u, 'dev', 1); u.flags.healedThisAction = false; } },
      onHeal: (E, u) => { if (!u.flags.noDev) u.flags.healedThisAction = true; },
    },
  });

  // 31 Medea
  K({
    key: 'medea', no: 31, name: 'Medea', cls: 'Caster', path: 'Curse', spd: 102, hp: 1000, atk: 600, def: 460,
    fx: { color: '#7a4dff', basic: 'bolt', skill: 'runes', np: 'rulebreaker' },
    basic: { name: 'Magic Bolt', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Divine Words', target: 'blast', cost: 1, ai: 'attack', desc: '120% ATK main + 50% adjacent; remove 1 buff from each; +20 energy.',
      run: (E, u, t) => { for (const x of [t].concat(E.adjacent(t))) E.dispel(x, 1); E.blast(u, t, 1.2, 0.5); E.energy(u, 20); },
    },
    np: {
      name: 'Rule Breaker', target: 'enemy', cost: 130, desc: 'Remove all buffs, shields and Invincible from one enemy, then 260% ATK.',
      run: (E, u, t) => { E.dispel(t, null, { all: true }); E.remove(t, 'invincible'); E.hit(u, t, 2.6); },
    },
    talent: {
      name: 'Rule Breaker', desc: 'Each of her actions removes 1 buff from the main target.',
      onAfterAction: (E, u, kind, cur) => { if (cur.main != null) { const t = E.unit(cur.main); if (t && t.alive && t.side !== u.side) E.dispel(t, 1); } },
    },
  });

  // 32 Gilles de Rais (Caster)
  K({
    key: 'gilles_caster', no: 32, name: 'Gilles de Rais (Caster)', cls: 'Caster', path: 'Legend', spd: 95, hp: 1150, atk: 540, def: 480,
    fx: { color: '#3a8f8f', basic: 'tentacle', skill: 'summon', np: 'abyss' },
    basic: {
      name: 'Spellbook Lash', target: 'enemy', desc: '90% ATK to one enemy; summon 1 Horror if he has fewer than 3.',
      run: (E, u, t) => { E.hit(u, t, 0.9); if (E.summonsOf(u, 'horror').length < 3) E.summon(u, 'horror'); },
    },
    skill: {
      name: 'Mental Pollution', target: 'self', cost: 1, ai: 'summon', desc: 'Summon 2 Horrors (max 3); all Horrors +20% DMG for 2 turns.',
      run: (E, u) => { for (let i = 0; i < 2; i++) if (E.summonsOf(u, 'horror').length < 3) E.summon(u, 'horror'); for (const h of E.summonsOf(u, 'horror')) dmgUp(E, u, h, 0.2, 2); },
    },
    np: {
      name: 'Prelati\'s Spellbook', target: 'all', cost: 120, desc: 'All Horrors act immediately; all enemies -15% DEF for 2 turns.',
      run: (E, u) => { for (const e of E.enemyServants(u)) defDown(E, u, e, 0.15, 2); for (const h of E.summonsOf(u, 'horror')) E.actNow(h); },
    },
    talent: { name: 'Sea Horrors', desc: 'Up to 3 Horrors: SPD 80, 40% ATK single, 15% of his max HP each, can be targeted.' },
    summons: {
      horror: {
        name: 'Sea Horror', spd: 80, hpPct: 0.15, actName: 'Horror Grasp', actDesc: '40% Gilles ATK to one enemy.', fx: 'tentacle', vanishWithOwner: false,
        act: (E, s) => { const l = E.enemies(s); const tt = l.filter((x) => E.has(x, 'taunt')); const pool = tt.length ? tt : l; const t = pool[Math.floor(E.rand() * pool.length)]; if (t) E.hit(s, t, 0.4, { fx: 'tentacle' }); },
      },
    },
  });

  // 33 Hans Christian Andersen
  K({
    key: 'andersen', no: 33, name: 'Hans Christian Andersen', cls: 'Caster', path: 'Command', spd: 104, hp: 1000, atk: 420, def: 470,
    fx: { color: '#5aa0e6', basic: 'ink', skill: 'pages', np: 'storybook' },
    basic: { name: 'Inkwell Jab', target: 'enemy', desc: '80% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 0.8) },
    skill: {
      name: 'Human Observation', target: 'allyOther', cost: 1, ai: 'energyAlly', desc: 'One ally +30 energy and +15% Effect RES for 2 turns.',
      run: (E, u, t) => { E.energy(t, 30); E.buff(u, t, 'res_up', { mods: { effRes: 0.15 }, dur: 2 }); },
    },
    np: {
      name: 'Märchen Meines Lebens', target: 'team', cost: 140, desc: 'All allies +20 energy, +20% DMG for 2 turns, heal 10% max HP.',
      run: (E, u) => { for (const a of E.allies(u)) { if (a !== u) E.energy(a, 20); dmgUp(E, u, a, 0.2, 2); E.heal(u, a, a.maxHp * 0.1); } },
    },
    talent: {
      name: 'Monologue', desc: 'At the start of each of his turns, the ally with the lowest energy gains 10 energy.',
      onTurnStart: (E, u) => { const a = E.allies(u).filter((x) => x !== u).sort((x, y) => x.energy / x.maxEnergy - y.energy / y.maxEnergy)[0]; if (a) E.energy(a, 10); },
    },
  });

  // 34 William Shakespeare
  K({
    key: 'shakespeare', no: 34, name: 'William Shakespeare', cls: 'Caster', path: 'Curse', spd: 103, hp: 1000, atk: 520, def: 460,
    fx: { color: '#c79a4a', basic: 'quill', skill: 'scripts', np: 'folio' },
    basic: { name: 'Quill Jab', target: 'enemy', desc: '90% ATK to one enemy; apply Script.', run: (E, u, t) => { E.hit(u, t, 0.9); script(E, u, t); } },
    skill: { name: 'Dramatic Twist', target: 'all', cost: 1, ai: 'debuffAll', desc: 'Apply Script to all enemies.', run: (E, u) => { for (const x of E.enemies(u)) script(E, u, x); } },
    np: {
      name: 'First Folio', target: 'all', cost: 120, desc: '180% ATK to all enemies; enemies with Script are delayed 20%.',
      run: (E, u) => { const l = E.enemies(u); E.aoe(u, 1.8); for (const x of l) if (x.alive && E.has(x, 'script')) E.delay(x, 0.2); },
    },
    talent: { name: 'Script', desc: 'A Scripted enemy takes 60% of his ATK the next time it acts, then the Script ends (1 per enemy).' },
  });
  function script(E, u, t) { if (t && t.alive && !E.has(t, 'script')) E.debuff(u, t, 'script', { dur: null }); }

  // 35 Mephistopheles
  K({
    key: 'mephisto', no: 35, name: 'Mephistopheles', cls: 'Caster', path: 'Curse', spd: 106, hp: 1000, atk: 590, def: 450,
    fx: { color: '#ff7a3d', basic: 'scissors', skill: 'bombs', np: 'detonate' },
    basic: { name: 'Scissor Snip', target: 'enemy', desc: '100% ATK to one enemy; +1 Bomb.', run: (E, u, t) => { E.hit(u, t, 1.0); bomb(E, u, t, 1); } },
    skill: { name: 'Curse', target: 'enemy', cost: 1, ai: 'debuff', desc: '+2 Bombs on one enemy; -10% DEF for 2 turns.', run: (E, u, t) => { bomb(E, u, t, 2); defDown(E, u, t, 0.1, 2); } },
    np: {
      name: 'Ticktock Bomb', target: 'all', cost: 120, desc: 'Detonate every Bomb on every enemy now at 150% damage.',
      run: (E, u) => {
        for (const x of E.enemies(u)) {
          const b = E.status(x, 'bomb');
          if (!b) continue;
          const n = b.stacks;
          E.remove(x, 'bomb');
          E.fx('bomb', x);
          E.hit(u, x, 0, { flat: E.stat(u, 'atk') * 0.6 * 1.5 * n, isDot: true, tag: 'Ticktock Bomb' });
        }
      },
    },
    talent: { name: 'Curse Bombs', desc: 'Max 3 per enemy. Bombs explode for 60% ATK each at the end of that enemy\'s 2nd turn after landing.' },
  });
  function bomb(E, u, t, n) { if (t && t.alive) E.debuff(u, t, 'bomb', { stacks: n, max: 3, dur: 2, onExpire: 'bomb' }); }

  // 36 Mozart
  K({
    key: 'mozart', no: 36, name: 'Wolfgang Amadeus Mozart', cls: 'Caster', path: 'Command', spd: 108, hp: 1000, atk: 430, def: 460,
    fx: { color: '#e8d27a', basic: 'baton', skill: 'notes', np: 'requiem' },
    res: [{ key: 'notes', label: 'Notes', max: 4 }],
    basic: { name: 'Baton Flick', target: 'enemy', desc: '80% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 0.8) },
    skill: {
      name: 'Sonata', target: 'allyOther', cost: 1, ai: 'buffAlly', desc: 'One ally +25% ATK for 2 turns. At 4 Notes (uses all), also advance them 25%.',
      run: (E, u, t) => { atkUp(E, u, t, 0.25, 2); if (E.res(u, 'notes') >= 4) { E.setRes(u, 'notes', 0); E.advance(t, 0.25); } },
    },
    np: {
      name: 'Requiem for Death', target: 'all', cost: 120, desc: 'All enemies -15% ATK and -15% DEF for 2 turns.',
      run: (E, u) => { for (const x of E.enemyServants(u)) { atkDown(E, u, x, 0.15, 2); defDown(E, u, x, 0.15, 2); } },
    },
    talent: { name: 'Tempo', desc: '+1 Note when any ally acts (max 4).', onTeamAction: (E, u) => E.addRes(u, 'notes', 1) },
  });

  // 37 Zhuge Liang (Lord El-Melloi II)
  K({
    key: 'zhuge', no: 37, name: 'Zhuge Liang (Lord El-Melloi II)', cls: 'Caster', path: 'Command', spd: 107, hp: 1050, atk: 450, def: 480,
    fx: { color: '#e05a5a', basic: 'bolt', skill: 'formation', np: 'eightgates' },
    basic: { name: 'Strategist\'s Strike', target: 'enemy', desc: '80% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 0.8) },
    skill: {
      name: 'Discerning Eye', target: 'allyOther', cost: 1, ai: 'energyAlly', desc: 'One ally +30 energy, +20% DMG for 2 turns, advance 15%. Not the same ally twice in a row.',
      run: (E, u, t) => { E.energy(t, 30); dmgUp(E, u, t, 0.2, 2); E.advance(t, 0.15); E.flag(u, 'lastEye', t.id); },
    },
    np: {
      name: 'Unreeling Formation of the Eight Gates', target: 'all', cost: 130, desc: '150% ATK to all enemies; -15% DEF and 15% delay on all.',
      run: (E, u) => { const l = E.enemies(u); E.aoe(u, 1.5); for (const x of l) if (x.alive) { defDown(E, u, x, 0.15, 2); E.delay(x, 0.15); } },
    },
    talent: {
      name: 'Strategist', desc: 'At the start of each of his turns, if the team has 0–1 SP, gain 1 SP (once per cycle).',
      onTurnStart: (E, u) => { if (E.spOf(u.side) <= 1 && E.flag(u, 'stratCycle') !== E.cycle()) { E.flag(u, 'stratCycle', E.cycle()); E.sp(u.side, 1); } },
    },
  });

  // 38 Cú Chulainn (Caster)
  K({
    key: 'cu_caster', no: 38, name: 'Cú Chulainn (Caster)', cls: 'Caster', path: 'Legend', spd: 104, hp: 1100, atk: 600, def: 470,
    fx: { color: '#ff8a3d', basic: 'fireball', skill: 'runefire', np: 'wickerman' },
    res: [{ key: 'runes', label: 'Rune Stones', max: 3 }],
    basic: { name: 'Ansuz', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Rune Fire', target: 'blast', cost: (E, u) => (E.res(u, 'runes') >= 3 ? 0 : 1), ai: 'attack', desc: '120% ATK main + 50% adjacent. Free at 3 Rune Stones (uses all).',
      run: (E, u, t) => { u.flags.freeSkill = E.res(u, 'runes') >= 3; if (u.flags.freeSkill) E.setRes(u, 'runes', 0); E.blast(u, t, 1.2, 0.5); },
    },
    np: {
      name: 'Wicker Man', target: 'self', cost: 130, desc: 'Summon the Wicker Man for 3 of its turns: SPD 90, 120% ATK to all enemies, taunts, 40% of Cú\'s max HP.',
      run: (E, u) => { for (const w of E.summonsOf(u, 'wicker')) E.kill(w, null); E.summon(u, 'wicker'); },
    },
    talent: {
      name: 'Rune Stones', desc: '+1 Rune Stone per attack (max 3). At 3, his next Skill costs 0 SP.',
      onAfterAction: (E, u, kind) => { if (kind === 'basic' || (kind === 'skill' && !u.flags.freeSkill)) E.addRes(u, 'runes', 1); u.flags.freeSkill = false; },
    },
    summons: {
      wicker: {
        name: 'Wicker Man', spd: 90, hpPct: 0.4, life: 3, actName: 'Burning Embrace', actDesc: '120% Cú ATK to all enemies.', fx: 'flames',
        onSummon: (E, s) => E.buff(s, s, 'taunt', { dur: null, cleansable: false }),
        act: (E, s) => E.aoe(s, 1.2, { fx: 'flames' }),
      },
    },
  });

  // 39 Sasaki Kojirō
  K({
    key: 'kojiro', no: 39, name: 'Sasaki Kojirō', cls: 'Assassin', path: 'Conquest', spd: 110, hp: 1000, atk: 610, def: 440,
    fx: { color: '#b8c4ff', basic: 'longslash', enh: 'swallow', skill: 'focus', np: 'tsubame' },
    res: [{ key: 'swallow', label: 'Swallow', max: 3 }],
    basic: { name: 'Long Blade Cut', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Swallow Cut', target: 'enemy', desc: 'At 3 Swallows (uses all): 3 hits of 75% ATK to one enemy.',
      ready: (E, u) => E.res(u, 'swallow') >= 3,
      run: (E, u, t) => { E.setRes(u, 'swallow', 0); E.hits(u, t, 3, 0.75); u.flags.noSwallow = true; },
    },
    skill: {
      name: 'Eye of the Mind', target: 'self', cost: 1, ai: 'buffSelf', desc: '+20% DMG and +15 SPD for 2 turns.',
      run: (E, u) => { dmgUp(E, u, u, 0.2, 2); E.buff(u, u, 'spd_up', { mods: { spd: 15 }, dur: 2 }); },
    },
    np: { name: 'Tsubame Gaeshi', target: 'enemy', cost: 120, noEvadeAction: true, desc: '3 hits of 110% ATK to one enemy; can\'t be evaded.', run: (E, u, t) => E.hits(u, t, 3, 1.1, { noEvade: true }) },
    talent: {
      name: 'Mind\'s Eye', desc: 'The first single-target attack on him each cycle deals no damage. +1 Swallow when that happens or when he attacks (max 3).',
      onTargeted: (E, u, attacker, cur, def) => {
        if (cur.ttype !== 'enemy' || E.flag(u, 'eyeCycle') === E.cycle()) return;
        if (def && def.noEvadeAction) return;
        E.flag(u, 'eyeCycle', E.cycle());
        cur.negate.add(u.id);
        E.fx('evade', u);
        E.addRes(u, 'swallow', 1);
      },
      onAfterAction: (E, u, kind) => { if (isAttack(kind) && kind !== 'skill' && !u.flags.noSwallow) E.addRes(u, 'swallow', 1); u.flags.noSwallow = false; },
    },
  });

  // 40 Hassan of the Cursed Arm
  K({
    key: 'hassan', no: 40, name: 'Hassan of the Cursed Arm', cls: 'Assassin', path: 'Conquest', spd: 108, hp: 950, atk: 600, def: 430,
    fx: { color: '#7d5cff', basic: 'dagger', skill: 'daggers', np: 'heart' },
    basic: { name: 'Dirk Throw', target: 'enemy', desc: '90% ATK to one enemy; +1 Mark.', run: (E, u, t) => { E.hit(u, t, 0.9); shaitan(E, u, t, 1); } },
    skill: {
      name: 'Throwing Daggers', target: 'bounce', cost: 1, ai: 'attack', desc: '3 Bounce hits of 50% ATK; +1 Mark per hit.',
      run: (E, u) => { u.flags.markOnHit = true; E.bounce(u, 3, 0.5); u.flags.markOnHit = false; },
    },
    np: {
      name: 'Zabaniya', target: 'enemy', cost: 120, desc: '260% ATK to one enemy, +40% per Mark (uses all); ignores shields. Refund 30 energy on KO.',
      run: (E, u, t) => {
        const m = E.stacks(t, 'shaitan'); E.remove(t, 'shaitan');
        E.hit(u, t, 2.6, { bonus: 0.4 * m, ignoreShield: true });
        if (!t.alive) E.energy(u, 30);
      },
    },
    talent: {
      name: 'Shaitan\'s Mark', desc: 'Marks stack on enemies (max 3).',
      onDealHit: (E, u, t) => { if (u.flags.markOnHit && t.alive) shaitan(E, u, t, 1); },
    },
  });
  function shaitan(E, u, t, n) { if (t && t.alive) E.debuff(u, t, 'shaitan', { stacks: n, max: 3, dur: 3 }); }

  // 41 Stheno
  K({
    key: 'stheno', no: 41, name: 'Stheno', cls: 'Assassin', path: 'Curse', spd: 105, hp: 950, atk: 520, def: 450,
    fx: { color: '#ffb0e0', basic: 'arrow', skill: 'drain', np: 'smile' },
    basic: { name: 'Goddess\'s Arrow', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Vampirism', target: 'enemy', cost: 1, ai: 'drain', desc: 'Drain 20 energy from one enemy; Stheno gains it.', run: (E, u, t) => { E.fx('drain', t, { to: u.id }); E.drain(t, u, 20); } },
    np: {
      name: 'Smile of the Stheno', target: 'enemy', cost: 120, desc: 'One enemy -25% DEF for 2 turns and Enthralled for 1 turn.',
      run: (E, u, t) => { defDown(E, u, t, 0.25, 2); enthrall(E, u, t); },
    },
    talent: {
      name: 'Allure', desc: 'Each time an enemy attacks Stheno, that enemy gets -10% ATK (max 3 stacks, 2 turns).',
      onAttacked: (E, u, attacker) => { if (attacker && attacker.alive && !attacker.summon) E.debuff(u, attacker, 'allure', { stacks: 1, max: 3, dur: 2, perStack: true, mods: { atkPct: -0.1 } }); },
    },
  });

  // 42 Jing Ke
  K({
    key: 'jingke', no: 42, name: 'Jing Ke', cls: 'Assassin', path: 'Conquest', spd: 107, hp: 950, atk: 620, def: 430,
    fx: { color: '#4ac8a0', basic: 'dagger', skill: 'focus', np: 'execute' },
    basic: { name: 'Dagger Thrust', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Courage of Wine', target: 'self', cost: 1, ai: 'buffSelf', desc: '+25% DMG and +20% Crit DMG for 2 turns.',
      run: (E, u) => { dmgUp(E, u, u, 0.25, 2); E.buff(u, u, 'crit_up', { mods: { critDmg: 0.2 }, dur: 2 }); },
    },
    np: {
      name: 'All I Do Is Kill', target: 'enemy', cost: 120, desc: '300% ATK to one enemy; +100% if it is below 30% HP. Jing Ke loses 10% max HP.',
      run: (E, u, t) => { E.hit(u, t, 3.0, { bonus: t.hp / t.maxHp < 0.3 ? 1.0 : 0 }); E.selfLoss(u, u.maxHp * 0.1); },
    },
    talent: { name: 'Last Strike', desc: '+50% DMG to enemies below 50% HP.', dmgBonus: (E, u, t) => (t && t.hp / t.maxHp < 0.5 ? 0.5 : 0) },
  });

  // 43 Charles-Henri Sanson
  K({
    key: 'sanson', no: 43, name: 'Charles-Henri Sanson', cls: 'Assassin', path: 'Curse', spd: 103, hp: 1050, atk: 560, def: 460,
    fx: { color: '#8a8fa8', basic: 'heavyslash', skill: 'research', np: 'guillotine' },
    basic: { name: 'Executioner\'s Blade', target: 'enemy', desc: '100% ATK to one enemy; +1 Sentence.', run: (E, u, t) => { E.hit(u, t, 1.0); sentence(E, u, t, 1); } },
    skill: {
      name: 'Human Research', target: 'enemy', cost: 1, ai: 'debuff', desc: '+1 Sentence on one enemy; Sanson +20% DMG vs debuffed enemies for 2 turns.',
      run: (E, u, t) => { sentence(E, u, t, 1); E.buff(u, u, 'research', { dur: 2 }); },
    },
    np: {
      name: 'La Mort Espoir', target: 'enemy', cost: 120, desc: '250% ATK to one enemy; at 3 Sentence, +80% DMG and removes all its buffs.',
      run: (E, u, t) => { const full = E.stacks(t, 'sentence') >= 3; if (full) E.dispel(t, null); E.hit(u, t, 2.5, { bonus: full ? 0.8 : 0 }); },
    },
    talent: {
      name: 'Sentence', desc: 'Sentence stacks on enemies (max 3, 3 turns). At 3, the target takes +25% DMG from everyone.',
      dmgBonus: (E, u, t) => (t && E.has(u, 'research') && E.debuffCount(t) ? 0.2 : 0),
    },
  });
  function sentence(E, u, t, n) {
    if (!t || !t.alive) return;
    const s = E.debuff(u, t, 'sentence', { stacks: n, max: 3, dur: 3 });
    if (s) s.mods = s.stacks >= 3 ? { dmgTaken: 0.25 } : null;
  }

  // 44 Phantom of the Opera
  K({
    key: 'phantom', no: 44, name: 'Phantom of the Opera', cls: 'Assassin', path: 'Calamity', spd: 101, hp: 1000, atk: 560, def: 450,
    fx: { color: '#9c2b4b', basic: 'claw', skill: 'sound', np: 'organ' },
    res: [{ key: 'aria', label: 'Aria', max: 4 }],
    basic: { name: 'Clawed Glove', target: 'enemy', desc: '100% ATK to one enemy; +1 Aria.', run: (E, u, t) => { E.hit(u, t, 1.0); E.addRes(u, 'aria', 1); } },
    skill: {
      name: 'Mental Pollution', target: 'blast', cost: 1, ai: 'attack', desc: '120% ATK main + 50% adjacent; targets -10% Effect RES for 2 turns.',
      run: (E, u, t) => { const l = [t].concat(E.adjacent(t)); E.blast(u, t, 1.2, 0.5); for (const x of l) if (x.alive) E.debuff(u, x, 'res_down', { mods: { effRes: -0.1 }, dur: 2 }); },
    },
    np: {
      name: 'Christine, Christine', target: 'all', cost: 120, desc: '200% ATK to all enemies; +15% per Aria (uses all).',
      run: (E, u) => { const a = E.res(u, 'aria'); E.setRes(u, 'aria', 0); E.aoe(u, 2.0, { bonus: 0.15 * a }); },
    },
    talent: { name: 'Aria', desc: '+1 Aria per Basic (max 4).' },
  });

  // 45 Mata Hari
  K({
    key: 'matahari', no: 45, name: 'Mata Hari', cls: 'Assassin', path: 'Curse', spd: 104, hp: 1000, atk: 420, def: 460,
    fx: { color: '#ff9fb0', basic: 'kick', skill: 'perfume', np: 'dance' },
    basic: {
      name: 'Dancer\'s Strike', target: 'enemy', desc: '80% ATK to one enemy; apply Seduction (2 turns).',
      run: (E, u, t) => { E.hit(u, t, 0.8); if (t.alive) E.debuff(u, t, 'seduction', { dur: 2, mods: { dmgPct: -0.15 } }); },
    },
    skill: { name: 'Pheromone', target: 'all', cost: 1, ai: 'debuffAll', desc: 'All enemies -15% DEF for 2 turns.', run: (E, u) => { for (const x of E.enemyServants(u)) defDown(E, u, x, 0.15, 2); } },
    np: {
      name: 'Mata Hari', target: 'all', cost: 110, desc: 'All enemies lose 15 energy and get -15% ATK for 2 turns.',
      run: (E, u) => { for (const x of E.enemyServants(u)) { E.drain(x, null, 15); atkDown(E, u, x, 0.15, 2); } },
    },
    talent: { name: 'Seduction', desc: 'Seduced enemies deal 15% less damage and gain 20% less energy.' },
  });

  // 46 Carmilla
  K({
    key: 'carmilla', no: 46, name: 'Carmilla', cls: 'Assassin', path: 'Madness', spd: 102, hp: 1150, atk: 600, def: 450,
    fx: { color: '#c2183a', basic: 'claw', enh: 'maiden', skill: 'drain', np: 'maiden' },
    res: [{ key: 'blood', label: 'Blood', max: 5 }],
    basic: { name: 'Bloodletting', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Iron Maiden Strike', target: 'enemy', desc: 'At 5 Blood (uses all): 220% ATK to one enemy; heal 40% of DMG dealt.',
      ready: (E, u) => E.res(u, 'blood') >= 5,
      run: (E, u, t) => { E.setRes(u, 'blood', 0); u.flags.noBlood = true; const d = E.hit(u, t, 2.2); u.flags.noBlood = false; E.heal(u, u, d * 0.4); },
    },
    skill: {
      name: 'Vampirism', target: 'enemy', cost: { hp: 0.15 }, ai: 'attack', desc: 'Costs 15% current HP (no SP). 180% ATK to one enemy; drain 15 energy.',
      run: (E, u, t) => { E.hit(u, t, 1.8); E.drain(t, u, 15); },
    },
    np: { name: 'Phantom Maiden', target: 'enemy', cost: 120, desc: '300% ATK to one enemy; heal 30% of DMG dealt.', run: (E, u, t) => { const d = E.hit(u, t, 3.0); E.heal(u, u, d * 0.3); } },
    talent: {
      name: 'Blood Bath', desc: 'Heals 20% of damage dealt. +1 Blood per hit (max 5); at 5, Basic becomes Iron Maiden Strike.',
      onDealHit: (E, u, t, dmg) => { if (dmg > 0) { if (!u.flags.noBlood) E.addRes(u, 'blood', 1); E.heal(u, u, dmg * 0.2); } },
    },
  });

  // 47 Heracles
  K({
    key: 'heracles', no: 47, name: 'Heracles', cls: 'Berserker', path: 'Madness', spd: 96, hp: 1500, atk: 680, def: 480,
    fx: { color: '#8a5a3c', basic: 'smash', skill: 'smash', np: 'ninelives' },
    res: [{ key: 'hand', label: 'God Hand', max: 2, start: 2 }],
    basic: {
      name: 'Crushing Blow', target: (E, u) => (E.has(u, 'rampage') ? 'blast' : 'enemy'), desc: '110% ATK to one enemy (Blast 110% / 50% during Nine Lives Fury).',
      run: (E, u, t) => { if (E.has(u, 'rampage')) E.blast(u, t, 1.1, 0.5); else E.hit(u, t, 1.1); },
    },
    skill: {
      name: 'Nine Lives Fury', target: 'enemy', cost: { hp: 0.25 }, ai: 'attack', desc: 'Costs 25% current HP (no SP). 180% ATK to one enemy; Basic becomes Blast for 2 turns.',
      run: (E, u, t) => { E.hit(u, t, 1.8); E.buff(u, u, 'rampage', { dur: 2 }); },
    },
    np: {
      name: 'Nine Lives', target: 'bounce', cost: 120, desc: '6 Bounce hits of 60% ATK; each +10% per 10% HP missing.',
      run: (E, u) => E.bounce(u, 6, 0.6, { bonus: 0.1 * missing10(u) }),
    },
    talent: {
      name: 'God Hand', desc: 'The first 2 times he would be KO\'d, revive at 20% HP and gain 20 energy (not twice from one attack).',
      onLethal: (E, u) => {
        const cur = E.cur();
        const tag = cur ? cur.actor + ':' + E.S.turn : 'x';
        if (E.res(u, 'hand') <= 0 || E.flag(u, 'ghTag') === tag) return false;
        E.flag(u, 'ghTag', tag); E.addRes(u, 'hand', -1);
        u.hp = Math.round(u.maxHp * 0.2); E.energy(u, 20);
        return 'God Hand';
      },
    },
  });

  // 48 Lancelot (Berserker)
  K({
    key: 'lancelot', no: 48, name: 'Lancelot (Berserker)', cls: 'Berserker', path: 'Conquest', spd: 105, hp: 1200, atk: 640, def: 470,
    fx: { color: '#2f3b6b', basic: 'triple', skill: 'darkaura', np: 'gatling' },
    basic: { name: 'Seized Weapon Strike', target: 'enemy', desc: '3 hits of 40% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 3, 0.4) },
    skill: {
      name: 'Eternal Arms Mastery', target: 'self', cost: 1, ai: 'buffSelf', desc: '+20% ATK and +15% Crit Rate for 2 turns.',
      run: (E, u) => { atkUp(E, u, u, 0.2, 2); E.buff(u, u, 'crit_up', { mods: { critRate: 0.15 }, dur: 2 }); },
    },
    np: { name: 'Knight of Owner', target: 'enemy', cost: 120, desc: '10 hits of 32% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 10, 0.32) },
    talent: {
      name: 'Knight of Owner', desc: 'Copies the first buff an enemy receives each cycle (copied, not stolen).',
      onEnemyBuffed: (E, u, tgt, s) => {
        if (E.flag(u, 'copyCycle') === E.cycle() || s.key === 'shield' || s.key === 'taunt' || s.dur == null) return;
        E.flag(u, 'copyCycle', E.cycle());
        E.fx('copy', u, { from: tgt.id });
        E.buff(u, u, s.key, { name: s.name, dur: s.dur, mods: s.mods, stacks: s.stacks, perStack: s.perStack, value: s.value });
      },
    },
  });

  // 49 Lü Bu Fengxian
  K({
    key: 'lubu', no: 49, name: 'Lü Bu Fengxian', cls: 'Berserker', path: 'Calamity', spd: 99, hp: 1400, atk: 670, def: 460,
    fx: { color: '#d4452b', basic: 'sweep', enh: 'skypierce', skill: 'sweep', np: 'godforce' },
    res: [{ key: 'fury', label: 'Fury', max: 3 }],
    basic: { name: 'Halberd Sweep', target: 'blast', desc: '90% ATK main + 40% adjacent.', run: (E, u, t) => E.blast(u, t, 0.9, 0.4) },
    enh: {
      name: 'Sky Piercer', target: 'blast', desc: 'At 3 Fury (uses all): 260% ATK main + 100% adjacent.',
      ready: (E, u) => E.res(u, 'fury') >= 3,
      run: (E, u, t) => { E.setRes(u, 'fury', 0); E.blast(u, t, 2.6, 1.0); },
    },
    skill: { name: 'Defiant Assault', target: 'blast', cost: 1, ai: 'attack', desc: '160% ATK main + 70% adjacent; delay main 10%.', run: (E, u, t) => { E.blast(u, t, 1.6, 0.7); E.delay(t, 0.1); } },
    np: { name: 'God Force', target: 'enemy', cost: 130, desc: '340% ATK to one enemy; if it KOs, Lü Bu advances 30%.', run: (E, u, t) => { E.hit(u, t, 3.4); if (!t.alive) E.advance(u, 0.3); } },
    talent: { name: 'Fury', desc: '+1 Fury when attacked (max 3). At 3, Basic becomes Sky Piercer.', onAttacked: (E, u) => E.addRes(u, 'fury', 1) },
  });

  // 50 Spartacus
  K({
    key: 'spartacus', no: 50, name: 'Spartacus', cls: 'Berserker', path: 'Aegis', spd: 95, hp: 1600, atk: 520, def: 560,
    passiveMods: { atkPct: -0.10, dmgTaken: -0.05 },
    fx: { color: '#e07a3a', basic: 'punch', skill: 'guard', np: 'warmonger' },
    res: [{ key: 'rage', label: 'Rage', max: 1600, meter: true }],
    basic: { name: 'Gladiator\'s Fist', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: { name: 'Honor of the Battered', target: 'self', cost: 1, ai: 'taunt', desc: 'Heal self 20% max HP; taunt for 1 turn.', run: (E, u) => { E.heal(u, u, u.maxHp * 0.2); taunt(E, u, 1); } },
    np: {
      name: 'Crying Warmonger', target: 'all', cost: 120, desc: '150% ATK to all enemies, plus all stored Rage split evenly among them; Rage resets.',
      run: (E, u) => {
        const l = E.enemies(u); const r = E.res(u, 'rage'); E.setRes(u, 'rage', 0);
        E.aoe(u, 1.5);
        const per = l.length ? r / l.length : 0;
        if (per > 0) for (const x of l) if (x.alive) E.hit(u, x, 0, { flat: per, isDot: true, tag: 'Rage' });
      },
    },
    talent: {
      name: 'Damage Holder', desc: '30% of damage he takes is stored as Rage (up to his max HP).',
      onDamaged: (E, u, amt) => E.addRes(u, 'rage', Math.round(amt * 0.3)),
    },
  });

  // 51 Sakata Kintoki
  K({
    key: 'kintoki', no: 51, name: 'Sakata Kintoki', cls: 'Berserker', path: 'Conquest', spd: 101, hp: 1300, atk: 660, def: 470,
    fx: { color: '#ffd400', basic: 'axe', enh: 'thunder', skill: 'charge', np: 'golden' },
    res: [{ key: 'spark', label: 'Spark', max: 3 }],
    basic: { name: 'Ax Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    enh: {
      name: 'Golden Spark', target: 'enemy', desc: 'At 3 Sparks (uses all): 240% ATK to one enemy; guaranteed crit.',
      ready: (E, u) => E.res(u, 'spark') >= 3,
      run: (E, u, t) => { E.setRes(u, 'spark', 0); u.flags.noSpark = true; E.hit(u, t, 2.4, { crit: true }); },
    },
    skill: {
      name: 'Natural Body', target: 'self', cost: 1, ai: 'buffSelf', desc: 'Heal self 20% max HP; +30% Crit DMG for 2 turns.',
      run: (E, u) => { E.heal(u, u, u.maxHp * 0.2); E.buff(u, u, 'crit_up', { mods: { critDmg: 0.3 }, dur: 2 }); },
    },
    np: { name: 'Golden Eater', target: 'enemy', cost: 120, desc: '330% ATK to one enemy; +50% Crit Rate for this attack.', run: (E, u, t) => E.hit(u, t, 3.3, { critRate: 0.5 }) },
    talent: {
      name: 'Golden Spark', desc: '+1 Spark per attack (max 3). At 3, Basic becomes Golden Spark.',
      onAfterAction: (E, u, kind) => { if ((kind === 'basic' || kind === 'np') && !u.flags.noSpark) E.addRes(u, 'spark', 1); u.flags.noSpark = false; },
    },
  });

  // 52 Vlad III (Berserker)
  K({
    key: 'vlad', no: 52, name: 'Vlad III (Berserker)', cls: 'Berserker', path: 'Madness', spd: 98, hp: 1400, atk: 650, def: 470,
    fx: { color: '#8b0000', basic: 'thrust', skill: 'stakes', np: 'impale' },
    res: [{ key: 'stakes', label: 'Stakes', max: 5 }],
    basic: { name: 'Impaling Thrust', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Innocent Monster', target: 'self', cost: { hp: 0.15 }, ai: 'buffSelf', desc: 'Costs 15% current HP (no SP). +30% DMG for 2 turns; +2 Stakes.',
      run: (E, u) => { dmgUp(E, u, u, 0.3, 2); E.addRes(u, 'stakes', 2); },
    },
    np: {
      name: 'Kazikli Bey', target: 'enemy', cost: 120, desc: '250% ATK to one enemy, +20% per Stake (uses all); heal 20% of DMG dealt.',
      run: (E, u, t) => { const s = E.res(u, 'stakes'); E.setRes(u, 'stakes', 0); const d = E.hit(u, t, 2.5, { bonus: 0.2 * s }); E.heal(u, u, d * 0.2); },
    },
    talent: {
      name: 'Stakes', desc: '+1 Stake when he attacks or is attacked (max 5).',
      onAttacked: (E, u) => E.addRes(u, 'stakes', 1),
      onAfterAction: (E, u, kind) => { if (kind === 'basic') E.addRes(u, 'stakes', 1); },
    },
  });

  // 53 Asterios
  K({
    key: 'asterios', no: 53, name: 'Asterios', cls: 'Berserker', path: 'Curse', spd: 94, hp: 1550, atk: 540, def: 560,
    passiveMods: { atkPct: -0.10, dmgTaken: -0.05 },
    fx: { color: '#7a6248', basic: 'axe', skill: 'guard', np: 'labyrinth' },
    basic: { name: 'Double Axe', target: 'blast', desc: '90% ATK main + 40% adjacent.', run: (E, u, t) => E.blast(u, t, 0.9, 0.4) },
    skill: { name: 'Natural Demon', target: 'self', cost: 1, ai: 'taunt', desc: 'Taunt for 1 turn; +30% DEF for 2 turns.', run: (E, u) => { taunt(E, u, 1); defUp(E, u, u, 0.3, 2); } },
    np: {
      name: 'Chaos Labyrinth', target: 'all', cost: 130, desc: 'All enemies: -20% ATK, -20% DEF, -10 SPD for 3 turns (can\'t be cleansed).',
      run: (E, u) => { E.fx('field', null, { side: 1 - u.side, color: '#7a6248' }); for (const x of E.enemyServants(u)) E.debuff(u, x, 'labyrinth', { dur: 3, cleansable: false, mods: { atkPct: -0.2, defPct: -0.2, spd: -10 } }); },
    },
    talent: {
      name: 'Monstrous Strength', desc: 'Each hit gives the target -5% DEF (max 3 stacks, 2 turns).',
      onDealHit: (E, u, t) => { if (t.alive) E.debuff(u, t, 'def_down', { name: 'Crushed', stacks: 1, max: 3, perStack: true, dur: 2, mods: { defPct: -0.05 } }); },
    },
  });

  // 54 Caligula
  K({
    key: 'caligula', no: 54, name: 'Caligula', cls: 'Berserker', path: 'Curse', spd: 100, hp: 1350, atk: 600, def: 470,
    fx: { color: '#d4b0ff', basic: 'punch', skill: 'moon', np: 'moonlight' },
    basic: { name: 'Moonstruck Blow', target: 'enemy', desc: '100% ATK to one enemy; apply Lunacy.', run: (E, u, t) => { E.hit(u, t, 1.0); lunacy(E, u, t); } },
    skill: { name: 'Imperial Privilege', target: 'enemy', cost: 1, ai: 'debuff', desc: '+25% ATK for 2 turns; apply Lunacy to one enemy.', run: (E, u, t) => { atkUp(E, u, u, 0.25, 2); lunacy(E, u, t); } },
    np: {
      name: 'Flucticulus Diana', target: 'all', cost: 120, desc: 'All enemies lose 15 energy; those already in Lunacy are delayed 25%; then all gain Lunacy.',
      run: (E, u) => { E.fx('field', null, { side: 1 - u.side, color: '#d4b0ff' }); for (const x of E.enemyServants(u)) { E.drain(x, null, 15); if (E.has(x, 'lunacy')) E.delay(x, 0.25); lunacy(E, u, x); } },
    },
    talent: { name: 'Lunacy', desc: 'Lunacy: -20% Effect RES and -10% DEF for 2 turns.' },
  });
  function lunacy(E, u, t) { if (t && t.alive) E.debuff(u, t, 'lunacy', { dur: 2, mods: { effRes: -0.2, defPct: -0.1 } }); }

  // 55 Darius III
  K({
    key: 'darius', no: 55, name: 'Darius III', cls: 'Berserker', path: 'Legend', spd: 94, hp: 1450, atk: 600, def: 500,
    fx: { color: '#c08a2a', basic: 'axe', skill: 'summon', np: 'army' },
    basic: { name: 'Kingly Strike', target: 'enemy', desc: '100% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Call the Immortals', target: 'self', cost: 1, ai: 'summon', desc: 'Summon missing Immortals (max 2); all Immortals +20% DMG for 2 turns.',
      run: (E, u) => { while (E.summonsOf(u, 'immortal').length < 2) E.summon(u, 'immortal'); u.flags.respawn = []; for (const s of E.summonsOf(u, 'immortal')) dmgUp(E, u, s, 0.2, 2); },
    },
    np: {
      name: 'Athanaton Ten Thousand', target: 'all', cost: 130, desc: '150% ATK to all enemies; all Immortals act immediately.',
      run: (E, u) => { E.aoe(u, 1.5); for (const s of E.summonsOf(u, 'immortal')) E.actNow(s); },
    },
    talent: {
      name: 'Immortals', desc: 'Two Immortals join at battle start (SPD 85, 50% ATK single, 20% of his max HP). A fallen Immortal returns 2 of Darius\' turns later.',
      onBattleStart: (E, u) => { E.summon(u, 'immortal'); E.summon(u, 'immortal'); u.flags.respawn = []; },
      onAnyKO: (E, u, dead) => { if (dead.summon && dead.ownerId === u.id && dead.key === 'immortal' && u.alive) { u.flags.respawn = u.flags.respawn || []; u.flags.respawn.push(2); } },
      onTurnStart: (E, u) => {
        const r = (u.flags.respawn || []).map((x) => x - 1);
        u.flags.respawn = r.filter((x) => x > 0);
        const due = r.filter((x) => x <= 0).length;
        for (let i = 0; i < due; i++) if (E.summonsOf(u, 'immortal').length < 2) E.summon(u, 'immortal');
      },
    },
    summons: {
      immortal: {
        name: 'Immortal', spd: 85, hpPct: 0.2, actName: 'Immortal Spear', actDesc: '50% Darius ATK to one enemy.', fx: 'thrust',
        act: (E, s) => { const l = E.enemies(s); const tt = l.filter((x) => E.has(x, 'taunt')); const pool = tt.length ? tt : l; const t = pool.slice().sort((a, b) => a.hp - b.hp)[0]; if (t) E.hit(s, t, 0.5, { fx: 'thrust' }); },
      },
    },
  });

  // 56 Kiyohime
  K({
    key: 'kiyohime', no: 56, name: 'Kiyohime', cls: 'Berserker', path: 'Curse', spd: 102, hp: 1200, atk: 600, def: 460,
    fx: { color: '#ff6a2b', basic: 'fan', skill: 'flames', np: 'serpent' },
    basic: { name: 'Fan Strike', target: 'enemy', desc: '100% ATK to one enemy; +1 Burn.', run: (E, u, t) => { E.hit(u, t, 1.0); burn(E, u, t, 1); } },
    skill: { name: 'Transforming Flame', target: 'enemy', cost: 1, ai: 'debuff', desc: '+2 Burn on one enemy.', run: (E, u, t) => burn(E, u, t, 2) },
    np: {
      name: 'Transforming Flame Dragon', target: 'blast', cost: 120, desc: '200% ATK main + 80% adjacent; +3 Burn main, +1 adjacent; her Burn +50% DMG for 2 turns.',
      run: (E, u, t) => { const adj = E.adjacent(t); E.blast(u, t, 2.0, 0.8); burn(E, u, t, 3); for (const a of adj) burn(E, u, a, 1); E.buff(u, u, 'burn_boost', { dur: 2 }); },
    },
    talent: {
      name: 'Burn & Beloved', desc: 'Burn: max 5 per enemy, 20% ATK each per turn. Her first target becomes Beloved: Burn on it never expires and she deals +20% DMG to it.',
      dmgBonus: (E, u, t) => (t && E.status(t, 'beloved', u.id) ? 0.2 : 0),
      onDealHit: (E, u, t) => { if (!E.flag(u, 'beloved') && t.alive && !t.summon) { E.flag(u, 'beloved', t.id); E.mark(u, t, 'beloved', { dur: null, cleansable: false }); } },
    },
  });
  function burn(E, u, t, n) {
    if (!t || !t.alive) return;
    const forever = E.flag(u, 'beloved') === t.id;
    E.debuff(u, t, 'burn', { stacks: n, max: 5, dur: forever ? null : 3 });
  }

  // 57 Eric Bloodaxe
  K({
    key: 'eric', no: 57, name: 'Eric Bloodaxe', cls: 'Berserker', path: 'Madness', spd: 100, hp: 1350, atk: 660, def: 450,
    fx: { color: '#a3241c', basic: 'axe', skill: 'bloodaxe', np: 'crown' },
    res: [{ key: 'blood', label: 'Blood', max: 3 }],
    basic: { name: 'Axe Chop', target: 'enemy', desc: '110% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 1.1) },
    skill: {
      name: 'Bloodbath', target: 'enemy', cost: { hp: 0.2 }, ai: 'attack', desc: 'Costs 20% current HP (no SP). 200% ATK to one enemy; delay it 10%. +1 Blood; at 3, +30 energy and reset.',
      run: (E, u, t) => {
        E.hit(u, t, 2.0); E.delay(t, 0.1); E.addRes(u, 'blood', 1);
        if (E.res(u, 'blood') >= 3) { E.setRes(u, 'blood', 0); E.energy(u, 30); }
      },
    },
    np: {
      name: 'Bloodbath Crown', target: 'enemy', cost: 120, desc: '280% ATK to one enemy; +1% DMG per 1% HP missing (max +80%).',
      run: (E, u, t) => E.hit(u, t, 2.8, { bonus: Math.min(0.8, 1 - u.hp / u.maxHp) }),
    },
    talent: { name: 'Bloodaxe', desc: 'Paying HP for Bloodbath builds Blood (max 3); at 3, gain 30 energy.' },
  });

  // 58 Tamamo Cat
  K({
    key: 'tamamocat', no: 58, name: 'Tamamo Cat', cls: 'Berserker', path: 'Conquest', spd: 102, hp: 1350, atk: 640, def: 470,
    fx: { color: '#ff9a3d', basic: 'claw', skill: 'charge', np: 'feast' },
    basic: { name: 'Claw Swipe', target: 'enemy', desc: '2 hits of 55% ATK to one enemy.', run: (E, u, t) => E.hits(u, t, 2, 0.55) },
    skill: {
      name: 'Monstrous Appetite', target: 'self', cost: 1, ai: 'buffSelf', desc: '+30% ATK for 2 turns; heal self 10% max HP.',
      run: (E, u) => { atkUp(E, u, u, 0.3, 2); E.heal(u, u, u.maxHp * 0.1); },
    },
    np: {
      name: 'Napping in the Sunshine Feast', target: 'enemy', cost: 110, desc: '6 hits of 55% ATK to one enemy. Then she is delayed 30% but heals 20% max HP.',
      run: (E, u, t) => { E.hits(u, t, 6, 0.55); E.delay(u, 0.3); E.heal(u, u, u.maxHp * 0.2); },
    },
    talent: { name: 'Food Coma', desc: 'After her NP she is delayed 30% and heals 20% max HP.' },
  });

  // 59 Jeanne d'Arc
  K({
    key: 'jeanne', no: 59, name: 'Jeanne d\'Arc', cls: 'Ruler', path: 'Aegis', spd: 99, hp: 1500, atk: 480, def: 600,
    fx: { color: '#f2e6b3', basic: 'banner', skill: 'banner', np: 'luminosite' },
    res: [{ key: 'faith', label: 'Faith', max: 5 }],
    basic: { name: 'Banner Strike', target: 'enemy', desc: '90% ATK to one enemy.', run: (E, u, t) => E.hit(u, t, 0.9) },
    skill: {
      name: 'Charisma', target: 'team', cost: 1, ai: 'buffTeam', desc: 'All allies +10% ATK for 2 turns; taunt self for 1 turn.',
      run: (E, u) => { for (const a of E.allies(u)) atkUp(E, u, a, 0.1, 2); taunt(E, u, 1); },
    },
    np: {
      name: 'Luminosité Eternelle', target: 'team', cost: 140, desc: 'All allies Invincible (1 hit) and +25% DEF for 2 turns; each gets a shield of 5% of Jeanne\'s max HP per Faith (uses all). Jeanne is delayed 20%.',
      run: (E, u) => {
        const f = E.res(u, 'faith'); E.setRes(u, 'faith', 0);
        for (const a of E.allies(u)) { E.buff(u, a, 'invincible', { stacks: 1, max: 1, dur: 2 }); defUp(E, u, a, 0.25, 2); if (f) E.shield(u, a, u.maxHp * 0.05 * f, 2); }
        E.delay(u, 0.2);
      },
    },
    talent: { name: 'Faith', desc: '+1 Faith when an ally is attacked (max 5).', onAllyAttacked: (E, u) => E.addRes(u, 'faith', 1) },
  });

  // 60 Orion
  K({
    key: 'orion', no: 60, name: 'Orion', cls: 'Archer', path: 'Calamity', spd: 103, hp: 1150, atk: 650, def: 470,
    fx: { color: '#7fb8ff', basic: 'arrow', skill: 'hearts', np: 'tristar' },
    basic: { name: 'Moonbow', target: 'enemy', desc: '100% ATK to one enemy, then Orion follows up.', run: (E, u, t) => E.hit(u, t, 1.0) },
    skill: {
      name: 'Goddess\'s Love', target: 'self', cost: 1, ai: 'buffSelf', desc: '+30% ATK for 2 turns; Orion\'s follow-ups gain +1 hit for 2 turns.',
      run: (E, u) => { atkUp(E, u, u, 0.3, 2); E.buff(u, u, 'loved', { dur: 2 }); },
    },
    np: {
      name: 'Tri-Star Amore Mio', target: 'all', cost: 130, desc: '230% ATK to all enemies; the enemy with the highest ATK takes +30%.',
      run: (E, u) => {
        const l = E.enemies(u); const top = l.slice().sort((a, b) => E.stat(b, 'atk') - E.stat(a, 'atk'))[0];
        E.aoe(u, 2.3, {}, (x) => (x === top ? 0.3 : 0));
      },
    },
    talent: {
      name: 'Orion\'s Aim', desc: 'After each Basic, Orion follows up with 2 Bounce hits of 40% ATK (3 with Goddess\'s Love).',
      onAfterAction: (E, u, kind) => { if (kind === 'basic') E.followup(u, 'Orion\'s Aim', (E2, me) => E2.bounce(me, E2.has(me, 'loved') ? 3 : 2, 0.4, { fx: 'arrow' })); },
    },
  });
})();
