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
    await page.goto(origin + '/#developer-tools');
    assert.equal(await page.locator('[data-tool=developer-tools]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#tool-developer-tools').isVisible(), true);
    assert.match(await page.title(), /ToolkitHub/);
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
    await page.locator('#dev-input').fill('hello world +');
    await page.locator('[data-dev-action=url-encode]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), 'hello%20world%20%2B');
    await page.locator('#dev-input').fill('hello%20world%20%2B');
    await page.locator('[data-dev-action=url-decode]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), 'hello world +');
    await page.locator('#dev-input').fill('1700000000');
    await page.locator('[data-dev-action=epoch-seconds]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), '2023-11-14T22:13:20.000Z');
    await page.locator('#dev-input').fill('1700000000123');
    await page.locator('[data-dev-action=epoch-milliseconds]').click();
    assert.equal(await page.locator('#dev-output').inputValue(), '2023-11-14T22:13:20.123Z');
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
    await page.locator('[data-tool=word-counter]').click();
    await page.locator('#word-text').fill('Hello world. Second sentence!');
    assert.equal(await page.locator('#stat-words').textContent(), '4');
    assert.equal(await page.locator('#stat-sentences').textContent(), '2');
    await page.locator('[data-action=uppercase]').click();
    assert.equal(await page.locator('#word-text').inputValue(), 'HELLO WORLD. SECOND SENTENCE!');
    await page.locator('[data-tool=unit-converter]').click();
    await page.locator('#unit-category').selectOption('length');
    await page.locator('#unit-from-select').selectOption('km');
    await page.locator('#unit-to-select').selectOption('m');
    await page.locator('#unit-from').fill('2.5');
    assert.equal(await page.locator('#unit-to').inputValue(), '2500');
    await page.locator('#unit-category').selectOption('temperature');
    await page.locator('#unit-from-select').selectOption('C');
    await page.locator('#unit-to-select').selectOption('F');
    await page.locator('#unit-from').fill('100');
    assert.equal(await page.locator('#unit-to').inputValue(), '212');

    // Generate a harmless image in the test browser; no personal data or external assets.
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 48;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#306090'; ctx.fillRect(0, 0, 64, 48);
      return c.toDataURL('image/png').split(',')[1];
    });
    const fixture = { name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') };
    await page.locator('[data-tool=image-resizer]').click();
    await page.locator('#resize-file-input').setInputFiles(fixture);
    await page.locator('#resize-width').waitFor({ state: 'visible' });
    await page.locator('#resize-width').fill('32');
    await page.locator('#resize-btn').click();
    const [resized] = await Promise.all([page.waitForEvent('download'), page.locator('#resize-download').click()]);
    const resizedBytes = await fs.readFile(await resized.path());
    assert.equal(resizedBytes.readUInt32BE(16), 32);
    assert.equal(resizedBytes.readUInt32BE(20), 24);
    await page.locator('[data-tool=image-compressor]').click();
    await page.locator('#comp-file-input').setInputFiles(fixture);
    await page.locator('#comp-compress-btn').click();
    const [compressed] = await Promise.all([page.waitForEvent('download'), page.locator('#comp-download').click()]);
    const jpeg = await fs.readFile(await compressed.path());
    assert.equal(jpeg[0], 0xff); assert.equal(jpeg[1], 0xd8);
    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
