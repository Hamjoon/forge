const assert = require('assert');
const zlib = require('zlib');
const node_forge = require('node-forge');

const util = node_forge.util;
function makeApi(binary) {
  return {
    deflate: function (b64) {
      // The incoming data is irrelevant for these tests; we just return the
      // pre‑crafted binary payload.
      return { rval: util.encode64(binary) };
    }
  };
}
function makeApiWithResult(result) {
  return { deflate: function () { return result; } };
}
function escapeBinary(bin) {
  return bin.replace(/[\s\S]/g, c => {
    const code = c.charCodeAt(0);
    return code < 32 || code > 126 ? '\\x' + code.toString(16).padStart(2, '0') : c;
  });
}

describe('util.deflate', function () {
  let mockApi;

  // Create a mock flash‑like API that mimics the interface used by util.deflate.
  // The API receives a base64‑encoded binary string, decodes it, compresses it
  // with Node's zlib (producing a standard zlib stream), and returns an object
  // with a `rval` property containing the base64‑encoded compressed data.
  before(function () {
    mockApi = {
      deflate: function (b64) {
        // Decode the base64 string to a binary‑encoded string.
        const binary = Buffer.from(b64, 'base64').toString('binary');
        // Convert the binary string to a Buffer so that zlib can work with it.
        const buf = Buffer.from(binary, 'binary');
        // Produce a zlib‑formatted (header + payload + Adler‑32 trailer) output.
        const compressed = zlib.deflateSync(buf);
        // Return the result in the same shape the real flash API would.
        return { rval: compressed.toString('base64') };
      }
    };
  });

  beforeEach(function () {
    // No per‑test setup required at the moment.
  });

  afterEach(function () {
    // No per‑test teardown required at the moment.
  });

  after(function () {
    // Nothing to clean up globally.
  });

  it('should return a full zlib stream when raw is false', function () {
    const input = 'The quick brown fox jumps over the lazy dog';
    // Expected result: zlib‑formatted stream (header + payload + trailer)
    const expected = zlib.deflateSync(Buffer.from(input, 'utf8')).toString('binary');

    const actual = node_forge.util.deflate(mockApi, input, false);
    assert.strictEqual(actual, expected, 'deflate with raw=false did not match expected zlib output');
  });

  it('should strip the zlib header and trailer when raw is true', function () {
    const input = 'The quick brown fox jumps over the lazy dog';
    // Expected result: raw DEFLATE data (no header, no Adler‑32 trailer)
    const expectedRaw = zlib.deflateRawSync(Buffer.from(input, 'utf8')).toString('binary');

    const actualRaw = node_forge.util.deflate(mockApi, input, true);
    assert.strictEqual(actualRaw, expectedRaw, 'deflate with raw=true did not return raw DEFLATE data');
  });

  it('should correctly handle empty input', function () {
    const input = '';
    const expected = zlib.deflateSync(Buffer.from(input, 'utf8')).toString('binary');
    const actual = node_forge.util.deflate(mockApi, input, false);
    assert.strictEqual(actual, expected, 'deflate on empty string failed');
  });

    it('returns a full zlib stream when raw is false', function () {
        const input = 'The quick brown fox jumps over the lazy dog';
        const expected = zlib.deflateSync(Buffer.from(input, 'utf8')).toString('binary');
        const api = {
          deflate: function (b64) {
            // mimic the real flash API: compress with zlib and return base64
            const binary = Buffer.from(b64, 'base64').toString('binary');
            const buf = Buffer.from(binary, 'binary');
            const compressed = zlib.deflateSync(buf);
            return { rval: compressed.toString('base64') };
          }
        };
        const actual = util.deflate(api, input, false);
        assert.strictEqual(actual, expected, 'deflate with raw=false did not match expected zlib output');
      });

    it('strips header/trailer correctly for various raw flag scenarios', function () {
        const cases = [
          {
            description: 'raw = false → full stream returned',
            binary: '\x78\x9cABCDTRLR',
            raw: false,
            expected: '\x78\x9cABCDTRLR'
          },
          {
            description: 'raw = true, FLG without 0x20 → 2‑byte header stripped',
            binary: '\x78\x01ABCDTRLR',
            raw: true,
            expected: 'ABCD'
          },
          {
            description: 'raw = true, FLG with 0x20 → 6‑byte header+dict stripped',
            binary: '\x78\x21DICTABCDTRLR',
            raw: true,
            expected: 'ABCD'
          }
        ];
    
        cases.forEach(c => {
          const api = makeApi(c.binary);
          const actual = util.deflate(api, 'irrelevant', c.raw);
          assert.strictEqual(actual, c.expected, `Failed case: ${c.description}`);
        });
      });

    it('does not strip when raw argument is omitted (undefined)', function () {
        const binary = '\x78\x01PAYLOAD\x00\x00\x00\x00';
        const api = makeApi(binary);
        const actual = util.deflate(api, 'any data');
        assert.strictEqual(actual, binary, 'When raw is undefined the full stream must be returned');
      });

    it('returns empty string when raw=true and payload is empty', function () {
        const binary = '\x78\x01\x00\x00\x00\x00'; // header + trailer only
        const api = makeApi(binary);
        const actual = util.deflate(api, 'irrelevant', true);
        assert.strictEqual(actual, '', 'Empty payload should result in empty string after stripping');
      });

    it('handles raw=true with dict flag set and returns correct payload', function () {
        const binary = '\x78\x20ABCDDATA\x12\x34\x56\x78';
        const api = makeApi(binary);
        const actual = util.deflate(api, "doesn't matter", true);
        assert.strictEqual(actual, 'DATA', 'Payload after dict header should be "DATA"');
      });

    it('handles empty input string with raw=false', function () {
        const api = {
          deflate: function (b64) {
            return { rval: util.encode64('') };
          }
        };
        const actual = util.deflate(api, '', false);
        assert.strictEqual(actual, '', 'Empty input should round‑trip to empty string');
      });

    it('throws TypeError when API object does not provide a deflate function', function () {
        const api = {}; // no deflate
        assert.throws(() => util.deflate(api, 'foo', false), TypeError);
      });

    it('throws TypeError when api.deflate returns {rval: null}', function () {
        const api = makeApiWithResult({ rval: null });
        assert.throws(() => util.deflate(api, 'anything', false), TypeError);
      });

    it('throws TypeError when api is undefined', function () {
        assert.throws(() => util.deflate(undefined, 'any', false), TypeError);
      });

    it('throws TypeError when api is null', function () {
        assert.throws(() => util.deflate(null, 'any', false), TypeError);
      });

    it('throws TypeError when api.deflate is not a function', function () {
        const api = { deflate: 123 };
        assert.throws(() => util.deflate(api, 'data', false), TypeError);
      });

    it('throws TypeError when api.deflate returns object without rval', function () {
        const api = makeApiWithResult({});
        assert.throws(() => util.deflate(api, 'any', false), TypeError);
      });

    it('throws TypeError when api.deflate returns non‑string rval', function () {
        const api = makeApiWithResult({ rval: 123 });
        assert.throws(() => util.deflate(api, 'any', false), TypeError);
      });

    it('throws TypeError when bytes argument is undefined', function () {
        const api = {
          deflate: function (b64) {
            return { rval: util.encode64('') };
          }
        };
        assert.throws(() => util.deflate(api, undefined, false), TypeError);
      });

    it('throws TypeError when bytes argument is not a string (e.g., number)', function () {
        const api = {
          deflate: function (b64) {
            return { rval: util.encode64('') };
          }
        };
        assert.throws(() => util.deflate(api, 12345, false), TypeError);
      });
});
