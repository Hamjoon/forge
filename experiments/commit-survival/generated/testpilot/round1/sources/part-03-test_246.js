let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.generalizedTimeToDate', function(done) {
    // Helper to compute expected timestamp (ms since epoch)
    function expectedTimestamp(str) {
      // Parse the components
      const YYYY = parseInt(str.substr(0, 4), 10);
      const MM   = parseInt(str.substr(4, 2), 10) - 1; // 0‑based month
      const DD   = parseInt(str.substr(6, 2), 10);
      const hh   = parseInt(str.substr(8, 2), 10);
      const mm   = parseInt(str.substr(10, 2), 10);
      const ss   = parseInt(str.substr(12, 2), 10);
      let ms = 0;
      let offset = 0; // signed offset in ms

      // fraction of seconds
      if(str.charAt(14) === '.') {
        ms = Math.round(parseFloat(str.substr(14)) * 1000);
      }

      // timezone handling
      const lastChar = str.charAt(str.length - 1);
      if (lastChar === 'Z') {
        // UTC, no offset
        offset = 0;
      } else {
        // look for +hh'mm' or -hh'mm' at the end
        const tzPos = str.length - 5; // position of + or -
        const sign = str.charAt(tzPos);
        if (sign === '+' || sign === '-') {
          const tzHour = parseInt(str.substr(tzPos + 1, 2), 10);
          const tzMin  = parseInt(str.substr(tzPos + 4, 2), 10);
          const tzMs = (tzHour * 60 + tzMin) * 60 * 1000;
          offset = (sign === '+') ? -tzMs : tzMs; // matches the implementation
        }
      }

      // Base UTC timestamp (as if the time were UTC)
      const base = Date.UTC(YYYY, MM, DD, hh, mm, ss, ms);
      // Apply signed offset
      return base + offset;
    }

    // Test vectors covering all supported formats
    const cases = [
      // UTC (Z) without fraction
      "20231225123045Z",
      // UTC (Z) with fraction
      "20231225123045.123Z",
      // Positive offset (+hh'mm')
      "20231225123045+0200",
      // Negative offset (-hh'mm')
      "20231225123045-0530",
      // Positive offset with fraction
      "20231225123045.500+0130",
      // Negative offset with fraction
      "20231225123045.250-0145"
    ];

    cases.forEach(gentime => {
      const resultDate = node_forge.asn1.generalizedTimeToDate(gentime);
      const expected = expectedTimestamp(gentime);
      assert.strictEqual(resultDate.getTime(), expected,
        `Failed for "${gentime}": expected ${new Date(expected).toISOString()}, got ${resultDate.toISOString()}`);
    });

    done();
  });
});