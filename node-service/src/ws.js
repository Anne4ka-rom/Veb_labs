import { createHash } from 'node:crypto';
import { STATUS_CODES } from 'node:http';
import { adminStatus } from './auth.js';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const clients = new Set();

function send(socket, opcode, data = Buffer.alloc(0)) {
    if (socket.destroyed || socket.writableLength > 65536 || data.length > 65535)
        return socket.destroy();
    const header = data.length < 126
        ? [128 | opcode, data.length]
        : [128 | opcode, 126, data.length >> 8, data.length & 255];
    socket.write(Buffer.concat([Buffer.from(header), data]));
}

// Клиенты только получают уведомления. Из входящих сообщений разрешены
// управляющие кадры и короткая команда ping. TCP может разбить или склеить кадры.
function reader(socket, client) {
    let pending = Buffer.alloc(0);
    return chunk => {
        pending = Buffer.concat([pending, chunk]);
        while (pending.length >= 2) {
            const [flags, size] = pending;
            const len = size & 127;
            if (!(size & 128) || len > 125 || ![0x81, 0x88, 0x89, 0x8a].includes(flags))
                return socket.destroy();
            if (pending.length < len + 6) return;
            const payload = pending.subarray(6, len + 6);
            for (let i = 0; i < len; i++) payload[i] ^= pending[2 + i % 4];
            pending = pending.subarray(len + 6);
            if (flags === 0x88) {
                send(socket, 8);
                return socket.end();
            }
            if (flags === 0x89) send(socket, 10, payload);
            if (flags === 0x8a) client.alive = true;
            if (flags === 0x81 && payload.toString() === 'ping') send(socket, 1, Buffer.from('pong'));
        }
    };
}

export async function registerWs(req, socket, head) {
    const reject = code => socket.end('HTTP/1.1 ' + code + ' ' + STATUS_CODES[code] +
        '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    const key = req.headers['sec-websocket-key'];
    if (req.method !== 'GET' || req.url !== '/ws' || req.headers.upgrade?.toLowerCase() !== 'websocket'
        || req.headers['sec-websocket-version'] !== '13' || !/^[\w+/]{22}==$/.test(key))
        return reject(400);
    if (!['http://', 'https://'].some(prefix => req.headers.origin === prefix + req.headers.host))
        return reject(403);
    const status = await adminStatus(req);
    if (status !== 200) return reject(status);
    if (socket.destroyed) return;
    const accept = createHash('sha1').update(key + GUID).digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n' +
        'Connection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');

    const token = req.headers.cookie.match(/(?:^|;\s*)accessToken=([^;]+)/)?.[1];
    // Подпись токена уже проверена Java. exp нужен для точного времени отключения.
    const { exp } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
    const client = { socket, alive: true, expires: exp * 1000 };
    clients.add(client);
    const heartbeat = setInterval(async () => {
        if (!client.alive) return socket.destroy();
        client.alive = false;
        send(socket, 9);
        if (await adminStatus(req).catch(() => 502) !== 200) socket.destroy();
    }, 25000);
    const expiry = setTimeout(() => {
        send(socket, 8, Buffer.from([0x0f, 0xa1])); // 4001 — истёк access token
        socket.end();
    }, client.expires - Date.now());
    socket.on('close', () => {
        clearInterval(heartbeat);
        clearTimeout(expiry);
        clients.delete(client);
    });
    socket.on('end', () => socket.end());
    const read = reader(socket, client);
    socket.on('data', read);
    if (head.length) read(head);
}

export function broadcastToAdmins(event) {
    const payload = Buffer.from(JSON.stringify(event));
    for (const { socket, expires } of clients) {
        if (Date.now() < expires && socket.writable) send(socket, 1, payload);
    }
}
