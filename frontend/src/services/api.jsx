import { defer, from, throwError, Subject } from 'rxjs';
import { switchMap, catchError, map, finalize, shareReplay } from 'rxjs/operators';

const API_BASE = '/student-backend/api';

const NO_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

export const sessionExpired$ = new Subject();

const STATUS_MESSAGES = {
    400: 'Некорректный запрос',
    401: 'Требуется авторизация',
    403: 'Недостаточно прав для выполнения операции',
    404: 'Запрашиваемые данные не найдены',
    409: 'Конфликт данных',
    422: 'Ошибка валидации данных'
};

const buildError = (status, data) => {
    const fallback = status >= 500 ? 'Внутренняя ошибка сервера' : STATUS_MESSAGES[status] || 'Ошибка запроса';
    const err = new Error(data?.error || data?.message || fallback);
    err.status = status;
    return err;
};

const fetchRaw = (method, path, body = null) =>
    defer(() => from(fetch(API_BASE + path, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
    }))).pipe(
        catchError(() => throwError(() => new Error('Сервер недоступен. Проверьте подключение и попробуйте позже')))
    );

const parse = (res) =>
    from(res.status === 204 ? Promise.resolve(null) : res.json().catch(() => ({}))).pipe(
        map(data => {
            if (!res.ok) throw buildError(res.status, data);
            return data;
        })
    );

let refresh$ = null;
const refreshSession = () => {
    if (!refresh$) {
        refresh$ = fetchRaw('POST', '/auth/refresh').pipe(
            map(res => {
                if (!res.ok) throw new Error('Не удалось обновить сеанс');
                return true;
            }),
            finalize(() => { refresh$ = null; }),
            shareReplay({ bufferSize: 1, refCount: false })
        );
    }
    return refresh$;
};

const request = (method, path, body = null) => {
    const call$ = fetchRaw(method, path, body);

    return call$.pipe(
        switchMap(res => {
            if (res.status === 401 && !NO_REFRESH_PATHS.includes(path)) {
                return refreshSession().pipe(
                    catchError(() => {
                        sessionExpired$.next();
                        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
                            window.location.href = '/login';
                        }
                        return throwError(() => buildError(401, { error: 'Сессия истекла. Войдите снова' }));
                    }),
                    switchMap(() => call$.pipe(switchMap(parse)))
                );
            }
            return parse(res);
        })
    );
};

export const api = {
    get: (path, params) => {
        let url = path;
        if (params) {
            const q = new URLSearchParams();
            Object.entries(params).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== '') q.set(k, v);
            });
            const query = q.toString();
            if (query) url += (path.includes('?') ? '&' : '?') + query;
        }
        return request('GET', url);
    },
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    delete: (path) => request('DELETE', path)
};