// ESLint 9 flat config. `bun run lint` must pass with zero warnings (CI).
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// `lint` runs with --cache, and ESLint keys the cache on this config, not on the plugins'
// real versions: the lockfile's hash in `settings` makes any dependency change lint everything again.
const lockfile = createHash('sha256').update(readFileSync(new URL('../../bun.lock', import.meta.url))).digest('hex')

export default defineConfig([
  globalIgnores(['dist']),
  { settings: { lockfile } },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    plugins: { 'react-refresh': reactRefresh.plugin },
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // TODO: the React Compiler rules that eslint-plugin-react-hooks 7 added
    // are only clean in the scheduler section so far. Fix the rest of the
    // app and drop this block.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/scheduler/**', 'src/career/**'],
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
    },
  },
  {
    // Web Worker entry points run in a DedicatedWorkerGlobalScope, not a window.
    files: ['src/**/workers/**/*.ts'],
    languageOptions: { globals: globals.worker },
  },
  {
    // Node-side config files (vite, tailwind, postcss).
    files: ['*.{js,ts}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
])
