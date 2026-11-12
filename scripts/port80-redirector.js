// scripts/port80-redirector.js
// Tu dong chuyen huong truy cap tu http://localhost:80 -> http://localhost:3000
// Giup nguoi dung khong bi loi ERR_CONNECTION_REFUSED khi go "localhost" tren trinh duyet

const http = require('http');

const PORT = 80;
const TARGET_PORT = 3000;

const server = http.createServer((req, res) => {
    const targetUrl = `http://localhost:${TARGET_PORT}${req.url || '/'}`;
    res.writeHead(302, {
        'Location': targetUrl,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Content-Type': 'text/html; charset=utf-8'
    });
    res.end(`<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=${targetUrl}"></head><body>Đang chuyển hướng sang <a href="${targetUrl}">${targetUrl}</a>...</body></html>`);
});

server.on('error', (err) => {
    console.warn(`[Port 80 Redirector] Khong the mo port 80 (${err.message}). Trinh duyet van dung http://localhost:3000 binh thuong.`);
    process.exit(0);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Port 80 Redirector] Da kich hoat thanh cong tren port 80 -> Chuyen huong tu dong den port ${TARGET_PORT}`);
});
