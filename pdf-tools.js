(function (root) {
  'use strict';

  // Keep the merge algorithm independent from the browser's file picker.
  async function mergePdfFiles(files, pdfLib = root.PDFLib) {
    if (!pdfLib?.PDFDocument) throw new Error('PDF library unavailable.');
    if (!Array.isArray(files) || files.length < 2) throw new Error('Select at least two PDFs.');
    const result = await pdfLib.PDFDocument.create();
    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const doc = await pdfLib.PDFDocument.load(bytes);
      const pages = await result.copyPages(doc, doc.getPageIndices());
      for (const page of pages) result.addPage(page);
    }
    return result.save();
  }

  if (typeof module !== 'undefined') module.exports = { mergePdfFiles };
  else root.ToolkitPdf = { mergePdfFiles };
})(globalThis);
