/* test/node_forge.test.js */
const assert = require('assert');
const forge = require('node-forge');

describe('node‑forge PEM handling', function () {
  /** --------------------------------------------------------------
   *  1️⃣  Test that a PEM body can be decoded correctly.
   * -------------------------------------------------------------- */
  it('should decode PEM body correctly', function () {
    // A tiny (truncated) PEM – just enough for the test.
    const pem = `-----BEGIN CERTIFICATE-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArV7K6JcKcK6V6ZcKcK6V
-----END CERTIFICATE-----`;

    // Split into lines, drop empty lines and the header/footer.
    const bodyLines = pem
      .spl