// Turns a sheet's HTML into a PDF with Electron's own PDF maker (webContents.printToPDF) in a hidden
// window, so nothing else has to be installed, found or started. If that ever fails, it's tried once more
// in a fresh window.
const fs = require('fs');
const os = require('os');
const path = require('path');
const electron = require('electron');
const { BrowserWindow } = electron;

const TIMEOUT_MS = 30000;
const IDLE_MS = 60000;

// "Page 1 of 31" at the bottom of every printed page (the numbers are filled in while printing)
const PAGE_FOOTER = `<div style="width:100%;text-align:center;font-family:-apple-system,'Helvetica Neue',Arial,sans-serif;font-size:7.5pt;color:#888;">
  Page <span class="pageNumber"></span> of <span class="totalPages"></span>
</div>`;

function paperSize({ landscape, paper }) {
  const long = paper === 'legal' ? 14 : 11;
  return landscape ? { width: long, height: 8.5 } : { width: 8.5, height: long };
}

let win = null;
let idleTimer = null;
let stopping = false; // SpotPlot's window closed: don't try again for a PDF cut short
let queue = Promise.resolve(); // one PDF at a time: they share the hidden window

function closeWindow() {
  clearTimeout(idleTimer);
  if (win && !win.isDestroyed()) win.destroy();
  win = null;
}

function getWindow() {
  if (win && !win.isDestroyed() && !win.webContents.isCrashed()) return win;
  closeWindow();
  win = new BrowserWindow({
    show: false, width: 1100, height: 1100, excludedFromShownWindowsMenu: true,
    // Its own session: so it's never in the same process as SpotPlot's window (which waits, frozen, while
    // a file is exported), and that window's zoom and page rules don't reach it.
    webPreferences: { partition: 'spotplot-pdf', javascript: false, sandbox: true, backgroundThrottling: false, spellcheck: false },
  });
  return win;
}

async function makePDF(html, options) {
  const { margin, pageRanges } = options;
  const { width, height } = paperSize(options);
  // The paper chosen in Page Setup wins over a sheet's own @page size (otherwise the sheet is laid out
  // at that size and just scaled onto the paper)
  const page = html.replace(/<\/head>/i, `<style>@page { size: ${width}in ${height}in; }</style></head>`);
  const file = path.join(os.tmpdir(), `spotplot-sheet-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
  clearTimeout(idleTimer);
  let timer;
  try {
    await fs.promises.writeFile(file, page, { mode: 0o600 });
    const w = getWindow();
    const inches = (v) => parseFloat(v) || 0;
    const work = (async () => {
      await w.loadFile(file);
      return w.webContents.printToPDF({
        pageSize: { width, height },
        margins: { top: inches(margin.top), right: inches(margin.right), bottom: inches(margin.bottom), left: inches(margin.left) },
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: '<span></span>',
        footerTemplate: PAGE_FOOTER,
        ...(pageRanges ? { pageRanges } : {}),
      });
    })();
    work.catch(() => {}); // if it fails after the time is up
    const pdf = Buffer.from(await Promise.race([work, new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('took too long')), TIMEOUT_MS); })]));
    if (pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error('not a PDF');
    return pdf;
  } catch (e) {
    closeWindow(); // start fresh next time
    throw e;
  } finally {
    clearTimeout(timer);
    fs.promises.unlink(file).catch(() => {});
    idleTimer = setTimeout(closeWindow, IDLE_MS);
    if (idleTimer.unref) idleTimer.unref();
  }
}

// ---- used by the app ----

// A note of each failed try (userData/pdf-problems.log), so it can be looked into
function noteProblem(e) {
  console.error('Making a PDF failed:', e);
  try { fs.appendFileSync(path.join(electron.app.getPath('userData'), 'pdf-problems.log'), `${new Date().toISOString()} ${process.versions.electron} ${e && e.message}\n`); } catch (err) {}
}

function renderPDFBuffer(html, options) {
  stopping = false;
  const job = queue.then(async () => {
    try { return await makePDF(html, options); }
    catch (e) {
      if (stopping) throw e;
      noteProblem(e);
    }
    try { return await makePDF(html, options); }
    catch (e) {
      if (!stopping) noteProblem(e);
      throw e;
    }
  });
  queue = job.catch(() => {});
  return job;
}

// The last whole sheet made, kept so Page Setup's pages, the preview and Export PDF… share one PDF
let last = null; // { key, pdf: Promise, pages: Promise }
function renderPDFOnce(html, options) {
  const { margin, paper, landscape } = options;
  const key = JSON.stringify([margin, paper || 'letter', !!landscape]) + html;
  if (!last || last.key !== key) {
    const entry = { key, pdf: renderPDFBuffer(html, { margin, paper, landscape }), doc: null };
    last = entry;
    entry.pdf.catch(() => { if (last === entry) last = null; });
  }
  return last;
}

// One page of a sheet as its own PDF (cut from the whole sheet, not made again)
async function renderPDFPage(html, options, pageNumber) {
  const entry = renderPDFOnce(html, options);
  const pdf = await entry.pdf;
  try {
    const { PDFDocument } = require('pdf-lib');
    if (!entry.doc) entry.doc = PDFDocument.load(pdf, { updateMetadata: false });
    const whole = await entry.doc;
    const one = await PDFDocument.create();
    const [page] = await one.copyPages(whole, [pageNumber - 1]);
    one.addPage(page);
    return Buffer.from(await one.save());
  } catch (e) {
    console.error('Cutting out a page failed, making it instead:', e);
    return renderPDFBuffer(html, { ...options, pageRanges: String(pageNumber) });
  }
}

// Leaving the Print screen, closing SpotPlot's window, or quitting
function closePDF() {
  last = null;
  queue.then(closeWindow); // lets a PDF that's being made finish
}

function stopPDF() {
  stopping = true;
  closeWindow();
}

module.exports = { renderPDFBuffer, renderPDFOnce, renderPDFPage, closePDF, stopPDF, paperSize };
