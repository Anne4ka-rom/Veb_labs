import { json, readBody } from './http.js';
import { requireRole } from './auth.js';
import { broadcastToAdmins } from './ws.js';
import { proxyJournal } from './journalProxy.js';
import { config } from './config.js';

// Нода отвечает за real-time: принимает внутренние события от Java
// и рассылает их авторизованным админам по WebSocket.
// /api/journal — вспомогательный прокси к журналу Java.

export async function handleHttp(req, res) {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'POST' && url.pathname === '/internal/events') {
        if (req.headers['x-internal-secret'] !== config.internalSecret) {
            return json(res, 403, { error: 'forbidden' });
        }
        let body;
        try { body = JSON.parse((await readBody(req)) || '{}'); }
        catch { return json(res, 400, { error: 'bad json' }); }

        broadcastToAdmins({
            type: 'student_event',
            action: body.action,
            isu: body.isu,
            name: body.name,
            actorIsu: body.actorIsu,
            ts: body.ts,
        });
        return json(res, 200, { ok: true });
    }

    if (req.method === 'GET' && url.pathname === '/api/journal') {
        const claims = requireRole(req, 'ADMIN');
        if (!claims) return json(res, 401, { error: 'Требуется авторизация' });

        const r = await proxyJournal({
            cookie: req.headers.cookie,
            page: Number(url.searchParams.get('page') || 0),
            size: Math.min(Number(url.searchParams.get('size') || 20), 100),
            isu: url.searchParams.get('isu') || undefined,
            action: url.searchParams.get('action') || undefined,
        });
        return json(res, r.status, r.body);
    }

    return json(res, 404, { error: 'Not found' });
}