import http from 'node:http';
import { config } from './config.js';
import { handleHttp } from './routes.js';
import { json } from './http.js';
import { registerWs } from './ws.js';

const server = http.createServer((req, res) => {
    handleHttp(req, res).catch(error => {
        console.error('Ошибка обработки HTTP-запроса. Код ошибки:', error.cause?.code || error.code || error.name);
        if (!res.headersSent) json(res, 502, { error: 'Ошибка связи с Java-сервисом' });
        else res.destroy();
    });
});

server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    registerWs(req, socket, head).catch(() => socket.destroy());
});

server.listen(config.port, () => console.log('Сервис Node.js запущен на порту', config.port));
