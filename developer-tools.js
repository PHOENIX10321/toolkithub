(function (root) {
  'use strict';
  function formatJSON(input, indent = 2) {
    if (!input.trim()) throw new Error('Enter JSON first.');
    return JSON.stringify(JSON.parse(input), null, indent);
  }
  function encodeBase64(input) {
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  function decodeBase64(input) {
    const binary = atob(input.replace(/\s/g, ''));
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
  }
  function encodeURLComponent(input) {
    return encodeURIComponent(input);
  }
  function decodeURLComponent(input) {
    return decodeURIComponent(input);
  }
  function epochToUTC(input, unit) {
    const value = input.trim();
    if (!/^[+-]?\d+$/.test(value)) throw new Error('Enter a whole-number Unix timestamp.');
    const timestamp = Number(value);
    if (!Number.isSafeInteger(timestamp)) throw new Error('Timestamp is outside the supported range.');
    if (unit !== 'seconds' && unit !== 'milliseconds') throw new Error('Choose seconds or milliseconds.');
    const ms = unit === 'seconds' ? timestamp * 1000 : timestamp;
    const date = new Date(ms);
    if (!Number.isFinite(date.getTime())) throw new Error('Timestamp is outside the supported date range.');
    return date.toISOString();
  }
  const api = { formatJSON, encodeBase64, decodeBase64, encodeURLComponent, decodeURLComponent, epochToUTC };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof document === 'undefined') return;
  function init() {
    const input = document.getElementById('dev-input');
    const output = document.getElementById('dev-output');
    const status = document.getElementById('dev-status');
    if (!input || !output || !status) return;
    const actions = {
      format: s => formatJSON(s), minify: s => formatJSON(s, 0),
      encode: encodeBase64, decode: decodeBase64,
      'url-encode': encodeURLComponent, 'url-decode': decodeURLComponent,
      'epoch-seconds': s => epochToUTC(s, 'seconds'),
      'epoch-milliseconds': s => epochToUTC(s, 'milliseconds')
    };
    document.querySelectorAll('[data-dev-action]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const action = btn.dataset.devAction;
          if (action === 'clear') { input.value = ''; output.value = ''; status.textContent = ''; return; }
          if (action === 'copy') { await navigator.clipboard.writeText(output.value); status.textContent = 'Copied.'; return; }
          output.value = actions[action](input.value);
          status.textContent = 'Done.';
        } catch (err) {
          output.value = '';
          status.textContent = err.message || 'Operation failed.';
        }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof globalThis !== 'undefined' ? globalThis : this);
