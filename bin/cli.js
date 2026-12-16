#!/usr/bin/env node

import { createApp } from '../src/create-app.js';
import { runCli } from './run-cli.js';

await runCli(createApp);
