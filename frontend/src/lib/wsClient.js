'use client';

// Настоящий WebSocket-клиент к node-service через nginx (/ws).
// Протокол: сервер -> клиент шлёт JSON { type: 'student_event', action, isu, name, actorIsu, ts }.
// Клиент шлёт ping раз в 25 с, чтобы nginx не закрыл соединение по таймауту.

export function connectWs(onEvent) {
    if (typeof window === 'undefined') return () => {};

    let closed = false;
    let ws = null;
    let reconnectTimer = null;
    let pingTimer = null;
    let attempt = 0;

    const buildUrl = () => {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${proto}//${window.location.host}/ws`;
    };

    const scheduleReconnect = () => {
        if (closed) return;
        const delay = Math.min(1000 * Math.pow(2, attempt), 15000);
        attempt++;
        reconnectTimer = setTimeout(open, delay);
    };

    const open = () => {
        if (closed) return;
        try {
            ws = new WebSocket(buildUrl());
        } catch {
            scheduleReconnect();
            return;
        }

        ws.onopen = () => {
            attempt = 0;
            pingTimer = setInterval(() => {
                if (ws && ws.readyState === WebSocket.OPEN) ws.send('ping');
            }, 25000);
        };

        ws.onmessage = (ev) => {
            if (ev.data === 'pong' || ev.data === 'ping') return;
            try {
                const msg = JSON.parse(ev.data);
                if (msg && msg.type) onEvent(msg);
            } catch {
                /* ignore non-JSON */
            }
        };

        ws.onclose = () => {
            if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
            ws = null;
            scheduleReconnect();
        };

        ws.onerror = () => {
        };
    };

    open();

    return () => {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        if (pingTimer) clearInterval(pingTimer);
        if (ws) {
            try { ws.close(); } catch {}
        }
    };
}