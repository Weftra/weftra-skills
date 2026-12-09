#!/usr/bin/env node
'use strict';

const { greet } = require('./greet');

const name = process.argv.slice(2).join(' ');
console.log(greet(name));
