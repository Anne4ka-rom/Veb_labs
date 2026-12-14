'use client';

export function exportCsv(students) {
    const headers = ['isu', 'name', 'num_group', 'apart', 'room', 'moveInDate', 'foreignStudent', 'notes'];
    const escape = (v) => {
        const s = v == null ? '' : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const lines = [headers.join(',')];
    for (const s of students) {
        lines.push(headers.map(h => escape(s[h])).join(','));
    }

    const csv = lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export async function importCsv(file) {
    const text = await file.text();
    const res = await fetch('/student-backend/api/students/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'text/plain' },
        body: text,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Ошибка импорта');
    }
    return res.json();
}

export async function getJournal({ page = 0, size = 20, isu, action } = {}) {
    const qs = new URLSearchParams({ page: String(page), size: String(size) });
    if (isu) qs.set('isu', isu);
    if (action) qs.set('action', action);

    const res = await fetch(`/student-backend/api/journal?${qs}`, {
        credentials: 'include',
        cache: 'no-store'
    });
    if (!res.ok) {
        const errText = await res.text().catch(() => 'Ошибка получения журнала');
        throw new Error(errText);
    }
    return res.json();
}

export async function getRecentEvents(lastId = 0) {
    const res = await fetch(`/student-backend/api/journal/recent-events?lastId=${lastId}`, {
        credentials: 'include',
        cache: 'no-store',
    });
    if (!res.ok) return [];
    return res.json();
}