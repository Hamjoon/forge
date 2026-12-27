let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.estimateCores', function (done) {
    try {
      // Test with explicit min/max options
      const opts = { min: 1, max: 8 };
      // `estimateCores` returns the core count synchronously, not via a callback.
      const result = node_forge.util.estimateCores(opts);
      // The function may return a plain number or an object with a `cores` property.
      const cores = (result && typeof result === 'object' && 'cores' in result)
        ? result.cores
        : result;

      // Ensure we have a valid integer within the requested range.
      assert.ok(Number.isInteger(cores), 'cores should be an integer');
      assert.ok(
        cores >= opts.min && cores <= opts.max,
        `cores (${cores}) should be within the range ${opts.min}-${opts.max}`
      );

      // Test the default behavior (no options supplied)
      const defaultResult = node_forge.util.estimateCores();
      const defaultCores = (defaultResult && typeof defaultResult === 'object' && 'cores' in defaultResult)
        ? defaultResult.cores
        : defaultResult;

      assert.ok(Number.isInteger(defaultCores), 'default cores should be an integer');
      assert.ok(defaultCores > 0, 'default cores should be a positive number');

      done();
    } catch (e) {
      done(e);
    }
  });
});