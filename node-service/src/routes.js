import { json, readBody } from './http.js';
import { adminStatus } from './auth.js';
import { broadcastToAdmins } from './ws.js';
import { journal, journalEntry } from './journal.js';
import { config } from './config.js';
import { parseCsv, importRows, exportAll } from './csv.js';

export async function handleHttp(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const route = req.method + ' ' + url.pathname;
    if (route === 'POST /internal/events') {
        if (!config.internalSecret || req.headers['x-internal-secret'] !== config.internalSecret)
            return json(res, 403, { error: 'Доступ запрещён' });
        let event;
        try { event = journalEntry(JSON.parse(await readBody(req))); }
        catch { return json(res, 400, { error: 'Некорректное событие' }); }
        broadcastToAdmins({ type: 'student_event', id: event.id, ts: event.ts,
            action: event.action, isu: event.studentIsu, name: event.studentName, actorIsu: event.actorIsu });
        return json(res, 200, { id: event.id });
    }
    const status = await adminStatus(req);
    if (status !== 200) return json(res, status, { error: status === 401 ? 'Требуется авторизация' : 'Доступ запрещён' });
    if (route === 'GET /api/journal') {
        const result = await journal(req, url.searchParams);
        return json(res, result.status, result.body);
    }
    if (route === 'POST /api/students/import') {
        let rows;
        try { rows = parseCsv(await readBody(req)); }
        catch (e) { return json(res, e instanceof RangeError ? 413 : 400, { error: e instanceof TypeError ? 'Не удалось прочитать файл. Проверьте кодировку UTF-8.' : e.message }); }
        return json(res, 200, await importRows(req, rows));
    }
    if (route === 'GET /api/students/export') {
        const csv = await exportAll(req);
        if (csv === null) return json(res, 409, { error: 'Список изменился. Повторите экспорт.' });
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store',
            'Content-Disposition': 'attachment; filename="students.csv"' });
        return res.end('\uFEFF' + csv);
    }
    return json(res, 404, { error: 'Ресурс не найден' });
}
