import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

/**
 * Configuración de ESLint (formato "flat config").
 *
 * - js.configs.recommended: reglas básicas de JavaScript (variables sin usar, etc.).
 * - reactHooks: verifica el uso correcto de hooks (useState, useEffect...).
 * - reactRefresh.configs.vite: avisa si un archivo rompe la recarga en caliente de Vite.
 */
export default defineConfig([
  // Carpetas que no se analizan
  globalIgnores(['dist', 'coverage']),

  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
  },

  // Archivos de prueba: habilita describe, it, expect, vi (globals de Vitest)
  {
    files: ['**/*.test.{js,jsx}', 'src/setupTests.js'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.vitest },
    },
  },
]);
