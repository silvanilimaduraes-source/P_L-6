const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const devices = new Map();
const clients = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) =>
  res.json({ ok: true, service: 'P.LBIT Remote' })
);

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function updateViewers() {
  const list = [...devices.values()].map(d => ({
    id: d.id,
    name: d.name,
    connected: true,
    sharing: d.sharing
  }));

  for (const ws of clients.values()) {
    if (ws.role === 'viewer') {
      send(ws, { type: 'device-list', devices: list });
    }
  }
}

wss.on('connection', ws => {
  ws.id = crypto.randomUUID();
  clients.set(ws.id, ws);

  ws.on('message', raw => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'register-device') {
      if (ws.role) return;

      ws.role = 'sender';
      ws.deviceId = crypto.randomUUID();

      const device = {
        id: ws.deviceId,
        name: String(msg.name || 'Celular Android').slice(0, 40),
        ws,
        sharing: false
      };

      devices.set(device.id, device);
      send(ws, { type: 'registered', id: device.id });
      updateViewers();
      return;
    }

    if (msg.type === 'join-viewer') {
      ws.role = 'viewer';
      send(ws, {
        type: 'device-list',
        devices: [...devices.values()].map(d => ({
          id: d.id,
          name: d.name,
          connected: true,
          sharing: d.sharing
        }))
      });
      return;
    }

    if (ws.role === 'sender') {
      const device = devices.get(ws.deviceId);
      if (!device) return;

      if (msg.type === 'sharing-status') {
        device.sharing = msg.active === true;
        updateViewers();
        return;
      }

      if (msg.type === 'offer' || msg.type === 'candidate') {
        const viewer = clients.get(msg.viewerId);
        if (viewer && viewer.role === 'viewer' &&
            viewer.selectedDevice === ws.deviceId) {
          send(viewer, msg);
        }
        return;
      }
    }

    if (ws.role === 'viewer') {
      if (msg.type === 'select-device') {
        const device = devices.get(String(msg.id || ''));

        if (!device || !device.sharing) {
          send(ws, {
            type: 'error',
            message: 'Celular indisponível ou transmissão não autorizada.'
          });
          return;
        }

        ws.selectedDevice = device.id;
        send(device.ws, {
          type: 'viewer-request',
          viewerId: ws.id
        });
        return;
      }

      if (msg.type === 'answer' || msg.type === 'candidate') {
        const device = devices.get(ws.selectedDevice);
        if (device) {
          send(device.ws, {
            ...msg,
            viewerId: ws.id
          });
        }
        return;
      }

      if (msg.type === 'stop-view') {
        const device = devices.get(ws.selectedDevice);
        if (device) {
          send(device.ws, {
            type: 'stop-view',
            viewerId: ws.id
          });
        }
        ws.selectedDevice = null;
      }
    }
  });

  ws.on('close', () => {
    clients.delete(ws.id);

    if (ws.role === 'viewer' && ws.selectedDevice) {
      const device = devices.get(ws.selectedDevice);
      if (device) {
        send(device.ws, {
          type: 'stop-view',
          viewerId: ws.id
        });
      }
    }

    if (ws.role === 'sender') {
      devices.delete(ws.deviceId);
      updateViewers();
    }
  });
});

const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => {
  console.log(`P.LBIT Remote em :${port}`);
});
