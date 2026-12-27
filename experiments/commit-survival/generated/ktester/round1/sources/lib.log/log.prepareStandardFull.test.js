const assert = require('assert');
const node_forge = require('node-forge');

describe('log.prepareStandardFull', function () {
  // a fresh message object for each test
  let msg;

  before(function () {
    // No global initialization required for this module
  });

  beforeEach(function () {
    // create a minimal valid log message
    msg = {
      level: 'info',               // one of the defined levels
      category: 'testCategory',    // arbitrary category string
      message: 'Test message %s', // raw message (no interpolation yet)
      arguments: ['arg1']          // extra arguments that would be used for interpolation
    };
  });

  afterEach(function () {
    // clean up the reference – not strictly necessary but keeps the
    // test environment tidy
    msg = null;
  });

  after(function () {
    // No teardown needed for node-forge's logging subsystem
  });

  it('should create standardFull when missing', function () {
    // pre‑condition: standardFull does not exist
    assert.ok(!('standardFull' in msg));

    // invoke the function under test
    node_forge.log.prepareStandardFull(msg);

    // verify that prepareStandard was called internally
    assert.ok('standard' in msg, 'standard field should be added');

    // expected format: "LEVEL [category] message"
    const expectedStandardFull = `${msg.level.toUpperCase()} [${msg.category}] ${msg.message}`;

    // the function copies the standard field to standardFull
    assert.strictEqual(msg.standardFull, expectedStandardFull);
  });

  it('should leave existing standardFull untouched', function () {
    // set an existing standardFull value
    const existing = 'already set';
    msg.standardFull = existing;

    // also set a standard field to see that it is not overwritten
    msg.standard = 'SHOULD NOT CHANGE';

    // invoke the function under test
    node_forge.log.prepareStandardFull(msg);

    // ensure the original value is preserved
    assert.strictEqual(msg.standardFull, existing);
    // ensure the standard field was not altered by the call
    assert.strictEqual(msg.standard, 'SHOULD NOT CHANGE');
  });

    it('should behave according to the specification for all cases', function () {
        // -----------------------------------------------------------------------
        // Test case definitions (mirroring the supplied JSON)
        // -----------------------------------------------------------------------
        const cases = [
          {
            description:
              "When both 'standardFull' and 'standard' are missing, prepareStandardFull " +
              "should create 'standard' via prepareStandard and copy it to 'standardFull'.",
            // input message object
            message: {
              level: 'info',
              category: 'testCat',
              message: 'Hello %s',
              arguments: ['World']
            },
            // expectations
            expectStandard: 'INFO [testCat] Hello %s',
            expectStandardFull: 'INFO [testCat] Hello %s',
            // 'standard' should not exist beforehand
            preExistingStandard: false,
            preExistingStandardFull: false
          },
          {
            description:
              "If 'standardFull' already exists, the function must return early without " +
              "adding a 'standard' property.",
            message: {
              standardFull: 'already set',
              level: 'warning',
              category: 'cat',
              message: 'Ignored',
              arguments: []
            },
            expectStandard: undefined, // no new standard should be added
            expectStandardFull: 'already set',
            preExistingStandard: false,
            preExistingStandardFull: true
          },
          {
            description:
              "When 'standardFull' is missing but a 'standard' property already exists, " +
              "prepareStandardFull should copy that value to 'standardFull' and leave 'standard' untouched.",
            message: {
              standard: 'CUSTOM STANDARD',
              level: 'debug',
              category: 'cat2',
              message: 'Unused',
              arguments: []
            },
            expectStandard: 'CUSTOM STANDARD',
            expectStandardFull: 'CUSTOM STANDARD',
            preExistingStandard: true,
            preExistingStandardFull: false
          }
        ];
    
        // -----------------------------------------------------------------------
        // Execute each case
        // -----------------------------------------------------------------------
        cases.forEach(({ description, message, expectStandard, expectStandardFull,
                         preExistingStandard, preExistingStandardFull }) => {
          // Clone the message to avoid cross‑test mutation
          msg = JSON.parse(JSON.stringify(message));
    
          // Sanity check the pre‑conditions
          assert.strictEqual(
            Object.prototype.hasOwnProperty.call(msg, 'standardFull'),
            preExistingStandardFull,
            `${description} – pre‑condition for 'standardFull' failed`
          );
          assert.strictEqual(
            Object.prototype.hasOwnProperty.call(msg, 'standard'),
            preExistingStandard,
            `${description} – pre‑condition for 'standard' failed`
          );
    
          // Call the function under test
          node_forge.log.prepareStandardFull(msg);
    
          // -------------------------------------------------------------------
          // Verify expectations
          // -------------------------------------------------------------------
          if (expectStandard !== undefined) {
            // 'standard' should exist and have the expected value
            assert.ok('standard' in msg, `${description} – 'standard' missing`);
            assert.strictEqual(
              msg.standard,
              expectStandard,
              `${description} – unexpected 'standard' value`
            );
          } else {
            // When undefined we expect that the function did NOT create it
            assert.ok(
              !('standard' in msg),
              `${description} – 'standard' should not have been added`
            );
          }
    
          // 'standardFull' must always exist after the call
          assert.ok(
            'standardFull' in msg,
            `${description} – 'standardFull' missing after call`
          );
          assert.strictEqual(
            msg.standardFull,
            expectStandardFull,
            `${description} – unexpected 'standardFull' value`
          );
        });
      });
});
