let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.bytesFromIPv6', function(done) {
    const cases = [
      {
        ip: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
        expectedHex: '20010db885a3000000008a2e03707334'
      },
      {
        ip: '2001:db8::',
        expectedHex: '20010db8000000000000000000000000'
      },
      {
        ip: '::1',
        expectedHex: '00000000000000000000000000000001'
      },
      {
        ip: '0:0:0:0:0:0:0:0',
        expectedHex: '00000000000000000000000000000000'
      },
      {
        ip: '2001:db8:85a3::8a2e:370:7334',
        expectedHex: '20010db885a3000000008a2e03707334'
      }
    ];

    cases.forEach(({ip, expectedHex}) => {
      const bytes = node_forge.util.bytesFromIPv6(ip);
      const hex = node_forge.util.bytesToHex(bytes);
      assert.strictEqual(hex, expectedHex, `IPv6 ${ip} should convert to ${expectedHex}`);
    });

    done();
  });
});