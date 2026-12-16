import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  target: 'node',
  mode: 'production',
  entry: './src/create-app.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'build-app-with.mjs',
    clean: true,
    library: {
      type: 'module'
    }
  },
  experiments: {
    outputModule: true
  },
  externals: [
    'inquirer',
    'fs-extra',
    'execa',
    'chalk',
    'ora'
  ],
  optimization: {
    minimize: false
  },
  stats: 'minimal'
};
