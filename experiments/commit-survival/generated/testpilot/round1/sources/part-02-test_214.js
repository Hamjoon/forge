let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('\n').filter(l => l && !l.startsWith('-----'));
    // every line (except possibly the last) must be <= maxLine characters
    lines.forEach(line => {
      assert.ok(line.length <= maxLine, `PEM line length ${line.length} exceeds maxline ${maxLine}`);
    });

    done();
  });
});