/*
 * ScamSense Node tests. Run with:
 *   node --test tests/
 *
 * They load the real js/model.json and the real app code (inference.js, rules.js, engine.js)
 * and run the same checks as tests/tests.html in the browser.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const inference = require('../js/inference.js');
const rules = require('../js/rules.js');
const engine = require('../js/engine.js');
const { examples } = require('../js/examples.js');
const { runCases } = require('./cases.js');

const ROOT = path.join(__dirname, '..');
const modelPath = path.join(ROOT, 'js', 'model.json');
const fixturePath = path.join(__dirname, 'parity_fixture.json');

const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

const results = runCases({
  checkMessage: engine.checkMessage,
  badgeFor: engine.badgeFor,
  modelProbability: inference.modelProbability,
  modelDecision: inference.modelDecision,
  evaluateRules: rules.evaluateRules,
  examples,
  model,
  fixture
});

test('model file is small (under 300 KB)', () => {
  const size = fs.statSync(modelPath).size;
  assert.ok(size < 300 * 1024, `js/model.json is ${(size / 1024).toFixed(1)} KB`);
});

test('model JSON uses only plain numbers and strings', () => {
  assert.equal(typeof model.intercept, 'number');
  assert.ok(model.word.terms.length > 100, 'word vocabulary should be trained');
  assert.ok(model.char.terms.length > 100, 'char vocabulary should be trained');
  for (const key of ['terms', 'idfs', 'coefs']) {
    assert.ok(Array.isArray(model.word[key]));
    assert.ok(Array.isArray(model.char[key]));
  }
});

for (const item of results) {
  test(item.name, () => {
    assert.ok(item.pass, item.detail || 'check failed');
  });
}

test('all checks ran', () => {
  assert.ok(results.length >= 25, `only ${results.length} checks ran`);
});
