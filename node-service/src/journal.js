import { java } from './auth.js';

const actions = new Set(['created', 'updated', 'deleted']);

export function journalEntry(event) {
    const { id, ts, action, studentIsu, studentName, actorIsu, actorRole } = event;
    if (!Number.isSafeInteger(id) || !actions.has(action) || !studentIsu || !actorIsu || !Date.parse(ts))
        throw new Error('Некорректное событие');
    const label = { created: "Создан", updated: "Изменён", deleted: "Удалён" }[action];
    return { id, ts, action, label, studentIsu, studentName, actorIsu, actorRole };
}

// Источник журнала — сохранённые события Java, включая время простоя Node.
export async function journal(req, params) {
    const query = new URLSearchParams();
    for (const key of ['page', 'size', 'isu', 'action']) {
        const value = params.get(key);
        if (!value) continue;
        if (key === 'action' ? !actions.has(value) : !/^\d{1,7}$/.test(value))
            return { status: 400, body: { error: 'Неверный фильтр ' + key } };
        query.set(key, value);
    }
    const response = await java(req, '/events?' + query);
    const body = await response.json();
    if (response.ok) body.content = body.content.map(journalEntry);
    return { status: response.status, body };
}
