'use strict';

/** Return a greeting for the given name. */
function greet(name) {
  const who = (name && String(name).trim()) || 'world';
  return `Hello, ${who}!`;
}

module.exports = { greet };
