const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const rooms = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.json({ ok: true, service: 'P.LBIT Remote' }));

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    const room = String(msg.room || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(room)) {
      send(ws, { type: 'error', message: 'Código inválido (4 a 8 letras/números).' });
      return;
    }
    if (msg.type === 'join') {
      ws.room = room;
      ws.role = msg.role === 'viewer' ? 'viewer' : 'sender';
      if (!rooms.has(room)) rooms.set(room, new Set());
      const members = rooms.get(room);
      members.add(ws);
      send(ws, { type: 'joined', room });
      for (const peer of members) {
        if (peer !== ws) send(peer, { type: 'peer-joined', role: ws.role });
      }
      return;
    }
    if (!ws.room || ws.room !== room) return;
    const members = rooms.get(room) || new Set();
    for (const peer of members) {
      if (peer !== ws && peer.readyState === WebSocket.OPEN) send(peer, msg);
    }
  });
  ws.on('close', () => {
    if (!ws.room) return;
    const members = rooms.get(ws.room);
    if (members) {
      members.delete(ws);
      for (const peer of members) send(peer, { type: 'peer-left' });
      if (!members.size) rooms.delete(ws.room);
    }
  });
});
const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log(`P.LBIT Remote em :${port}`));
