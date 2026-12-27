let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('\n').filter(line => line && !line.startsWith('-----'));
    bodyLines.forEach(line => {
      assert.ok(line.length <= maxLine, `Line length ${line.length} exceeds maxline ${maxLine}`);
    });

    done();
  });
});