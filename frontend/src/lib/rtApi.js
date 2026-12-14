'use client';

import { JOURNAL_PAGE_SIZE } from './journal';

async function request(path, options) {
    try {
        return await fetch(path, options);
    } catch {
        throw new Error('Не удалось связаться с сервером. Проверьте подключение.');
    }
}

export async function exportCsv() {
    const res = await request('/rt/api/students/export', { cache: 'no-store' });
    if (!res.ok) throw new Error('Ошибка экспорта CSV');
    const blob = await res.blob();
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
    if (file.size > 5000000) throw new Error('Максимальный размер файла — 5 МБ');
    const res = await request('/rt/api/students/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'text/csv' },
        body: file,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Ошибка импорта');
    }
    return res.json();
}

export async function getJournal({ page = 0, isu, action } = {}) {
    const qs = new URLSearchParams({ page: String(page), size: String(JOURNAL_PAGE_SIZE) });
    if (isu) qs.set('isu', isu);
    if (action) qs.set('action', action);

    const res = await request(`/rt/api/journal?${qs}`, {
        credentials: 'include',
        cache: 'no-store'
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Не удалось загрузить журнал');
    }
    return res.json();
}
