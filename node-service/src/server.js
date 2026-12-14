import http from 'node:http';
import { config } from './config.js';
import { handleHttp } from './routes.js';
import { upgradeToWs, registerWs } from './ws.js';

const server = http.createServer(handleHttp);

server.on('upgrade', (req, socket) => {
    const path = new URL(req.url, `http://${req.headers.host}`).pathname;
    if (path !== '/ws') { socket.destroy(); return; }
    const ws = upgradeToWs(req, socket);
    if (ws) registerWs(req, ws);
});

server.listen(config.port, () => {
    console.log(`Node service listening on :${config.port}`);
});