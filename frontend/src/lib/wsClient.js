'use client';

import { firstValueFrom } from 'rxjs';
import { api } from '../services/api';

// Браузер отвечает на управляющие ping сервера автоматически.
export function connectWs(onEvent) {
    let closed = false;
    let socket;
    let timer;
    let attempt = 0;

    function reconnect() {
        if (closed) return;
        const delay = Math.min(1000 * 2 ** attempt++, 15000);
        timer = setTimeout(async () => {
            try {
                // Общий HTTP-клиент обновляет истёкший accessToken через /auth/refresh.
                const user = await firstValueFrom(api.get('/auth/me'));
                if (!closed && user.role === 'ADMIN') open();
            } catch {
                reconnect();
            }
        }, delay);
    }

    function open() {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        try {
            socket = new WebSocket(`${proto}//${location.host}/ws`);
        } catch {
            reconnect();
            return;
        }
        socket.onopen = () => {
            if (attempt) window.dispatchEvent(new Event('student-event'));
            attempt = 0;
        };
        socket.onmessage = ({ data }) => {
            let msg;
            try { msg = JSON.parse(data); } catch { return; }
            if (!closed && msg?.type === 'student_event') onEvent(msg);
        };
        socket.onclose = reconnect;
    }

    open();
    return () => {
        closed = true;
        clearTimeout(timer);
        socket?.close();
    };
}
