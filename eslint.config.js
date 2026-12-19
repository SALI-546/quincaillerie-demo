import js from '@eslint/js'
import globals from 'globals'

export default [
  { ignores: ['outils/**', 'node_modules/**', 'test-results/**'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules: { eqeqeq: ['error', 'always', { null: 'ignore' }], 'no-var': 'error', 'prefer-const': 'error', 'no-unused-vars': ['error', { ignoreRestSiblings: true }], 'no-shadow': 'off', 'no-undef': 'error', 'no-console': ['error', { allow: ['warn', 'error'] }] },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker } } },
  { files: ['essais/**', '*.config.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } }, rules: { 'no-console': 'off' } },
]
