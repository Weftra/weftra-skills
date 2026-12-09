'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { greet } = require('../src/greet');

test('greets a given name', () => {
  assert.equal(greet('Ada'), 'Hello, Ada!');
});

test('falls back to world when no name is given', () => {
  assert.equal(greet(''), 'Hello, world!');
  assert.equal(greet(undefined), 'Hello, world!');
});
