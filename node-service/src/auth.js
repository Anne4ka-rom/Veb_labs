import { config } from './config.js';

export function java(req, path, body) {
    return fetch(config.java + path, {
        method: body ? 'POST' : 'GET',
        headers: { cookie: req.headers.cookie || '', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
    });
}

// Java проверяет подпись, срок действия и текущую роль в базе.
export async function adminStatus(req) {
    if (!req.headers.cookie) return 401;
    const response = await java(req, '/auth/me');
    if (!response.ok) return response.status === 401 ? 401 : 502;
    return (await response.json()).role === 'ADMIN' ? 200 : 403;
}
