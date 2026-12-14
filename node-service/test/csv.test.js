import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, toCsv } from '../src/csv.js';
import { journalEntry } from '../src/journal.js';

test('Экспорт и импорт CSV сохраняют кавычки, запятые, переносы строк и пустые примечания', () => {
    const student = {
        isu: '123456', name: 'Иван Иванов', num_group: 'A3124', apart: '1',
        room: '9', moveInDate: '2025-01-01', foreignStudent: false,
        notes: 'Первая, "вторая"\r\nтретья',
    };
    const rows = parseCsv('\uFEFF' + toCsv([student, { ...student, notes: '' }]) + '\r\n');
    assert.deepEqual(rows[0], Object.values(student).map(String));
    assert.equal(rows[1][7], '');
});

test('Ошибки структуры CSV выявляются до начала импорта', () => {
    const header = toCsv([]) + '\n';
    for (const text of ['', header, 'isu,name\n1,2', header + '"bad', header + 'a"b', header + '"a"b'])
        assert.throws(() => parseCsv(text));
});

test('Журнал принимает только известные типы событий', () => {
    const event = { id: 1, action: 'updated', ts: '2026-01-01T10:00:00Z',
        studentIsu: '123456', actorIsu: '654321', actorRole: 'ADMIN' };
    assert.equal(journalEntry(event).label, 'Изменён');
    assert.throws(() => journalEntry({ ...event, action: 'unknown' }));
});
