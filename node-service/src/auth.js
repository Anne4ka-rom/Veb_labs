import crypto from 'node:crypto';
import { config } from './config.js';

export function verifyJwt(token) {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [h, p, sig] = parts;

    const expected = crypto.createHmac('sha256', config.jwtSecret)
        .update(`${h}.${p}`)
        .digest('base64url');

    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    try {
        const payloadJson = Buffer.from(p, 'base64url').toString('utf8');
        const payload = JSON.parse(payloadJson);
        if (payload.exp && payload.exp * 1000 < Date.now()) return null;
        return payload;
    } catch {
        return null;
    }
}

export function parseCookies(req) {
    const header = req.headers['cookie'] || '';
    const out = {};
    for (const part of header.split(';')) {
        const i = part.indexOf('=');
        if (i === -1) continue;
        out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
}

export function requireRole(req, role) {
    const cookies = parseCookies(req);
    const claims = verifyJwt(cookies[config.cookieName]);
    if (!claims || claims.type !== 'access') return null;
    if (role && claims.role !== role) return null;
    return claims;
}