#!/usr/bin/env node

import { createApp } from '../dist/build-app-with.mjs';
import { runCli } from './run-cli.js';

await runCli(createApp);
