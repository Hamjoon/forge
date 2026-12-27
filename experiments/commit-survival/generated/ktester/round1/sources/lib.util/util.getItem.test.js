const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Mock Flash‑style storage API with configurable behaviours.
 */
function createMockFlash(store = {}, options = {}) {
  const storage = Object.assign({}, store); // shallow copy

  return {
    // presence of `init` signals a flash API to the util code
    init: true,

    setItem(id, value) {
      storage[id] = value;
      return {rval: true};
    },

    getItem(id) {
      // error case
      if (options.errorIds && options.errorIds.includes(id)) {
        return {
          rval: null,
          error: {message: 'Flash storage failure', id: 42, name: 'FlashError'}
        };
      }
      // bad JSON case
      if (options.badJSON && options.badJSON.includes(id)) {
        return {rval: 'eyJpbnZhbGlkIjp9', error: null}; // {"invalid"}
      }
      // missing rval case
      if (options.missingRval && options.missingRval.includes(id)) {
        return {error: null};
      }
      // null entry (no storage object) case
      if (options.noEntry && options.noEntry.includes(id)) {
        return {rval: null, error: null};
      }
      // normal case
      const val = Object.prototype.hasOwnProperty.call(storage, id)
        ? storage[id]
        : null;
      return {rval: val, error: null};
    },

    removeItem(id) {
      delete storage[id];
      return {rval: true};
    },

    // expose raw storage for debugging (not used by tests)
    _raw: storage
  };
}

/**
 * Helpers for mocking Web (localStorage) storage.
 */
function installWebStorage(store) {
  global.localStorage = {
    getItem(id) {
      return Object.prototype.hasOwnProperty.call(store, id)
        ? store[id]
        : null;
    },
    setItem() {/* not needed */},
    removeItem() {/* not needed */}
  };
}
function uninstallWebStorage() {
  // make the identifier `localStorage` exist but be undefined.
  // This avoids a ReferenceError when the code under test accesses the
  // identifier directly.
  global.localStorage = undefined;
}
function makeWebGetItemThrow(err) {
  global.localStorage = {
    getItem() { throw err; },
    setItem() {/* not needed */},
    removeItem() {/* not needed */}
  };
}

/**
 * Test data definitions.
 */
const testGroups = [
  {
    "group": "util.getItem – default location (web first, flash fallback)",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'store1'"},
          {"parameter":"key","value":"'alpha'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "\"A\"",
        "description": "When `location` is omitted the default order is ['web','flash'].  The mock `localStorage.getItem('store1')` returns a base‑64 encoded JSON string `eyJhbHBoYSI6IkEifQ==` (which decodes to `{\\\"alpha\\\":\\\"A\\\"}`).  The function should decode the entry and return the value for key `alpha` – the string \"A\"."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'store2'"},
          {"parameter":"key","value":"'missing'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "null",
        "description": "Default location with web storage present but the requested key does not exist.  `localStorage.getItem('store2')` returns a base‑64 encoded JSON `eyJmb28iOiJiYXIifQ==` ( `{\\\"foo\\\":\\\"bar\\\"}` ).  Since `missing` is not a property, `util.getItem` must return `null`."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'store3'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "null",
        "description": "Default location where no storage object exists.  `localStorage.getItem('store3')` returns `null`.  The function should propagate `null`."
      }
    ]
  },
  {
    "group": "util.getItem – explicit web only location",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeWeb'"},
          {"parameter":"key","value":"'beta'"},
          {"parameter":"location","value":"['web']"}
        ],
        "expected": "\"B\"",
        "description": "Location array forces web storage only.  `localStorage.getItem('storeWeb')` returns base‑64 `eyJiZXRhIjoiQiJ9` ( `{\\\"beta\\\":\\\"B\\\"}` ).  The function must return \"B\"."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeWebMissing'"},
          {"parameter":"key","value":"'x'"},
          {"parameter":"location","value":"['web']"}
        ],
        "expected": "null",
        "description": "Web‑only location but the storage entry is missing (`localStorage.getItem` returns `null`).  Expected result is `null`."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeWebError'"},
          {"parameter":"key","value":"'y'"},
          {"parameter":"location","value":"['web']"}
        ],
        "expected": "Error: WebStorage not available.",
        "description": "Web‑only location but the global `localStorage` object is undefined (simulated by deleting it before the call).  `_callStorageFunction` should throw `Error('WebStorage not available.')`."
      }
    ]
  },
  {
    "group": "util.getItem – explicit flash only location",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"mockFlashApi"},
          {"parameter":"id","value":"'storeFlash'"},
          {"parameter":"key","value":"'gamma'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "\"C\"",
        "description": "Location array forces flash storage only.  `mockFlashApi.getItem('storeFlash')` returns `{rval: 'eyJnYW1tYSI6IkMifQ==', error: null}` (base‑64 of `{\\\"gamma\\\":\\\"C\\\"}`).  The function should decode and return \"C\"."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApi"},
          {"parameter":"id","value":"'storeFlashMissing'"},
          {"parameter":"key","value":"'z'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "null",
        "description": "Flash‑only location where the flash API returns `{rval: null, error: null}` meaning no entry.  Expected result is `null`."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiError"},
          {"parameter":"id","value":"'storeFlashErr'"},
          {"parameter":"key","value":"'z'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "Error: Flash storage failure",
        "description": "Flash‑only location where `mockFlashApiError.getItem` returns `{rval: null, error: {message: 'Flash storage failure', id: 42, name: 'FlashError'}}`.  `_getStorageObject` detects `rval.rval === null && rval.error` and throws an `Error` with the same message, id and name."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeFlashNoApi'"},
          {"parameter":"key","value":"'a'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "Error: Flash local storage not available.",
        "description": "Flash‑only location but the `api` argument is `null`.  `_callStorageFunction` checks `if(args[0] === null)` for flash and throws `Error('Flash local storage not available.')`."
      }
    ]
  },
  {
    "group": "util.getItem – combined location order",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"mockFlashApi"},
          {"parameter":"id","value":"'storeBoth'"},
          {"parameter":"key","value":"'delta'"},
          {"parameter":"location","value":"['flash','web']"}
        ],
        "expected": "\"D\"",
        "description": "Location order `['flash','web']`.  Flash API returns a valid entry (`{rval: 'eyJkZWx0YSI6IkQifQ==', error: null}`).  Because the first type succeeds, the function should return \"D\" without consulting web storage."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiError"},
          {"parameter":"id","value":"'storeBothFallback'"},
          {"parameter":"key","value":"'epsilon'"},
          {"parameter":"location","value":"['flash','web']"}
        ],
        "expected": "\"E\"",
        "description": "Flash fails (error object) but web storage succeeds.  The loop catches the flash exception, continues to the next type (`web`), where `localStorage.getItem('storeBothFallback')` returns base‑64 `eyJlbnBseSI6IkUifQ==` ( `{\\\"epsilon\\\":\\\"E\\\"}` ).  The final result must be \"E\"."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeBothNoWeb'"},
          {"parameter":"key","value":"'zeta'"},
          {"parameter":"location","value":"['flash','web']"}
        ],
        "expected": "Error: Flash local storage not available.",
        "description": "Both types are tried.  Flash is first but `api` is `null`, causing an immediate error.  The error is stored, the loop proceeds to `web`.  If `localStorage` is also undefined, the stored flash exception is re‑thrown, resulting in `Error('Flash local storage not available.')`."
      }
    ]
  },
  {
    "group": "util.getItem – location array containing \"both\" keyword",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"mockFlashApi"},
          {"parameter":"id","value":"'storeBothKeywordFlash'"},
          {"parameter":"key","value":"'theta'"},
          {"parameter":"location","value":"['both']"}
        ],
        "expected": "\"F\"",
        "description": "The location array contains the special value \"both\".  The function first tries flash (using `mockFlashApi`) which returns `{rval: 'eyJ0aGV0YSI6IkYifQ==', error: null}` (base‑64 of `{\\\"theta\\\":\\\"F\\\"}`).  Because the flash call succeeds, the web storage is never consulted and the returned value is the string \"F\"."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiError"},
          {"parameter":"id","value":"'storeBothKeywordWeb'"},
          {"parameter":"key","value":"'iota'"},
          {"parameter":"location","value":"['both']"}
        ],
        "expected": "\"H\"",
        "description": "Location contains \"both\" but the flash call throws an error (`mockFlashApiError.getItem` returns `{rval: null, error: {message:'Flash storage failure', id:42, name:'FlashError'}}`).  The error is caught, the loop proceeds to the web storage which returns base‑64 `{rval:'eyJpb3RhIjoiSCJ9', error:null}` ( `{\\\"iota\\\":\\\"H\\\"}` ).  The function returns the web value \"H\"."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApi"},
          {"parameter":"id","value":"'storeBothKeywordFallback'"},
          {"parameter":"key","value":"'kappa'"},
          {"parameter":"location","value":"['both']"}
        ],
        "expected": "\"I\"",
        "description": "Flash storage is queried first but returns `{rval:null, error:null}` – i.e., no entry – so `_getItem` returns `null`. The function then falls back to web storage which returns base‑64 `{rval:'eyJrYXBwYSI6IkkifQ==', error:null}` ( `{\\\"kappa\\\":\\\"I\\\"}` ).  The final result is the web value \"I\"."
      }
    ]
  },
  {
    "group": "util.getItem – missing or null key arguments",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeMissingKey'"},
          {"parameter":"key","value":"undefined"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "null",
        "description": "The requested key is `undefined`.  The storage object for `storeMissingKey` is `{\\\"someKey\\\":\\\"value\\\"}`.  Because `undefined` is not a property name, `_getItem` returns `null`."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeNullKey'"},
          {"parameter":"key","value":"null"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "null",
        "description": "The requested key is `null`.  The storage entry does not contain a property named `null`, so the function returns `null`."
      }
    ]
  },
  {
    "group": "util.getItem – primitive and complex values",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeNumber'"},
          {"parameter":"key","value":"'num'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": 123,
        "description": "The stored JSON object is `{\\\"num\\\":123}`.  After decoding, `util.getItem` returns the numeric primitive `123`."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeNullValue'"},
          {"parameter":"key","value":"'empty'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "null",
        "description": "The stored JSON object is `{\\\"empty\\\":null}`.  The function correctly returns `null` for an explicit `null` value."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeObject'"},
          {"parameter":"key","value":"'nested'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": {"a":1,"b":true},
        "description": "The stored JSON object is `{\\\"nested\\\":{\\\"a\\\":1,\\\"b\\\":true}}`.  `util.getItem` returns the parsed object `{a:1, b:true}`."
      }
    ]
  },
  {
    "group": "util.getItem – malformed storage data",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeBadBase64'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"undefined"}
        ],
        "expected": "Error: Unexpected token",
        "description": "`localStorage.getItem('storeBadBase64')` returns the string `\"@@@\"` which is not valid base‑64.  `util.decode64` yields a non‑JSON string, causing `JSON.parse` to throw a `SyntaxError`.  The error propagates, so the test expects an error containing the message `Unexpected token`."
      },
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiBadJSON"},
          {"parameter":"id","value":"'storeBadJSON'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "Error: Unexpected token",
        "description": "Flash API returns `{rval:'eyJpbnZhbGlkIjp9', error:null}` which decodes to the string `\"{invalid}\"`.  `JSON.parse` throws a `SyntaxError`.  The function should propagate this error."
      }
    ]
  },
  {
    "group": "util.getItem – empty or unknown location arrays",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeEmptyLoc'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"[]"}
        ],
        "expected": "Error: No storage type succeeded",
        "description": "An empty location array results in the loop never executing a storage type.  After the loop `done` remains `false` and `exception` is `null`, causing `_callStorageFunction` to throw a generic error.  The test expects an error indicating that no storage type succeeded."
      },
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeUnknownLoc'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"['foobar']"}
        ],
        "expected": "Error: No storage type succeeded",
        "description": "The location array contains an unknown type (`'foobar'`).  The loop does not match any `if` clause, so `done` stays `false` and `exception` stays `null`.  `_callStorageFunction` throws an error because no storage type succeeded."
      }
    ]
  },
  {
    "group": "util.getItem – web storage getItem throws exception",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeWebThrow'"},
          {"parameter":"key","value":"'anyKey'"},
          {"parameter":"location","value":"['web']"}
        ],
        "expected": "Error: Access denied",
        "description": "When the selected storage type is web, `localStorage.getItem` is mocked to throw `new Error('Access denied')`. `_callStorageFunction` should let the exception propagate, so `util.getItem` must throw an `Error` with the message *Access denied*."
      }
    ]
  },
  {
    "group": "util.getItem – both location where flash returns null and web throws",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiNoEntry"},
          {"parameter":"id","value":"'storeBothFlashNullWebError'"},
          {"parameter":"key","value":"'keyX'"},
          {"parameter":"location","value":"['both']"}
        ],
        "expected": "Error: WebStorage not available.",
        "description": "Location array contains the special keyword `both`. The flash API (`mockFlashApiNoEntry`) returns `{rval: null, error: null}` – i.e., no entry – so `_getItem` returns `null`. The code then proceeds to the web branch; `localStorage` is deliberately removed, causing `_getStorageObject` to throw `Error('WebStorage not available.')`. The function must propagate this error."
      }
    ]
  },
  {
    "group": "util.getItem – null location argument causes TypeError",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeNullLoc'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"null"}
        ],
        "expected": "TypeError: Cannot convert undefined or null to object",
        "description": "The `location` argument is `null`. Inside `_callStorageFunction` the code executes `for (var idx in location)`. Attempting to iterate over `null` throws a `TypeError`. The test expects that exact error (the exact wording may vary by engine, but it must be a `TypeError`)."
      }
    ]
  },
  {
    "group": "util.getItem – non‑array location argument (string) results in generic failure",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"null"},
          {"parameter":"id","value":"'storeStringLoc'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"'web'"}
        ],
        "expected": "Error: No storage type succeeded",
        "description": "A string is supplied instead of an array. The `for‑in` loop iterates over the string indices (`'0'`, `'1'`, …) which do not match any of the `if (type === ...)` branches, so `done` stays `false`. After the loop `_callStorageFunction` throws a generic `Error('No storage type succeeded')`."
      }
    ]
  },
  {
    "group": "util.getItem – flash API returns malformed object (missing `rval`)",
    "cases": [
      {
        "input": [
          {"parameter":"api","value":"mockFlashApiMissingRval"},
          {"parameter":"id","value":"'storeBadFlashObj'"},
          {"parameter":"key","value":"'any'"},
          {"parameter":"location","value":"['flash']"}
        ],
        "expected": "TypeError: Cannot read property 'replace' of undefined",
        "description": "The flash API’s `getItem` returns `{error: null}` – i.e., the `rval` property is absent. `_getStorageObject` receives `undefined` as `rval` and then calls `util.decode64(rval)`. Since `decode64` expects a string, it tries to execute `input.replace(...)` on `undefined`, causing a `TypeError`. The test expects this error."
      }
    ]
  }
];

const webStore = {
  // default‑location tests
  store1: 'eyJhbHBoYSI6IkEifQ==',          // {"alpha":"A"}
  store2: 'eyJmb28iOiJiYXIifQ==',          // {"foo":"bar"}
  // explicit‑web tests
  storeWeb: 'eyJiZXRhIjoiQiJ9',            // {"beta":"B"}
  // primitive / complex values
  storeNumber: Buffer.from(JSON.stringify({num:123})).toString('base64'),
  storeNullValue: Buffer.from(JSON.stringify({empty:null})).toString('base64'),
  storeObject: Buffer.from(JSON.stringify({nested:{a:1,b:true}})).toString('base64'),
  // malformed base64
  storeBadBase64: '@@@',
  // missing‑key tests
  storeMissingKey: Buffer.from(JSON.stringify({someKey:'value'})).toString('base64'),
  // both‑keyword tests
  storeBothKeywordFlash: Buffer.from(JSON.stringify({theta:'F'})).toString('base64'),
  storeBothKeywordWeb: Buffer.from(JSON.stringify({iota:'H'})).toString('base64'),
  storeBothKeywordFallback: Buffer.from(JSON.stringify({kappa:'I'})).toString('base64')
};

const flashStore = {
  storeFlash: Buffer.from(JSON.stringify({gamma:'C'})).toString('base64'),
  storeBoth: Buffer.from(JSON.stringify({delta:'D'})).toString('base64'),
  storeBothFallback: Buffer.from(JSON.stringify({epsilon:'E'})).toString('base64')
};

describe('util.getItem', function () {
  let flashApi; // default flash API used by the simple tests

  // -------------------------------------------------------------------------
  // Suite‑level setup / teardown
  // -------------------------------------------------------------------------
  before(function () {
    // ensure the global identifier exists (as undefined) so that
    // references to `localStorage` do not raise ReferenceError.
    global.localStorage = undefined;
  });

  after(function () {
    // clean up global
    delete global.localStorage;
  });

  // -------------------------------------------------------------------------
  // Per‑test setup
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // fresh mock flash storage for each test
    flashApi = createMockFlash();
  });

  afterEach(function () {
    // clean up
    flashApi = null;
    uninstallWebStorage();
  });

  // -------------------------------------------------------------------------
  // Simple explicit tests
  // -------------------------------------------------------------------------

  it('should retrieve a previously stored item (flash only)', function () {
    const id = 'myApp';
    const key = 'secret';
    const value = {foo: 'bar', num: 42};

    // Store the object using the public API, forcing flash storage only
    node_forge.util.setItem(flashApi, id, key, value, ['flash']);

    // Retrieve it
    const retrieved = node_forge.util.getItem(flashApi, id, key, ['flash']);

    // The retrieved value must deep‑equal the original object
    assert.deepStrictEqual(retrieved, value);
  });

  it('should return null for a missing key (flash only)', function () {
    const id = 'app2';
    const key = 'nonexistent';

    // No prior setItem call – storage is empty
    const result = node_forge.util.getItem(flashApi, id, key, ['flash']);

    assert.strictEqual(result, null);
  });

  it('should throw when no storage API is available (web only)', function () {
    const id = 'any';
    const key = 'anyKey';

    // No localStorage (global.localStorage is undefined)
    assert.throws(() => {
      node_forge.util.getItem(null, id, key, ['web']);
    }, /WebStorage not available/);
  });

  it('should respect the location preference order', function () {
    const id = 'prefTest';
    const key = 'value';
    const storedObj = {a: 1};

    // Store using flash only
    node_forge.util.setItem(flashApi, id, key, storedObj, ['flash']);

    // Ask for the item with a location order that prefers flash first,
    // then web. Since flash succeeds, the result must be the stored object.
    const result = node_forge.util.getItem(flashApi, id, key, ['flash', 'web']);
    assert.deepStrictEqual(result, storedObj);
  });

  // -------------------------------------------------------------------------
  // Dynamically generated test cases from `testGroups`
  // -------------------------------------------------------------------------

  testGroups.forEach(group => {
    describe(group.group, function () {
      group.cases.forEach(testCase => {
        it(testCase.description, function () {
          // ---------- Resolve input parameters ----------
          const resolveValue = (val) => {
            if (typeof val === 'string') {
              // quoted literal?
              if (/^'.*'$/.test(val)) {
                return val.slice(1, -1);
              }
              // simple literals
              if (val === 'null') return null;
              if (val === 'undefined') return undefined;
              if (val === 'true') return true;
              if (val === 'false') return false;
              // If it looks like a JSON array/object with single quotes,
              // replace and parse.
              if (/^[\[\{]/.test(val)) {
                try {
                  const json = val.replace(/'/g, '"');
                  return JSON.parse(json);
                } catch (_) {
                  // fall through
                }
              }
              // Otherwise treat the raw string as a plain identifier/value.
              return val;
            }
            return val;
          };

          const apiSpecRaw = testCase.input.find(p => p.parameter === 'api').value;
          const apiSpec = resolveValue(apiSpecRaw); // may be string like 'mockFlashApi' or null
          const id = resolveValue(testCase.input.find(p => p.parameter === 'id').value);
          const key = resolveValue(testCase.input.find(p => p.parameter === 'key').value);
          const location = resolveValue(testCase.input.find(p => p.parameter === 'location').value);

          // ---------- Prepare the appropriate storage mock ----------
          // Web storage
          if (apiSpec === null) {
            // Populate web storage with the entry that matches this test's id
            const webEntries = {};
            if (webStore.hasOwnProperty(id)) {
              webEntries[id] = webStore[id];
            }

            // Special handling for cases that need a throwing getItem
            if (testCase.description.includes('throws')) {
              makeWebGetItemThrow(new Error('Access denied'));
            } else {
              installWebStorage(webEntries);
            }
          }

          // Flash storage – create a mock only when the test explicitly asks
          // for a flash API name.
          let flashApiLocal = null;
          if (typeof apiSpec === 'string' && apiSpec.startsWith('mockFlash')) {
            const options = {};

            if (apiSpec === 'mockFlashApiError') {
              options.errorIds = [id];
            } else if (apiSpec === 'mockFlashApiBadJSON') {
              options.badJSON = [id];
            } else if (apiSpec === 'mockFlashApiMissingRval') {
              options.missingRval = [id];
            } else if (apiSpec === 'mockFlashApiNoEntry') {
              options.noEntry = [id];
            }

            flashApiLocal = createMockFlash(flashStore, options);
          }

          // ---------- Resolve expected value ----------
          const expectedRaw = testCase.expected;

          const isError = /^Error:/.test(expectedRaw);
          const isTypeError = /^TypeError:/.test(expectedRaw);
          const isNull = expectedRaw === 'null';
          const isNumber = !isNaN(Number(expectedRaw));
          let expectedValue;

          if (isError || isTypeError) {
            // handled later via assert.throws
          } else if (isNull) {
            expectedValue = null;
          } else if (isNumber) {
            expectedValue = Number(expectedRaw);
          } else {
            // treat as JSON (covers quoted strings and objects)
            expectedValue = JSON.parse(expectedRaw);
          }

          // ---------- Execute the function under test ----------
          const callGetItem = () => node_forge.util.getItem(
            flashApiLocal, id, key, location
          );

          if (isError) {
            const msg = expectedRaw.replace(/^Error:\s*/, '');
            assert.throws(callGetItem, new RegExp(msg));
          } else if (isTypeError) {
            const msg = expectedRaw.replace(/^TypeError:\s*/, '');
            assert.throws(callGetItem, new RegExp(msg));
          } else {
            const result = callGetItem();
            assert.deepStrictEqual(result, expectedValue);
          }
        });
      });
    });
  });
});
