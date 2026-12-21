// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Bun's own modules (bun:test) are built in, like node: modules.
    settings: { 'import/core-modules': ['bun:test'] },
  },
]);
