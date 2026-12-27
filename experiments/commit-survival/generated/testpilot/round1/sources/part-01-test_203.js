let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.getCipher', function(done) {
    // Save original implementations
    const origPBES2 = node_forge.pki.pbe.getCipherForPBES2;
    const origPKCS12 = node_forge.pki.pbe.getCipherForPKCS12PBE;

    // Stub implementations that return identifiable values
    node_forge.pki.pbe.getCipherForPBES2 = function(oid, params, password) {
      return 'pb2-cipher';
    };
    node_forge.pki.pbe.getCipherForPKCS12PBE = function(oid, params, password) {
      return 'pkcs12-cipher';
    };

    try {
      // 1. Test PKCS#5 PBES2 path
      const oidPBES2 = node_forge.pki.oids['pkcs5PBES2'];
      const resultPBES2 = node_forge.pki.pbe.getCipher(oidPBES2, {}, 'secret');
      assert.strictEqual(resultPBES2, 'pb2-cipher', 'PBES2 should use getCipherForPBES2');

      // 2. Test PKCS#12 PBE path (3-Key TripleDES)
      const oidTripleDES = node_forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
      const resultTripleDES = node_forge.pki.pbe.getCipher(oidTripleDES, {}, 'secret');
      assert.strictEqual(resultTripleDES, 'pkcs12-cipher', 'TripleDES should use getCipherForPKCS12PBE');

      // 3. Test PKCS#12 PBE path (40Bit RC2)
      const oidRC2 = node_forge.pki.oids['pbewithSHAAnd40BitRC2-CBC'];
      const resultRC2 = node_forge.pki.pbe.getCipher(oidRC2, {}, 'secret');
      assert.strictEqual(resultRC2, 'pkcs12-cipher', 'RC2 should use getCipherForPKCS12PBE');

      // 4. Test unsupported OID throws with proper properties
      const unsupportedOid = '1.2.3.4.5';
      let thrown = false;
      try {
        node_forge.pki.pbe.getCipher(unsupportedOid, {}, 'secret');
      } catch (e) {
        thrown = true;
        assert(e instanceof Error, 'Thrown object should be an Error');
        assert.strictEqual(e.oid, unsupportedOid, 'Error should contain the offending OID');
        assert(Array.isArray(e.supportedOids), 'Error should contain supportedOids array');
        assert.deepStrictEqual(e.supportedOids.sort(), [
          'pkcs5PBES2',
          'pbeWithSHAAnd3-KeyTripleDES-CBC',
          'pbewithSHAAnd40BitRC2-CBC'
        ].sort(), 'supportedOids should list all supported names');
      }
      assert(thrown, 'Calling getCipher with an unsupported OID should throw');

    } finally {
      // Restore original implementations
      node_forge.pki.pbe.getCipherForPBES2 = origPBES2;
      node_forge.pki.pbe.getCipherForPKCS12PBE = origPKCS12;
    }

    done();
  });
});