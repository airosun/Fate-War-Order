// Fate War Order — game server: static files + Socket.IO rooms. The battle engine runs here for online PvP.
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const FWO = require('./public/js/engine.js');
require('./public/js/kits.js');
const AI = require('./public/js/ai.js');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => res.send('ok'));
const server = http.createServer(app);
const io = new Server(server);

const rooms = new Map();
const WINDOW_MS = 20000; // response window auto-continues
const TURN_MS = 120000; // idle turn: a sensible move is chosen for the player

function code() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}
const publicRoom = (r) => ({ code: r.code, players: r.players.map((p) => ({ id: p.id, name: p.name, team: p.team, ready: p.ready })), inBattle: !!r.S });
const broadcastRoom = (r) => io.to(r.code).emit('room', publicRoom(r));
const validTeam = (t) => Array.isArray(t) && t.length === 4 && new Set(t).size === 4 && t.every((k) => FWO.KITS[k]);

function optsFor(S, side) { return S.phase && S.phase.side === side && !S.over ? FWO.options(S, side) : null; }

function pushUpdate(r, events) {
  const view = FWO.view(r.S);
  r.players.forEach((p) => io.to(p.id).emit('battle:update', { events, view, opts: optsFor(r.S, p.side) }));
  armTimer(r);
}

function armTimer(r) {
  clearTimeout(r.timer);
  if (!r.S || r.S.over) return;
  const ph = r.S.phase;
  r.timer = setTimeout(() => {
    if (!r.S || r.S.over) return;
    const cmd = ph.type === 'window' ? { type: 'pass' } : AI.decide(r.S, ph.side, 'normal');
    const res = FWO.submit(r.S, ph.side, cmd);
    if (!res.error) pushUpdate(r, res.events);
  }, ph.type === 'window' ? WINDOW_MS : TURN_MS);
}

function startBattle(r) {
  const [a, b] = r.players;
  a.side = 0; b.side = 1;
  r.S = FWO.newBattle({ teams: [a.team, b.team], names: [a.name, b.name], seed: (Math.random() * 1e9) | 0 });
  const events = FWO.drainEvents(r.S);
  const view = FWO.view(r.S);
  r.players.forEach((p) => io.to(p.id).emit('battle:start', { side: p.side, view, events, opts: optsFor(r.S, p.side) }));
  broadcastRoom(r);
  armTimer(r);
}

function leave(socket) {
  const r = rooms.get(socket.data.room);
  if (!r) return;
  r.players = r.players.filter((p) => p.id !== socket.id);
  socket.leave(r.code);
  socket.data.room = null;
  if (r.S && !r.S.over) {
    // forfeit
    const p = r.players[0];
    if (p) {
      r.S.over = { winner: p.side, reason: 'forfeit' };
      r.S.phase = { type: 'over' };
      io.to(p.id).emit('battle:update', { events: [{ t: 'log', text: 'Opponent left' }], view: FWO.view(r.S), opts: null });
    }
  }
  clearTimeout(r.timer);
  r.S = null;
  r.players.forEach((p) => { p.ready = false; });
  if (!r.players.length) rooms.delete(r.code); else broadcastRoom(r);
}

io.on('connection', (socket) => {
  socket.on('create', ({ name }) => {
    leave(socket);
    const r = { code: code(), players: [], S: null };
    rooms.set(r.code, r);
    r.players.push({ id: socket.id, name: String(name || 'Master').slice(0, 20), team: null, ready: false });
    socket.join(r.code); socket.data.room = r.code;
    broadcastRoom(r);
  });
  socket.on('join', ({ name, code: c }) => {
    const r = rooms.get(String(c || '').toUpperCase());
    if (!r) return socket.emit('err', 'Room not found');
    if (r.players.length >= 2) return socket.emit('err', 'Room is full');
    leave(socket);
    r.players.push({ id: socket.id, name: String(name || 'Master').slice(0, 20), team: null, ready: false });
    socket.join(r.code); socket.data.room = r.code;
    broadcastRoom(r);
  });
  socket.on('team', (team) => {
    const r = rooms.get(socket.data.room);
    if (!r || r.S) return;
    if (!validTeam(team)) return socket.emit('err', 'Pick 4 different servants');
    const p = r.players.find((x) => x.id === socket.id);
    p.team = team; p.ready = false;
    broadcastRoom(r);
  });
  socket.on('ready', (v) => {
    const r = rooms.get(socket.data.room);
    if (!r || r.S) return;
    const p = r.players.find((x) => x.id === socket.id);
    if (!p.team) return;
    p.ready = !!v;
    broadcastRoom(r);
    if (r.players.length === 2 && r.players.every((x) => x.ready && x.team)) startBattle(r);
  });
  socket.on('cmd', (cmd) => {
    const r = rooms.get(socket.data.room);
    if (!r || !r.S) return;
    const p = r.players.find((x) => x.id === socket.id);
    if (!p) return;
    const res = FWO.submit(r.S, p.side, cmd || {});
    if (res.error) { socket.emit('battle:opts', { opts: optsFor(r.S, p.side) }); return; }
    pushUpdate(r, res.events);
  });
  socket.on('backToRoom', () => {
    const r = rooms.get(socket.data.room);
    if (!r) return;
    if (r.S && r.S.over) { r.S = null; clearTimeout(r.timer); r.players.forEach((x) => { x.ready = false; }); }
    broadcastRoom(r);
  });
  socket.on('leave', () => leave(socket));
  socket.on('disconnect', () => leave(socket));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Fate War Order on http://localhost:' + PORT));
