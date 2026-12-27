const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // RSA key generation can be a little slow – give the test more time.
  this.timeout(10000);

  it('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('-----')); // drop empty lines & delimiters

    bodyLines.forEach(line => {
      assert.ok(
        line.length <= maxLine,
        `Line length ${line.length} exceeds maxLine ${maxLine}`
      );
    });

    // All checks passed – signal Mocha that the async test is done
    done();
  });
});