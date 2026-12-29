import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['mockup/', '.superpowers/'] },
  js.configs.recommended,
  { files: ['site/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['test/**/*.js', 'tools/**/*.mjs', 'eslint.config.js'], languageOptions: { globals: globals.node } },
  {
    files: ['site/**/*.js'],
    ignores: ['site/storage.js', 'site/frame.js'],
    rules: {
      'no-restricted-globals': ['error', 'localStorage'],
      'no-restricted-properties': ['error', { object: 'window', property: 'localStorage' }, { object: 'globalThis', property: 'localStorage' }],
    },
  },
  {
    files: [
      'site/rules.js',
      'site/progress.js',
      'site/save.js',
      'site/data.js',
      'site/sports/*/rules.js',
      'site/sports/*/physics.js',
      'site/sports/*/match.js',
    ],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'Date', 'performance'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }],
    },
  },
];
