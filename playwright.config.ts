import path from 'path';
import { defineConfig, devices } from '@playwright/test';
import { env, isProd } from './src/config/env';
import { roleConfigs } from './src/config/roles';

/**
 * Phase 1 scaffold config: role projects point at the right baseURL/storageState
 * and depend on a setup project. The setup/teardown projects and fixtures that
 * actually populate .auth/*.json are added in Phase 2.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? undefined : undefined,
  reporter: process.env.CI
    ? [
        ['html', { outputFolder: 'reports/html', open: 'never' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
        ['allure-playwright', { resultsDir: 'reports/allure-results' }],
        ['github'],
      ]
    : [
        ['html', { outputFolder: 'reports/html', open: 'never' }],
        ['junit', { outputFile: 'reports/junit/results.xml' }],
        ['allure-playwright', { resultsDir: 'reports/allure-results' }],
        ['list'],
      ],
  use: {
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    timezoneId: env.DEFAULT_TIMEZONE,
  },
  grepInvert: isProd ? /@write/ : undefined,
  projects: [
    {
      name: 'setup',
      testMatch: /global\.setup\.ts/,
    },
    {
      name: 'teardown',
      testMatch: /global\.teardown\.ts/,
    },
    {
      name: 'auth',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: roleConfigs['super-admin'].baseURL,
      },
      testDir: './tests/auth',
    },
    {
      name: 'super-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: roleConfigs['super-admin'].baseURL,
        storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/super-admin',
    },
    {
      name: 'sub-admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: roleConfigs['sub-admin'].baseURL,
        storageState: roleConfigs['sub-admin'].storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/sub-admin',
    },
    {
      name: 'counter',
      use: {
        ...devices['Pixel 7'],
        baseURL: roleConfigs.counter.baseURL,
        storageState: roleConfigs.counter.storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/counter',
    },
    {
      name: 'gate',
      use: {
        ...devices['Pixel 7'],
        baseURL: roleConfigs.gate.baseURL,
        storageState: roleConfigs.gate.storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/gate',
    },
    {
      name: 'public',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: roleConfigs.public.baseURL,
      },
      testDir: './tests/public',
    },
    {
      name: 'rbac',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/rbac',
    },
    {
      name: 'e2e',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/e2e',
    },
    {
      name: 'a11y',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/a11y',
    },
    {
      name: 'smoke',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/smoke',
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        baseURL: roleConfigs['super-admin'].baseURL,
        storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/super-admin',
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        baseURL: roleConfigs['super-admin'].baseURL,
        storageState: roleConfigs['super-admin'].storageStatePath ?? undefined,
      },
      dependencies: ['setup'],
      teardown: 'teardown',
      testDir: './tests/super-admin',
    },
  ],
  outputDir: path.join('reports', 'test-results'),
});
