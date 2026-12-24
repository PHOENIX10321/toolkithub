const test = require('node:test');
const assert = require('node:assert/strict');
const PDFLib = require('pdf-lib');
const { mergePdfFiles } = require('./pdf-tools.js');

async function fixture(widths) {
  const document = await PDFLib.PDFDocument.create();
  for (const width of widths) document.addPage([width, 300]);
  return new Blob([await document.save()], { type: 'application/pdf' });
}

test('merges every page from each source, in order', async () => {
  const bytes = await mergePdfFiles([await fixture([100, 200]), await fixture([300])], PDFLib);
  const output = await PDFLib.PDFDocument.load(bytes);
  assert.equal(output.getPageCount(), 3);
  assert.deepEqual(output.getPages().map(page => page.getWidth()), [100, 200, 300]);
});

test('rejects too few input documents', async () => {
  await assert.rejects(mergePdfFiles([await fixture([100])], PDFLib), /at least two/);
});

test('rejects malformed PDF without returning a partial document', async () => {
  await assert.rejects(mergePdfFiles([await fixture([100]), new Blob(['not a PDF'])], PDFLib));
});

test('reports a missing PDF library', async () => {
  await assert.rejects(mergePdfFiles([], {}), /unavailable/);
});
