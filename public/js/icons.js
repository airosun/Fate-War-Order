/* Fate War Order — original SVG icon set (statuses, Paths, classes) and placeholder servant tokens. */
(function () {
  'use strict';
  const I = {};

  // ---------------------------------------------------------------- glyphs (24x24 space)
  const G = {
    sword: '<path d="M18.5 3.5l2 0 0 2-9.5 9.5-2-2z" fill="currentColor"/><path d="M6.5 13.5l4 4-1.5 1.5-1.2-1.2-2.6 2.6-1.4-1.4 2.6-2.6-1.2-1.2z" fill="currentColor"/>',
    shield: '<path d="M12 2.8l7.5 3v5.6c0 4.8-3.3 8.4-7.5 10-4.2-1.6-7.5-5.2-7.5-10V5.8z" fill="currentColor"/>',
    shieldO: '<path d="M12 2.8l7.5 3v5.6c0 4.8-3.3 8.4-7.5 10-4.2-1.6-7.5-5.2-7.5-10V5.8z" fill="none" stroke="currentColor" stroke-width="2"/>',
    burst: '<path d="M12 2l2.2 5.6 5.8-1.8-3.4 5 4.8 3.4-6 .4.6 6L12 16.4 7.9 20.6l.6-6-6-.4 4.8-3.4-3.4-5 5.8 1.8z" fill="currentColor"/>',
    chev: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M2.5 12c2.5-4.2 5.8-6.3 9.5-6.3s7 2.1 9.5 6.3c-2.5 4.2-5.8 6.3-9.5 6.3S5 16.2 2.5 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
    sparkle: '<path d="M12 2c.8 5 2 6.2 7 7-5 .8-6.2 2-7 7-.8-5-2-6.2-7-7 5-.8 6.2-2 7-7z" fill="currentColor"/><circle cx="18.5" cy="17.5" r="2" fill="currentColor"/>',
    shout: '<path d="M12 3v11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="19" r="2" fill="currentColor"/><path d="M5 6l2 2M19 6l-2 2M3.5 12h2M18.5 12h2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    bubble: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 9a5 5 0 0 1 4-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    halo: '<path d="M12 4l2.2 5 5.3.4-4 3.5 1.2 5.2L12 15.4 7.3 18.1l1.2-5.2-4-3.5 5.3-.4z" fill="currentColor"/><ellipse cx="12" cy="3.4" rx="6" ry="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    cross: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor"/>',
    slash: '<path d="M4 20L20 4" stroke="#1a0b0b" stroke-width="5" stroke-linecap="round"/><path d="M4 20L20 4" stroke="#ff5a5a" stroke-width="2.6" stroke-linecap="round"/>',
    drop: '<path d="M12 2.5c3.6 4.6 6.5 8.2 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.3 2.9-6.9 6.5-11.5z" fill="currentColor"/><circle cx="10" cy="14" r="1.4" fill="#000" opacity=".55"/><circle cx="14" cy="14" r="1.4" fill="#000" opacity=".55"/>',
    flame: '<path d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.2 2.6-5.4.2 1.8 1 2.8 2 3.1-.4-3.2.2-6.1.9-8.7z" fill="currentColor"/>',
    bomb: '<circle cx="11" cy="14" r="6.5" fill="currentColor"/><path d="M15 9l2.5-2.5" stroke="currentColor" stroke-width="2.2"/><path d="M18 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="currentColor"/>',
    wave: '<path d="M3 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 15c2-3 4-3 6 0s4 3 6 0 4-3 6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    heart: '<path d="M12 20.5l-1.3-1.2C5.6 14.7 2.5 11.9 2.5 8.4 2.5 5.6 4.7 3.5 7.4 3.5c1.6 0 3.1.7 4.6 2.2 1.5-1.5 3-2.2 4.6-2.2 2.7 0 4.9 2.1 4.9 4.9 0 3.5-3.1 6.3-8.2 10.9z" fill="currentColor"/>',
    scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v1h-3v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="currentColor"/><path d="M7.5 9h6M7.5 12h6M7.5 15h4" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/>',
    reticle: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke="currentColor" stroke-width="2"/>',
    blade: '<path d="M5 4h14v3H5z" fill="currentColor"/><path d="M6 7h12l-2 6H8z" fill="currentColor" opacity=".8"/><path d="M5 4v17M19 4v17" stroke="currentColor" stroke-width="2"/>',
    lips: '<path d="M2.5 12c3-4 5.5-5 7-3.6.9-.8 1.9-.8 2.5-.2.6-.6 1.6-.6 2.5.2 1.5-1.4 4-.4 7 3.6-3.5 4.4-6.5 6-9.5 6s-6-1.6-9.5-6z" fill="currentColor"/><path d="M4 12h16" stroke="#000" stroke-opacity=".45" stroke-width="1.3"/>',
    moon: '<path d="M15.5 3.2A9 9 0 1 0 20.8 15 7 7 0 0 1 15.5 3.2z" fill="currentColor"/>',
    snakeEye: '<path d="M2.5 12c2.5-4.2 5.8-6.3 9.5-6.3s7 2.1 9.5 6.3c-2.5 4.2-5.8 6.3-9.5 6.3S5 16.2 2.5 12z" fill="currentColor"/><path d="M12 7.5c1 1.5 1 7.5 0 9-1-1.5-1-7.5 0-9z" fill="#000" opacity=".6"/>',
    shieldPlus: '<path d="M12 2.8l7.5 3v5.6c0 4.8-3.3 8.4-7.5 10-4.2-1.6-7.5-5.2-7.5-10V5.8z" fill="currentColor"/><path d="M12 8v8M8 12h8" stroke="#000" stroke-opacity=".5" stroke-width="2.2"/>',
    petal: '<path d="M12 3c3 3 4.5 6 4.5 9a4.5 4.5 0 0 1-9 0c0-3 1.5-6 4.5-9z" fill="currentColor"/><path d="M12 7v10" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>',
    ring: '<path d="M12 20.5l-1.3-1.2C5.6 14.7 2.5 11.9 2.5 8.4 2.5 5.6 4.7 3.5 7.4 3.5c1.6 0 3.1.7 4.6 2.2 1.5-1.5 3-2.2 4.6-2.2 2.7 0 4.9 2.1 4.9 4.9 0 3.5-3.1 6.3-8.2 10.9z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.4" fill="currentColor"/>',
    maze: '<path d="M3.5 3.5h17v17h-17zM7 7h10v10H7zM10.5 10.5h3v3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.5V7M17 12h3.5M7 14H3.5" stroke="#000" stroke-opacity=".6" stroke-width="2.2"/>',
    swords: '<path d="M4 4l11 11M20 4L9 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M13 17l4-4M11 17l-4-4M16 18l2 2M8 18l-2 2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    claws: '<path d="M6 3c2 6 1 12-2 17M12 3c1.5 6 1 12-1 17M18 3c1 6 0 12-3 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    pillar: '<path d="M8 4h8v2H8zM9 6h6v12H9zM7 18h10v2.5H7z" fill="currentColor"/><path d="M12 2v2" stroke="currentColor" stroke-width="2"/>',
    flag: '<path d="M5 3v18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6 4h12l-3 4 3 4H6z" fill="currentColor"/>',
    lily: '<path d="M12 3c-1.8 2.5-1.8 5.5 0 8 1.8-2.5 1.8-5.5 0-8zM5 7c.5 3.6 2.6 5.3 6 5.5-.8-3.2-3-5-6-5.5zM19 7c-.5 3.6-2.6 5.3-6 5.5.8-3.2 3-5 6-5.5z" fill="currentColor"/><path d="M7 14h10M12 12v9M9 21h6" stroke="currentColor" stroke-width="2"/>',
    lens: '<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14.5 14.5l6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    note: '<path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="16.5" cy="16" r="3" fill="currentColor"/>',
    guillotine: '<path d="M5 3v18M19 3v18M4 3h16" stroke="currentColor" stroke-width="2"/><path d="M6.5 6h11v3L6.5 12z" fill="currentColor"/>',
    hand: '<path d="M7 21v-7l-2-4 1.5-.8L9 12V4.5a1.2 1.2 0 0 1 2.4 0V11V3.5a1.2 1.2 0 0 1 2.4 0V11V4.5a1.2 1.2 0 0 1 2.4 0V12V7a1.2 1.2 0 0 1 2.4 0v7c0 4-2 7-6 7z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    wing: '<path d="M3 17c4-1 7-3 9-7 1 3 3 5 9 6-4 2-9 3-18 1z" fill="currentColor"/><path d="M12 10c1-3 3-5 6-6-1 2-1 4 0 6" fill="currentColor" opacity=".7"/>',
    bow: '<path d="M6 3c7 3 7 15 0 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 3v18" stroke="currentColor" stroke-width="1"/><path d="M4 12h16M17 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    spear: '<path d="M4 20L17 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M15 4l5 0 0 5-3-2z" fill="currentColor"/>',
    wheel: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.4"/>',
    staff: '<path d="M6 21L15 9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="6.5" r="3.5" fill="currentColor"/><path d="M17 1.5v1.5M21.5 6.5H20M14 6.5h-1" stroke="currentColor" stroke-width="1.4"/>',
    dagger: '<path d="M16 3l5 0-9 9-2-2z" fill="currentColor"/><path d="M8 11l5 5M9.5 14.5l-5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    axe: '<path d="M6 21L16 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M13 3c4 0 8 3 8 8-2-1-4-1.5-6-1z" fill="currentColor"/>',
    scales: '<path d="M12 3v17M7 20h10M4 6h16" stroke="currentColor" stroke-width="2"/><path d="M4 6l-2.5 6h5zM20 6l-2.5 6h5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M1.5 12a2.5 2.5 0 0 0 5 0M17.5 12a2.5 2.5 0 0 0 5 0" fill="currentColor"/>',
    rune: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5l5 12H7z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13" r="1.6" fill="currentColor"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" fill="currentColor"/>',
    target: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>',
    explode: '<path d="M12 1l1.6 6.3L19.8 4l-3.2 5.7L23 12l-6.4 1.6 3.2 6.4-6.2-3.2L12 23l-1.6-6.2-6.2 3.2 3.2-6.4L1 12l6.4-2.3L4.2 4l6.2 3.3z" fill="currentColor"/>',
    spiralEye: '<path d="M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a3 3 0 1 0-6 0a4.5 4.5 0 1 0 9 0a6 6 0 1 0-12 0a7.5 7.5 0 1 0 15 0" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    leaf: '<path d="M20 4C9 4 4 9 4 20c11 0 16-5 16-16z" fill="currentColor"/><path d="M5 19L15 9" stroke="#000" stroke-opacity=".4" stroke-width="1.6"/>',
    mask: '<path d="M4 5c5 1.5 11 1.5 16 0v6c0 5-3.6 9-8 9s-8-4-8-9z" fill="currentColor"/><path d="M8 10l2.5 1.5M16 10l-2.5 1.5M9 16c2-1.5 4-1.5 6 0" stroke="#000" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/><path d="M14 3l-2 7 3 3-2 6" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/>',
    orbit: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4.5" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(-25 12 12)"/><circle cx="20" cy="8" r="1.8" fill="currentColor"/>',
    converge: '<path d="M3 4l7 7M21 4l-7 7M12 21v-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="11.5" r="3.4" fill="currentColor"/>',
  };
  I.GLYPHS = G;

  const svg = (inner, size, extra) => `<svg viewBox="0 0 24 24" width="${size || 24}" height="${size || 24}" ${extra || ''}>${inner}</svg>`;

  // ---------------------------------------------------------------- status icons
  const KIND_COLORS = {
    buff: { bg: '#123a3a', edge: '#45d6c2', fg: '#dffcf7' },
    debuff: { bg: '#3d1218', edge: '#ff5a6e', fg: '#ffe3e6' },
    mark: { bg: '#2a1840', edge: '#b886ff', fg: '#f0e4ff' },
  };
  // key -> [glyph, arrow (+1 up / -1 down / 0), tint]
  const STATUS_GLYPH = {
    atk_up: ['sword', 1], atk_down: ['sword', -1], def_up: ['shield', 1], def_down: ['shield', -1],
    dmg_up: ['burst', 1], dmg_down: ['burst', -1], reduce: ['shieldO', -1, '#9ff3e6'], vuln: ['shieldO', 1, '#ffb0b8'],
    spd_up: ['chev', 1], spd_down: ['chev', -1], res_up: ['eye', 1], res_down: ['eye', -1], crit_up: ['sparkle', 1],
    taunt: ['shout', 0, '#ffd36b'], shield: ['bubble', 0, '#8fd8ff'], invincible: ['halo', 0, '#fff1a8'],
    healblock: ['cross', 0, '#ff9aa6', 'slash'], poison: ['drop', 0, '#b06bff'], burn: ['flame', 0, '#ff8a3d'],
    bomb: ['bomb', 0, '#ffb15a'], earache: ['wave', 0, '#ff8fd0'], enthralled: ['heart', 0, '#ff7ab8'],
    ctrl_immune: ['heart', 0, '#bfeee6', 'slash'], script: ['scroll', 0, '#e6c88a'], shaitan: ['hand', 0, '#c39bff'],
    sentence: ['guillotine', 0, '#d0d6e8'], seduction: ['lips', 0, '#ff8fb0'], lunacy: ['moon', 0, '#d9c2ff'],
    allure: ['snakeEye', 0, '#ffc2e6'], guarded: ['shieldPlus', 0, '#d6e4ff'], petal: ['petal', 0, '#bfefff'],
    beloved: ['ring', 0, '#ff9a6b'], labyrinth: ['maze', 0, '#d8b38a'], reality_marble: ['swords', 0, '#ff8a7a'],
    rampage: ['claws', 0, '#ffb07a'], standing: ['pillar', 0, '#ffe2a6'], marshal: ['flag', 0, '#a8c3ff'],
    lure: ['lily', 0, '#e6ecff'], research: ['lens', 0, '#cfd6e6'], burn_boost: ['flame', 1, '#ffc23d'], loved: ['heart', 1, '#9cc8ff'],
  };
  I.STATUS_GLYPH = STATUS_GLYPH;

  const arrowSvg = (dir) => dir > 0
    ? '<g transform="translate(15.5 14.5)"><circle r="5.2" fill="#0b2a1c" stroke="#5dff9e" stroke-width="1.2"/><path d="M0-3l3 3.2h-1.9V3h-2.2V.2H-3z" fill="#5dff9e"/></g>'
    : '<g transform="translate(15.5 14.5)"><circle r="5.2" fill="#2a0b10" stroke="#ff6474" stroke-width="1.2"/><path d="M0 3l3-3.2h-1.9V-3h-2.2v2.8H-3z" fill="#ff6474"/></g>';

  I.status = function (key, kind, size) {
    const g = STATUS_GLYPH[key] || ['sparkle', 0];
    kind = kind || (window.FWO && FWO.STATUS[key] ? FWO.STATUS[key].kind : 'buff');
    const c = KIND_COLORS[kind] || KIND_COLORS.buff;
    const tint = g[2] || c.fg;
    let inner = `<rect x="1" y="1" width="22" height="22" rx="5" fill="${c.bg}" stroke="${c.edge}" stroke-width="1.6"/>`;
    inner += `<g transform="translate(3 3) scale(.75)" style="color:${tint}">${G[g[0]]}</g>`;
    if (g[3] === 'slash') inner += `<g transform="translate(3 3) scale(.75)">${G.slash}</g>`;
    if (g[1]) inner += arrowSvg(g[1]);
    return svg(inner, size || 24, 'class="sticon"');
  };

  // ---------------------------------------------------------------- paths & classes
  const PATH_STYLE = {
    Conquest: ['target', '#ff6b5a'], Calamity: ['converge', '#ffa23d'], Command: ['crown', '#ffd65a'], Curse: ['spiralEye', '#b77bff'],
    Aegis: ['shield', '#5aa8ff'], Grace: ['leaf', '#59e08a'], Madness: ['mask', '#ff4f8a'], Legend: ['orbit', '#45d6c2'],
  };
  const CLASS_STYLE = {
    Shielder: ['shield', '#b9b2ff'], Saber: ['sword', '#ffd24a'], Archer: ['bow', '#ff7a5a'], Lancer: ['spear', '#5a9cff'],
    Rider: ['wheel', '#ffb84a'], Caster: ['staff', '#b07bff'], Assassin: ['dagger', '#8a8fb0'], Berserker: ['axe', '#ff4a4a'],
    Ruler: ['scales', '#fff0b0'], Summon: ['rune', '#45d6c2'],
  };
  I.PATH_STYLE = PATH_STYLE;
  I.CLASS_STYLE = CLASS_STYLE;
  I.pathColor = (p) => (PATH_STYLE[p] || ['', '#888'])[1];
  I.classColor = (c) => (CLASS_STYLE[c] || ['', '#888'])[1];

  I.path = function (p, size) {
    const s = PATH_STYLE[p] || ['sparkle', '#888'];
    const inner = `<path d="M12 1.2l10.8 10.8L12 22.8 1.2 12z" fill="#141826" stroke="${s[1]}" stroke-width="1.5"/>` +
      `<g transform="translate(5.5 5.5) scale(.54)" style="color:${s[1]}">${G[s[0]]}</g>`;
    return svg(inner, size || 24, 'class="pathicon"');
  };
  I.cls = function (c, size) {
    const s = CLASS_STYLE[c] || ['sparkle', '#888'];
    const inner = `<circle cx="12" cy="12" r="11" fill="#141826" stroke="${s[1]}" stroke-width="1.5"/>` +
      `<g transform="translate(4.8 4.8) scale(.6)" style="color:${s[1]}">${G[s[0]]}</g>`;
    return svg(inner, size || 24, 'class="clsicon"');
  };
  I.glyph = (name, size, color) => svg(`<g style="color:${color || 'currentColor'}">${G[name] || ''}</g>`, size || 24);

  // ---------------------------------------------------------------- placeholder servant token
  function initials(name) {
    const clean = name.replace(/\(.*?\)/g, '').replace(/[^A-Za-zÀ-ÿ' -]/g, '').trim();
    const parts = clean.split(/[\s-]+/).filter((w) => w.length && !['de', 'the', 'of', 'III', 'I', 'no'].includes(w));
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  I.initials = initials;
  // An abstract card: class-colored backdrop, Path stripe, monogram. Stand-in until real art is added.
  I.token = function (kit, opts) {
    opts = opts || {};
    const cc = I.classColor(kit.cls);
    const pc = I.pathColor(kit.path);
    const fx = (kit.fx && kit.fx.color) || cc;
    const id = 'g' + (kit.key || 'x').replace(/[^a-z0-9]/gi, '') + (opts.uid || '');
    const sub = kit.no ? 'No.' + String(kit.no).padStart(3, '0') : (kit.cls || '');
    const mono = opts.mono || initials(kit.name || '?');
    return `<svg class="token" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fx}" stop-opacity=".95"/><stop offset=".55" stop-color="#1b2030"/><stop offset="1" stop-color="#0d1018"/></linearGradient>
        <radialGradient id="${id}b" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="100" height="130" fill="url(#${id}a)"/>
      <rect width="100" height="130" fill="url(#${id}b)"/>
      <g opacity=".13" transform="translate(50 56) scale(3.2) translate(-12 -12)" style="color:${cc}">${G[(CLASS_STYLE[kit.cls] || ['rune'])[0]]}</g>
      <text x="50" y="66" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="700" fill="#fff" fill-opacity=".92" letter-spacing="1">${mono}</text>
      <rect x="0" y="118" width="100" height="12" fill="${pc}" fill-opacity=".85"/>
      <text x="50" y="127.2" text-anchor="middle" font-family="system-ui, sans-serif" font-size="8.5" font-weight="700" fill="#0b0d14">${(kit.path || '').toUpperCase()}</text>
      <text x="6" y="12" font-family="system-ui, sans-serif" font-size="8" fill="#fff" fill-opacity=".75">${sub}</text>
    </svg>`;
  };

  if (typeof window !== 'undefined') window.ICONS = I;
})();
