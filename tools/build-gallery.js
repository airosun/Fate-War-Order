// Builds public/gallery.html (served with the game) and dist/gallery.html (one self-contained file).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const extraCss = `
.gal { max-width: 1200px; margin: 0 auto; padding: 18px; }
.gal section { margin: 28px 0; }
.gal h2 { border-bottom: 1px solid var(--line); padding-bottom: 6px; }
.note { color: var(--dim); font-size: 14px; }
code { background: #0f1422; border: 1px solid var(--line); border-radius: 5px; padding: 1px 5px; font-size: 12px; color: #ffe9a8; }
.icongrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 8px; }
.icard { display: flex; gap: 10px; align-items: flex-start; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 8px; }
.ibig svg { display: block; }
.iname { font-weight: 700; margin-top: 3px; }
.idesc { font-size: 12.5px; color: #cfd6e8; }
.kind { font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 0 5px; border-radius: 4px; color: #0b0d14; }
.kind.buff { background: #45d6c2; } .kind.debuff { background: #ff5a6e; } .kind.mark { background: #b886ff; }
.tokgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
.tcard { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; font-size: 11px; }
.tcard .token { width: 100%; aspect-ratio: 100/130; display: block; }
.tcard .tname { padding: 3px 5px 0; min-height: 28px; }
.tcard code { margin: 0 5px 5px; display: inline-block; font-size: 10px; }
.stage-ctl { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px; }
.stagewrap { border: 1px solid var(--line); border-radius: 14px; background: radial-gradient(ellipse at center, #1b2440, #0b0e17); }
.stage { position: relative; height: 560px; display: flex; flex-direction: column; justify-content: space-between; padding: 14px; overflow: hidden; }
.stage .ucard { width: 128px; }
.fxlist { display: flex; flex-wrap: wrap; gap: 6px; }
table.map { border-collapse: collapse; font-size: 13px; width: 100%; }
table.map td, table.map th { border-bottom: 1px solid var(--line); padding: 5px 8px; text-align: left; }
.sw { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
`;

const body = read('tools/gallery-body.html');
const scripts = ['public/js/engine.js', 'public/js/kits.js', 'public/js/icons.js', 'public/js/fx.js'];

// served version (links the game's files)
const served = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fate War Order — Asset Gallery</title>
<link rel="stylesheet" href="css/style.css"><style>${extraCss}</style></head><body>
<div class="topbar"><a class="btn ghost" href="/" style="text-decoration:none;color:inherit">← Game</a><h2>Asset Gallery</h2></div>
${body}
${scripts.map((s) => `<script src="${s.replace('public/', '')}"></script>`).join('\n')}
<script src="js/gallery.js"></script></body></html>`;
fs.writeFileSync(path.join(root, 'public/gallery.html'), served);
fs.copyFileSync(path.join(__dirname, 'gallery.js'), path.join(root, 'public/js/gallery.js'));

// single-file version
const inline = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fate War Order — Asset Gallery</title>
<meta name="claude:search" content="An asset gallery for a turn-based team battle game. It shows every status, path and class icon, placeholder character tokens, and playable previews of each attack, skill and ultimate animation on a mock battlefield. Dark navy theme with gold accents; each item carries an ID for change requests.">
<style>${read('public/css/style.css')}\n${extraCss}</style></head><body>
${body}
${scripts.map((s) => `<script>${read(s)}</script>`).join('\n')}
<script>${read('tools/gallery.js')}</script></body></html>`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/gallery.html'), inline);
console.log('gallery built');
