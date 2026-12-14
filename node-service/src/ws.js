import crypto from 'node:crypto';
import { verifyJwt } from './auth.js';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const clients = new Set();

export function upgradeToWs(req, socket) {
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return null; }
    const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
    socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );
    return socket;
}

export function sendFrame(socket, text) {
    const payload = Buffer.from(text, 'utf8');
    const len = payload.length;
    let header;

    if (len < 126) {
        header = Buffer.from([0x81, len]);
    } else if (len < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x81;
        header[1] = 126;
        header.writeUInt16BE(len, 2);
    } else {
        header = Buffer.alloc(10);
        header[0] = 0x81;
        header[1] = 127;
        header.writeBigUInt64BE(BigInt(len), 2);
    }

    socket.write(Buffer.concat([header, payload]));
}

export function registerWs(req, socket) {
    const cookieHeader = req.headers.cookie || '';
    const cookieMap = {};
    for (const part of cookieHeader.split(';')) {
        const i = part.indexOf('=');
        if (i === -1) continue;
        cookieMap[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }

    const claims = verifyJwt(cookieMap['accessToken']);
    if (!claims || claims.type !== 'access') {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
    }

    const client = { socket, role: claims.role, isu: claims.sub };
    clients.add(client);

    console.log(`WS Client connected: ISU=${claims.sub}, Role=${claims.role}. Total: ${clients.size}`);

    socket.on('close', () => {
        clients.delete(client);
        console.log(`WS Client disconnected. Total: ${clients.size}`);
    });
    socket.on('error', () => clients.delete(client));

    socket.on('data', (buf) => {
        if (buf.length < 2) return;
        const opcode = buf[0] & 0x0f;
        if (opcode === 0x08) {
            socket.write(Buffer.from([0x88, 0x00]));
            socket.destroy();
            clients.delete(client);
        } else if (opcode === 0x09) {
            socket.write(Buffer.from([0x8A, 0x00]));
        } else if (opcode === 0x01) {
            // текстовый фрейм: "ping" -> "pong"
            const len = buf[1] & 0x7f;
            let payloadStart = 2;
            let payloadLen = len;
            if (len === 126) { payloadLen = buf.readUInt16BE(2); payloadStart = 4; }
            else if (len === 127) { payloadLen = Number(buf.readBigUInt64BE(2)); payloadStart = 10; }
            const maskStart = payloadStart;
            const dataStart = maskStart + 4;
            if (buf.length < dataStart + payloadLen) return;
            const mask = buf.slice(maskStart, maskStart + 4);
            const data = Buffer.alloc(payloadLen);
            for (let i = 0; i < payloadLen; i++) data[i] = buf[dataStart + i] ^ mask[i % 4];
            const text = data.toString('utf8');
            if (text === 'ping') sendFrame(socket, 'pong');
        }
    });
}

export function broadcastToAdmins(event) {
    const msg = JSON.stringify(event);
    console.log(`Broadcasting event to ${clients.size} clients...`);
    for (const c of clients) {
        if (c.role === 'ADMIN' || c.role === 'ROLE_ADMIN') {
            try {
                sendFrame(c.socket, msg);
            } catch {
                clients.delete(c);
            }
        }
    }
}