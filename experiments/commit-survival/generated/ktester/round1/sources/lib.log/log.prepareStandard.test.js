const assert = require('assert');
const node_forge = require('node-forge');

describe('log.prepareStandard', function () {
  // The library initialises its internal state on first require,
  // so we don't need any special setup here.
  before(function () {
    // Ensure the console logger does not interfere with our tests.
    // The library creates a console logger automatically; we simply
    // make sure it exists so that later calls (if any) don't throw.
    if (!node_forge.log.consoleLogger) {
      // Force creation by accessing a level function once.
      node_forge.log.error('test', 'init');
    }
  });

  beforeEach(function () {
    // Nothing to initialise per‑test; each test creates its own
    // message object.
  });

  afterEach(function () {
    // No mutable global state is altered by `prepareStandard`,
    // so nothing to clean up.
  });

  after(function () {
    // No global teardown required.
  });

  it('should add a standard property with the correct format', function () {
    const msg = {
      level: 'error',
      category: 'myCategory',
      message: 'Something went wrong',
      // other fields are optional for this test
    };

    // Call the function under test
    node_forge.log.prepareStandard(msg);

    // Expected format: "LEVEL [category] message"
    const expected = 'ERROR [myCategory] Something went wrong';
    assert.strictEqual(msg.standard, expected);
  });

  it('should not overwrite an existing standard property', function () {
    const original = 'CUSTOM STANDARD';
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'msg',
      standard: original
    };

    node_forge.log.prepareStandard(msg);

    // The original value must stay untouched
    assert.strictEqual(msg.standard, original);
  });

  it('should work for all defined log levels', function () {
    const levels = ['none', 'error', 'warning', 'info', 'debug', 'verbose', 'max'];
    levels.forEach(level => {
      const msg = {
        level,
        category: 'cat',
        message: `msg-${level}`
      };
      node_forge.log.prepareStandard(msg);
      const expected = `${level.toUpperCase()} [cat] msg-${level}`;
      assert.strictEqual(msg.standard, expected);
    });
  });

    it('should render empty brackets when category is an empty string', function () {
        const msg = {
          level: 'debug',
          category: '',
          message: 'debugging',
        };
        node_forge.log.prepareStandard(msg);
        const expected = 'DEBUG [] debugging';
        assert.strictEqual(msg.standard, expected);
      });

    it('should handle the lowest defined level ("none") correctly', function () {
        const msg = {
          level: 'none',
          category: 'system',
          message: 'init',
        };
        node_forge.log.prepareStandard(msg);
        const expected = 'NONE [system] init';
        assert.strictEqual(msg.standard, expected);
      });

    it('should throw TypeError for invalid inputs', function () {
        const invalidCases = [
          // null message
          { value: null, description: 'null message' },
          // primitive number
          { value: 12345, description: 'numeric primitive' },
          // missing level property
          { value: { category: 'test', message: 'Missing level property' }, description: 'missing level' },
          // unknown level string
          { value: { level: 'nonexistent', category: 'test', message: 'Unknown level' }, description: 'unknown level' },
          // empty level string
          { value: { level: '', category: 'test', message: 'Empty level string' }, description: 'empty level' }
        ];
    
        invalidCases.forEach(testCase => {
          assert.throws(
            () => {
              // The function is expected to throw when accessing properties on
              // an invalid message object.
              node_forge.log.prepareStandard(testCase.value);
            },
            TypeError,
            `Expected TypeError for case: ${testCase.description}`
          );
        });
      });
});
