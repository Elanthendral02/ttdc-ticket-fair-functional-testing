module.exports = {
  root: true,
  env: {
    node: true,
    es2022: true,
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint', 'playwright'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:playwright/recommended',
    'prettier',
  ],
  ignorePatterns: [
    'node_modules/',
    'dist/',
    '.auth/',
    'reports/',
    'playwright-report/',
    'test-results/',
    'allure-results/',
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    'playwright/no-wait-for-timeout': 'error',
    'playwright/no-raw-locators': 'off',
    'no-restricted-syntax': [
      'error',
      {
        selector: "CallExpression[callee.object.name='page'][callee.property.name='waitForTimeout']",
        message: 'page.waitForTimeout is banned. Use a web-first assertion or waitForResponse instead.',
      },
    ],
  },
  overrides: [
    {
      files: ['tests/**/*.ts'],
      rules: {
        'no-restricted-syntax': [
          'error',
          {
            selector: "CallExpression[callee.property.name=/^locator$/]",
            message: 'No raw page.locator(...) calls in spec files. Use a page object or component object method instead.',
          },
        ],
      },
    },
  ],
};
