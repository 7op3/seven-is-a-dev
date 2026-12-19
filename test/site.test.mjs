import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('styles.css uses flat #1a1b26 Tokyo Night canvas with no corner glows', async () => {
  const css = await readFile(path.join(root, 'styles.css'), 'utf8');
  assert.match(css, /--bg:\s*#1a1b26;/);
  assert.doesNotMatch(css, /radial-gradient\s*\(/i);
  assert.doesNotMatch(css, /linear-gradient\s*\(/i);
});

test('index.html places GitHub and seven.oops.wtf in header only, not footer', async () => {
  const html = await readFile(path.join(root, 'index.html'), 'utf8');

  const headerMatch = html.match(/<header class="site-header">[\s\S]*?<\/header>/);
  const footerMatch = html.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);

  assert.ok(headerMatch, 'site header should exist');
  assert.ok(footerMatch, 'site footer should exist');

  assert.match(headerMatch[0], /href="https:\/\/github\.com\/7op3"/);
  assert.match(headerMatch[0], /href="https:\/\/seven\.oops\.wtf"/);

  assert.doesNotMatch(footerMatch[0], /github\.com\/7op3/i);
  assert.doesNotMatch(footerMatch[0], /seven\.oops\.wtf/i);
});

test('index.html includes all three private projects and Daily tooling', async () => {
  const html = await readFile(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /7op3\/nikke-tracker/);
  assert.match(html, /7op3\/seven/);
  assert.match(html, />shorthair</);
  assert.match(html, /Daily tooling/);
  const privatePills = html.match(/Private source/g) || [];
  assert.equal(privatePills.length, 3);
});

test('server.mjs serves site assets and rejects path traversal', async () => {
  const port = 4391;
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server failed to start')), 5000);
      child.stdout.on('data', (chunk) => {
        if (String(chunk).includes('listening on')) {
          clearTimeout(timeout);
          resolve();
        }
      });
      child.on('exit', (code) => {
        clearTimeout(timeout);
        reject(new Error(`Server exited early with code ${code}`));
      });
    });

    const base = `http://127.0.0.1:${port}`;

    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);

    const cssRes = await fetch(`${base}/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') || '', /text\/css/);

    const jsRes = await fetch(`${base}/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') || '', /text\/javascript/);

    const imgRes = await fetch(`${base}/assets/nikke-tracker-overview.png`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get('content-type'), 'image/png');
    const imgBytes = await imgRes.arrayBuffer();
    assert.ok(imgBytes.byteLength > 100000);

    for (const denied of ['/.git/HEAD', '/server.mjs', '/package.json', '/assets', '/missing']) {
      const res = await fetch(`${base}${denied}`);
      assert.equal(res.status, 404, `expected 404 for ${denied}`);
    }
  } finally {
    child.kill('SIGTERM');
  }
});
