const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const PDFLib = require('pdf-lib');
const pdfBrowserBundle = require.resolve('pdf-lib/dist/pdf-lib.min.js');

async function pdfFixture(widths) {
  const doc = await PDFLib.PDFDocument.create();
  for (const width of widths) doc.addPage([width, 300]);
  return Buffer.from(await doc.save());
}

test('developer tools and PDF download in Chromium', { timeout: 60000 }, async () => {
  const allowed = new Set(['/', '/index.html', '/developer-tools.js', '/pdf-tools.js']);
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      if (!allowed.has(pathname)) { res.writeHead(404).end(); return; }
      const name = pathname === '/' ? 'index.html' : pathname.slice(1);
      res.setHeader('content-type', name.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript; charset=utf-8');
      res.end(await fs.readFile(path.join(__dirname, name)));
    } catch { res.writeHead(500).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ acceptDownloads: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(origin + '/')) return route.continue();
      if (url.includes('pdf-lib@1.17.1')) return route.fulfill({ path: pdfBrowserBundle, contentType: 'application/javascript' });
      return route.abort(); // Isolate the tested tools from unrelated external assets.
    });
    await page.goto(origin);
    await page.locator('[data-tool=developer-tools]').click();
    await page.locator('#dev-input').fill('{"x":2}');
    await page.locator('[data-dev-action=format]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), '{\n  "x": 2\n}');
    await page.locator('#dev-input').fill('{bad}');
    await page.locator('[data-dev-action=format]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), '');
    await page.locator('#dev-input').fill('नमस्ते 🌟');
    await page.locator('[data-dev-action=encode]').click();
    const encoded = await page.locator('#dev-output').inputValue();
    await page.locator('#dev-input').fill(encoded);
    await page.locator('[data-dev-action=decode]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), 'नमस्ते 🌟');
    await page.locator('[data-tool=pdf-merger]').click();
    assert.equal(await page.locator('#pdf-merge-btn').isDisabled(), true);
    await page.locator('#pdf-file-input').setInputFiles([
      { name: 'a.pdf', mimeType: 'application/pdf', buffer: await pdfFixture([100, 200]) },
      { name: 'b.pdf', mimeType: 'application/pdf', buffer: await pdfFixture([300]) }
    ]);
    assert.equal(await page.locator('#pdf-merge-btn').isEnabled(), true);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#pdf-merge-btn').click()]);
    const output = await PDFLib.PDFDocument.load(await fs.readFile(await download.path()));
    assert.deepEqual(output.getPages().map(page => page.getWidth()), [100, 200, 300]);
    await page.locator('#pdf-file-list .file-remove').first().click();
    assert.equal(await page.locator('#pdf-merge-btn').isDisabled(), true);
    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
