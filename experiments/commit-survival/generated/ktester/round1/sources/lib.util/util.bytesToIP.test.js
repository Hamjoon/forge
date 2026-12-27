const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToIP', function () {
  // No special global setup required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  // ---------------------------------------------------------------------------
  // Helper data for the “convert binary strings” test case
  // ---------------------------------------------------------------------------
  const cases = [
    {
      // 192.168.1.1 -> c0a80101
      bytes: node_forge.util.hexToBytes('c0a80101'),
      expected: '192.168.1.1',
      description: 'IPv4 address 192.168.1.1'
    },
    {
      // IPv6 address: 2001:0db8:85a3:0000:0000:8a2e:0370:7334
      // Hex without colons: 20010db885a3000000008a2e03707334
      bytes: node_forge.util.hexToBytes('20010db885a3000000008a2e03707334'),
      expected: '2001:db8:85a3::8a2e:370:7334',
      description: 'IPv6 address 2001:db8:85a3::8a2e:370:7334'
    },
    {
      // IPv6 loopback ::1 -> 0000...0001
      bytes: node_forge.util.hexToBytes('00000000000000000000000000000001'),
      expected: '::1',
      description: 'IPv6 loopback address ::1'
    }
  ];

  it('should convert a 4‑byte IPv4 address to dotted decimal string', function () {
    // 192.168.1.1 -> [0xC0, 0xA8, 0x01, 0x01]
    const buf = node_forge.util.createBuffer();
    buf.putByte(0xC0).putByte(0xA8).putByte(0x01).putByte(0x01);
    const bytes = buf.getBytes(); // binary string
    const ip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(ip, '192.168.1.1');
  });

  it('should convert a 16‑byte IPv6 address to its canonical string representation', function () {
    // IPv6 address: 2001:0db8:85a3:0000:0000:8a2e:0370:7334
    // Hex without colons: 20010db885a3000000008a2e03707334
    const hex = '20010db885a3000000008a2e03707334';
    const bytes = node_forge.util.hexToBytes(hex);
    const ip = node_forge.util.bytesToIP(bytes);
    // Expected canonical (compressed) form
    assert.strictEqual(ip, '2001:db8:85a3::8a2e:370:7334');
  });

  it('should correctly handle the IPv6 loopback address ::1', function () {
    // ::1 => 15 zero bytes + 0x01
    const arr = new Uint8Array(16);
    arr[15] = 0x01;
    // Convert Uint8Array to a binary string that forge can work with
    const bytes = node_forge.util.createBuffer(String.fromCharCode.apply(null, arr)).getBytes();
    const ip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(ip, '::1');
  });

  it('should return null for an unsupported byte length (e.g., 5 bytes)', function () {
    const buf = node_forge.util.createBuffer();
    buf.putByte(1).putByte(2).putByte(3).putByte(4).putByte(5);
    const bytes = buf.getBytes();
    const ip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(ip, null);
  });

  it('should return null for an empty string', function () {
    const ip = node_forge.util.bytesToIP('');
    assert.strictEqual(ip, null);
  });

  it('should correctly convert binary strings to IPv4/IPv6 textual representation', function () {
    cases.forEach(({bytes, expected, description}) => {
      const result = node_forge.util.bytesToIP(bytes);
      assert.strictEqual(
        result,
        expected,
        `Failed case: ${description}\n` +
        `Input (hex): ${node_forge.util.bytesToHex(bytes)}\n` +
        `Expected: ${expected}\n` +
        `Got: ${result}`
      );
    });
  });
});
