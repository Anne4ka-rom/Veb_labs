import { java } from './auth.js';
const columns = ['isu', 'name', 'num_group', 'apart', 'room', 'moveInDate', 'foreignStudent', 'notes'];

export function parseCsv(text) {
    const rows = [];
    let row = [], field = '', quoted = false, closed = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i <= text.length; i++) {
        const c = text[i] ?? '\n';
        if (quoted) {
            if (c !== '"') field += c;
            else if (text[i + 1] === '"') { field += '"'; i++; }
            else { quoted = false; closed = true; }
        } else if (c === ',' || c === '\n' || c === '\r') {
            row.push(field);
            field = '';
            closed = false;
            if (c === ',') continue;
            if (row.length !== 1 || row[0]) rows.push(row);
            row = [];
            if (c === '\r' && text[i + 1] === '\n') i++;
        } else if (closed || (c === '"' && field)) {
            throw new Error('Некорректные кавычки CSV');
        } else if (c === '"') quoted = true;
        else field += c;
    }
    if (quoted) throw new Error('Незакрытые кавычки CSV');
    const header = rows.shift();
    if (header?.length !== columns.length || columns.some((key, i) => header[i] !== key))
        throw new Error('Ожидается заголовок ' + columns.join(','));
    if (!rows.length) throw new Error('Нет данных для импорта');
    return rows;
}

export function toCsv(students) {
    const escape = value => {
        const s = String(value ?? '');
        return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
    };
    return [columns.join(','), ...students.map(s => columns.map(k => escape(s[k])).join(','))].join('\r\n');
}

export async function importRows(req, rows) {
    const report = { created: 0, conflicts: 0, failed: 0, errors: [] };
    const seen = new Set();
    for (const row of rows) {
        const isu = row[0].trim();
        const reject = (key, reason) => {
            report[key]++;
            if (report.errors.length < 100) report.errors.push({ isu, reason });
        };
        if (row.length !== columns.length || !/^(true|false)$/i.test(row[6].trim())) {
            reject('failed', 'Проверьте число полей и признак иностранного студента (true или false)');
            continue;
        }
        if (seen.has(isu)) {
            reject('conflicts', 'Повтор ИСУ в файле');
            continue;
        }
        const student = Object.fromEntries(columns.map((k, i) => [k, k === 'notes' ? row[i] : row[i].trim()]));
        student.foreignStudent = student.foreignStudent.toLowerCase() === 'true';
        const response = await java(req, '/students', student);
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
            report.created++;
            seen.add(isu);
        } else if (response.status === 409) reject('conflicts', 'ИСУ уже существует');
        else if (response.status === 400) reject('failed', data.error || 'Ошибка валидации');
        else {
            report.failed += rows.length - report.created - report.conflicts - report.failed;
            report.errors.push({ isu, reason: 'Импорт остановлен, HTTP ' + response.status });
            break;
        }
    }
    return report;
}

export async function exportAll(req) {
    const students = new Map();
    let total;
    for (let page = 0; ; page++) {
        const res = await java(req, '/students?size=100&sort=isu&page=' + page);
        if (!res.ok) throw new Error('Ошибка чтения списка');
        const data = await res.json();
        total ??= data.total;
        const before = students.size;
        for (const student of data.content) students.set(student.isu, student);
        if (total !== data.total || students.size !== before + data.content.length ||
            (!data.content.length && students.size < total)) return null;
        if (students.size >= total) return toCsv([...students.values()]);
    }
}
