let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('\n')
      .filter(l => l.length > 0 && !l.startsWith('-----')); // ignore header/footer and empty line
    // Ensure each line length does not exceed maxLine
    lines.forEach((line, idx) => {
      assert.ok(line.length <= maxLine,
        `Line ${idx + 1} exceeds maxline (${line.length} > ${maxLine})`);
    });

    done();
  });
});