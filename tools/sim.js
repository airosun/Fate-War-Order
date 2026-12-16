// Headless CPU-vs-CPU match runner: finds crashes/stalls and reports per-servant win rates.
// usage: node tools/sim.js [matches] [level]
const FWO = require('../public/js/engine.js');
require('../public/js/kits.js');
const AI = require('../public/js/ai.js');

const N = +(process.argv[2] || 300);
const level = process.argv[3] || 'normal';
let seed = 12345;
const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const stats = {};
let errors = 0, timeouts = 0, totalTurns = 0, totalCycles = 0, draws = 0;
for (let m = 0; m < N; m++) {
  const t0 = AI.randomTeam(rng), t1 = AI.randomTeam(rng);
  let S;
  try {
    S = FWO.newBattle({ teams: [t0, t1], seed: m * 7919 + 1, cpu: [true, true] });
    let guard = 0;
    while (!S.over && guard++ < 2000) {
      const side = S.phase.side;
      const cmd = AI.decide(S, side, level);
      const r = FWO.submit(S, side, cmd);
      if (r.error) throw new Error('AI made illegal move: ' + r.error + ' ' + JSON.stringify(cmd) + ' phase ' + JSON.stringify(S.phase));
    }
    if (!S.over) { timeouts++; continue; }
  } catch (e) {
    errors++;
    if (errors <= 5) console.error('Match', m, t0, t1, e.stack);
    continue;
  }
  totalTurns += S.turn; totalCycles += FWO.cycleOf(S);
  if (S.over.winner === -1) draws++;
  if (S.over.reason === 'time') timeouts += 0;
  [t0, t1].forEach((team, side) => team.forEach((k) => {
    stats[k] = stats[k] || { w: 0, g: 0 };
    stats[k].g++;
    if (S.over.winner === side) stats[k].w++;
  }));
}
const done = N - errors;
console.log(`matches ${N}  errors ${errors}  stalls ${timeouts}  draws ${draws}  avg turns ${(totalTurns / done).toFixed(1)}  avg cycles ${(totalCycles / done).toFixed(1)}`);
const rows = Object.entries(stats).map(([k, v]) => [k, v.w / v.g, v.g]).sort((a, b) => b[1] - a[1]);
for (const [k, wr, g] of rows) console.log(k.padEnd(16), (wr * 100).toFixed(0).padStart(3) + '%', String(g).padStart(4), FWO.KITS[k].path);
