export const HEALTH_ROUTE_JS = `var express = require('express');
var router = express.Router();

// The home page is served from public/index.html.
router.get('/health', function(req, res) {
  res.json({ status: 'ok' });
});

module.exports = router;
`;

const APP = `import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import logger from 'morgan';

import indexRouter from './routes/index.js';
import usersRouter from './routes/users.js';

const app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(import.meta.dirname, '..', 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// Express recognises error handlers by their four parameters.
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
});

export default app;
`;

const SERVER = `import app from './app.js';

const port = Number(process.env.PORT ?? 3000);

app.listen(port, (error) => {
  if (error) throw error;
  console.log(\`Server running at http://localhost:\${port}\`);
});
`;

const INDEX_ROUTE = `import { Router } from 'express';

const router = Router();

// The home page is served from public/index.html.
router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

export default router;
`;

const USERS_ROUTE = `import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.send('respond with a resource');
});

export default router;
`;

export const TYPESCRIPT_FILES = [
  [['src', 'app.ts'], APP],
  [['src', 'server.ts'], SERVER],
  [['src', 'routes', 'index.ts'], INDEX_ROUTE],
  [['src', 'routes', 'users.ts'], USERS_ROUTE]
];

export const TSCONFIG = {
  compilerOptions: {
    target: 'ES2023',
    module: 'NodeNext',
    moduleResolution: 'NodeNext',
    rootDir: 'src',
    outDir: 'dist',
    types: ['node'],
    strict: true,
    skipLibCheck: true,
    sourceMap: true
  },
  include: ['src']
};
