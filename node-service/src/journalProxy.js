const JAVA_URL = process.env.JAVA_URL || 'http://java-service:8080/student-backend/api';

export async function proxyJournal({ cookie, page, size, isu, action }) {
    const qs = new URLSearchParams();
    qs.set('page', String(page ?? 0));
    qs.set('size', String(size ?? 20));
    if (isu) qs.set('isu', isu);
    if (action) qs.set('action', action);

    const res = await fetch(`${JAVA_URL}/journal?${qs}`, {
        headers: cookie ? { cookie } : {},
        cache: 'no-store',
    });

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        return { status: res.status, body: { error: 'Java journal error', details: text } };
    }

    return { status: 200, body: await res.json() };
}