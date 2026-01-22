#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { App } from './App.js';

// Clear screen and render the app
console.clear();

const { waitUntilExit } = render(<App />);

waitUntilExit().then(() => {
  console.log('Dashboard closed. Goodbye!');
  process.exit(0);
});
