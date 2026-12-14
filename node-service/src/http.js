export function json(res, status, body) {
    const data = JSON.stringify(body);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(data),
    });
    res.end(data);
}

export function readBody(req) {
    return new Promise((resolve, reject) => {
        let buf = '';
        req.on('data', (ch) => { buf += ch; if (buf.length > 5_000_000) req.destroy(); });
        req.on('end', () => resolve(buf));
        req.on('error', reject);
    });
}