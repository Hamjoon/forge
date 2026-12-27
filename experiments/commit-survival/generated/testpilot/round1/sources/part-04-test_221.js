// test_213_fixed.js
const { describe, it } = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('\n');

    // Keep only the body lines (skip empty lines and the -----BEGIN/END----- lines)
    const bodyLines = lines.filter(line => line && !line.startsWith('-----'));

    // Verify that each body line contains only Base64 characters
    const base64Regex = /^[A-Za-z0-9+\/=]+$/;
    bodyLines.forEach(line => {
      assert(
        base64Regex.test(line),
        `PEM body line is not valid Base64: "${line}"`
      );
    });

    // -----------------------------------------------------------------
    // 3. Test the maxline option – each body line length must not exceed
    //    the supplied maxline value.
    // -----------------------------------------------------------------
    const maxLine = 10; // deliberately small to trigger line‑wrapping
    const pemMax = forge.pki.publicKeyToPem(publicKey, maxLine);
    const maxLines = pemMax
      .spl