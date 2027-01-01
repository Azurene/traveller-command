'use strict';

// Optional local development server. The published docs/ site is still static.
const http = require('node:http');
const fs = require('node:fs/promises');
const { realpathSync } = require('node:fs');
const path = require('node:path');
const { privateName } = require('./private-path.cjs');

const ROOT = realpathSync(path.join(__dirname, 'docs'));
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8'
};

function createServer(root = ROOT) {
    root = realpathSync(root);
    const inside = file => file === root || file.startsWith(root + path.sep);
    const privateFile = file => privateName(path.relative(root, file).split(path.sep).join('/'));

    return http.createServer(async (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const reply = (status, text, headers = {}) => {
            res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
            res.end(req.method === 'HEAD' ? undefined : text);
        };

        try {
            if (!['GET', 'HEAD'].includes(req.method)) {
                return reply(405, 'Method not allowed', { Allow: 'GET, HEAD' });
            }
            // Do not accept absolute-form URLs or network-path redirects.
            if (!req.url.startsWith('/') || req.url.startsWith('//')) {
                return reply(400, 'Invalid request path');
            }
            const rawPath = req.url.split('?')[0];
            const pathname = decodeURIComponent(rawPath);
            if (pathname.includes('\\') || pathname.includes('\0') || pathname.startsWith('//')) {
                return reply(400, 'Invalid request path');
            }
            if (pathname.split('/').includes('..')) return reply(403, 'Forbidden');
            const query = req.url.slice(rawPath.length);
            let file = path.resolve(root, '.' + pathname);
            if (!inside(file) || privateFile(file)) return reply(403, 'Forbidden');

            // Resolve symlinks before reading or redirecting, including index files.
            file = await fs.realpath(file);
            if (!inside(file) || privateFile(file)) return reply(403, 'Forbidden');
            let stat = await fs.stat(file);
            if (stat.isDirectory()) {
                if (!rawPath.endsWith('/')) {
                    return reply(301, 'Moved permanently', { Location: rawPath + '/' + query });
                }
                file = await fs.realpath(path.join(file, 'index.html'));
                if (!inside(file) || privateFile(file)) return reply(403, 'Forbidden');
                stat = await fs.stat(file);
            }
            if (!stat.isFile()) return reply(404, 'File not found');
            const data = req.method === 'HEAD' ? null : await fs.readFile(file);
            res.writeHead(200, {
                'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
                'Content-Length': data ? data.length : stat.size
            });
            res.end(data || undefined);
        } catch (error) {
            if (error instanceof URIError) return reply(400, 'Invalid request path');
            if (['ENOENT', 'ENOTDIR'].includes(error.code)) return reply(404, 'File not found');
            if (['EACCES', 'EPERM'].includes(error.code)) return reply(403, 'Forbidden');
            console.error('Local server:', error.message);
            return reply(500, 'Request failed');
        }
    });
}

function start() {
    const host = process.env.HOST || '127.0.0.1';
    const port = Number(process.env.PORT || 3000);
    // This is a private development server, not a LAN or production server.
    if (!['127.0.0.1', '::1', 'localhost'].includes(host)) {
        throw new Error('HOST must be 127.0.0.1, ::1 or localhost.');
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer from 1 to 65535.');
    }
    const server = createServer();
    server.on('error', error => {
        console.error(error.code === 'EADDRINUSE'
            ? `Port ${port} is already in use. Stop the other server or set PORT.`
            : error.message);
        process.exitCode = 1;
    });
    server.listen(port, host, () => {
        const address = host === '::1' ? '[::1]' : 'localhost';
        console.log(`Traveller Command development server: http://${address}:${port}/`);
        console.log('Serving docs/ only. Press Ctrl+C to stop.');
    });
}

if (require.main === module) {
    try { start(); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { createServer };
