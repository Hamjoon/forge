const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // generate a keypair once for the suite
  const keypair = forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });

  it('default max line length (64)', function () {
    // default PEM (max line length = 64)
    const pemDefault = forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey);
    const linesDefault = pemDefault.spl    })
})