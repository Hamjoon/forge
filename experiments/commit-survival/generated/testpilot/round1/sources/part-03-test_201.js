let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the exported object directly

describe('test node_forge', function () {
  it('test node-forge.pki.RDNAttributesAsArray', function (done) {
    // Create a sample RDN object that matches what forge expects.
    // An RDN is an object with an `attributes` array.
    const rdn = {
      attributes: [
        { type: '2.5.4.3',  value: 'example.com' },   // commonName
        { type: '2.5.4.10', value: 'My Company' }    // organizationName
      ]
    };

    // Call without a message‑digest object.
    const attrs = forge.pki.RDNAttributesAsArray(rdn);
    assert(Array.isArray(attrs), 'Result should be an array');
    assert.strictEqual(attrs.length, rdn.attributes.length,
      'Array length should match the RDN length');

    for (let i = 0; i < rdn.attributes.length; ++i) {
      assert.strictEqual(attrs[i].type, rdn.attributes[i].type,
        `Attribute ${i} type should match`);
      assert.strictEqual(attrs[i].value, rdn.attributes[i].value,
        `Attribute ${i} value should match`);
    }

    // Call with a message‑digest object – the output should be identical.
    const md = forge.md.sha256.create();
    const attrsWithMd = forge.pki.RDNAttributesAsArray(rdn, md);
    assert.deepStrictEqual(attrsWithMd, attrs,
      'Result should be identical when md is supplied');

    done();
  });
});