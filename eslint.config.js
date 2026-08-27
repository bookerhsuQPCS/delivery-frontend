import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import tseslint from '@typescript-eslint/eslint-plugin';
import prettierConfig from 'eslint-config-prettier';
import globals from 'globals';

export default [
  // 忽略檢查的資料夾與產出物
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', '*.d.ts'],
  },
  // 基礎 JavaScript 規則
  js.configs.recommended,
  // Vue3 規則
  ...pluginVue.configs['flat/recommended'],
  // 核心語法與環境配置
  {
    files: ['**/*.{ts,tsx,vue,js,cjs,mjs}'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tsParser,
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      // 啟用瀏覽器 (window, localStorage, alert...) 與 Node 全域變數
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      'vue/multi-word-component-names': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      // 由 TypeScript 本身檢查變數是否存在，關閉 ESLint 重複的 no-undef 檢查
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-empty': ['warn', { allowEmptyCatch: true }],
    },
  },
  // 整合 Prettier 格式
  prettierConfig,
];