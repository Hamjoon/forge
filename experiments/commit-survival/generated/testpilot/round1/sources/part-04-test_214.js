let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('\n')
            .filter(line => line && !line.startsWith('-----'));
        maxLines.forEach(line => {
            assert(line.length <= maxLine,
                `PEM body line length (${line.length}) exceeds maxline (${maxLine})`);
        });

        done();
    });
});