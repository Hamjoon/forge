// test_251.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge PEM line‑length handling', function () {
  // Helper to split a PEM string into its data lines (ignoring the header/footer)
  function getPemLines(pem) {
    return pem
      .split('\n')
      .filter(l => l && !l.startsWith('-----')); // drop empty lines & header/footer
  }

  