'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('./server.cjs');

async function listen(t, root) {
    const server = createServer(root);
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    t.after(() => new Promise(resolve => server.close(resolve)));
    return (url, method = 'GET') => new Promise((resolve, reject) => {
        // Use raw paths so the client does not normalize traversal probes.
        const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: url, method }, res => {
            const chunks = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
            res.on('error', reject);
        });
        req.on('error', reject);
        req.end();
    });
}

test('serves launcher, all five applications and shared assets', async t => {
    const request = await listen(t);
    for (const url of ['/', '/Campaign_Dashboard/', '/Traveller_Character_App/', '/Traveller_Resource_App/', '/Campaign_Tracker_Autosave/', '/Traveller_Character_Foundry/', '/Traveller_Lifepath/', '/Traveller_Character_App/index.html?campaignValidate=1', '/shared/database-health.html', '/shared/indexeddb-check.html']) {
        const res = await request(url);
        assert.equal(res.status, 200, url);
        assert.match(res.headers['content-type'], /^text\/html/);
        assert.equal(res.headers['cache-control'], 'no-store');
        assert.equal(res.headers['x-content-type-options'], 'nosniff');
        assert.ok(res.body.length > 0);
    }
    for (const [url, type] of [['/shared/campaign-core.js', 'text/javascript'], ...['campaign-storage','campaign-schema','traveller-utils','traveller-rules','character-transfer','release'].map(name=>['/shared/'+name+'.js','text/javascript']), ['/shared/equipment-effects.js', 'text/javascript'], ['/launcher.css', 'text/css'], ['/Traveller_Resource_App/campaign.json', 'application/json']]) {
        const res = await request(url);
        assert.equal(res.status, 200, url);
        assert.ok(res.headers['content-type'].startsWith(type));
        if (type === 'application/json') JSON.parse(res.body.toString());
    }
    const redirect = await request('/Traveller_Character_App?campaignValidate=1');
    assert.equal(redirect.status, 301);
    assert.equal(redirect.headers.location, '/Traveller_Character_App/?campaignValidate=1');
    const get = await request('/');
    const head = await request('/', 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(Number(head.headers['content-length']), get.body.length);
    assert.equal((await request('/missing.json')).status, 404);
    assert.equal((await request('/', 'POST')).status, 405);
    assert.equal((await request('/%zz')).status, 400);
    assert.equal((await request('/%00')).status, 400);
    assert.equal((await request('/%2e%2e/package.json')).status, 403);
    assert.equal((await request('/package.json')).status, 404);
    assert.equal((await request('//example.com')).status, 400);
});

test('does not list directories or follow symlinks outside the document root', async t => {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'traveller-server-'));
    t.after(() => fs.rm(temp, { recursive: true, force: true }));
    const root = path.join(temp, 'docs');
    await fs.mkdir(path.join(root, 'empty'), { recursive: true });
    await fs.mkdir(path.join(root, 'escape-index'));
    const secret = path.join(temp, 'secret.json');
    await fs.writeFile(secret, '{"private":true}');
    const request = await listen(t, root);
    assert.equal((await request('/empty/')).status, 404);
    try {
        await fs.symlink(secret, path.join(root, 'escape.json'), 'file');
        await fs.symlink(secret, path.join(root, 'escape-index', 'index.html'), 'file');
    } catch (error) {
        if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) return t.diagnostic('Symlink creation not permitted; skipped symlink assertions.');
        throw error;
    }
    assert.equal((await request('/escape.json')).status, 403);
    assert.equal((await request('/escape-index/')).status, 403);
});

 test('rejects private filenames and private directories even if accidentally placed in docs', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'traveller-private-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    await fs.mkdir(path.join(root, 'exports'));
    await fs.writeFile(path.join(root, 'Synthetic_PRIVATE.json'), '{}');
    await fs.writeFile(path.join(root, 'exports', 'index.html'), 'synthetic');
    await fs.writeFile(path.join(root, 'public.json'), '{}');
    const request = await listen(t, root);
    assert.equal((await request('/Synthetic_PRIVATE.json')).status, 403);
    assert.equal((await request('/%53ynthetic_PRIVATE.json')).status, 403);
    assert.equal((await request('/exports/')).status, 403);
    assert.equal((await request('/public.json')).status, 200);
    try { await fs.symlink(path.join(root, 'Synthetic_PRIVATE.json'), path.join(root, 'alias.json')); }
    catch (e) { if (['EPERM','EACCES','ENOSYS'].includes(e.code)) return; throw e; }
    assert.equal((await request('/alias.json')).status, 403);
});
