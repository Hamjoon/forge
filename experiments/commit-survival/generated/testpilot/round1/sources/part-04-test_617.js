let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use a more conventional variable name

describe('test node_forge', function() {
  it('test node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA.initSecurityParameters', function(done) {
    // Create a minimal security parameters object that the init function expects.
    const sp = {};

    // Get the cipher suite object.
    const suite = forge.tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA;

    // Different versions of node‑forge expose the init function under different names.
    // Try the documented `initSecurityParameters` first, fall back to `init` if needed.
    if (typeof suite.initSecurityParameters === 'function') {
      suite.initSecurityParameters(sp);
    } else if (typeof suite.init === 'function') {
      suite.in}    })
})