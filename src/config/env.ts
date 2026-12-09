import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

const VALID_ENVS = ['dev', 'qa', 'uat', 'prod'] as const;
export type TestEnvName = (typeof VALID_ENVS)[number];

function resolveTestEnvName(): TestEnvName {
  const raw = process.env.TEST_ENV ?? 'qa';
  if (!VALID_ENVS.includes(raw as TestEnvName)) {
    throw new Error(`Invalid TEST_ENV "${raw}". Expected one of: ${VALID_ENVS.join(', ')}.`);
  }
  return raw as TestEnvName;
}

const testEnvName = resolveTestEnvName();
const envFilePath = path.resolve(__dirname, '..', '..', 'env', `.env.${testEnvName}`);

dotenv.config({ path: envFilePath });

const envSchema = z.object({
  TEST_ENV: z.enum(VALID_ENVS).default('qa'),

  ADMIN_URL: z.string().url(),
  COUNTER_URL: z.string().url(),
  GATE_URL: z.string().url(),
  PUBLIC_URL: z.string().url(),

  API_BASE_URL: z.string().url(),

  SUPER_ADMIN_USERNAME: z.string().min(1),
  SUPER_ADMIN_PASSWORD: z.string().min(1),

  SUB_ADMIN_USERNAME: z.string().min(1),
  SUB_ADMIN_PASSWORD: z.string().min(1),

  COUNTER_USERNAME: z.string().min(1),
  COUNTER_PASSWORD: z.string().min(1),
  COUNTER_DEVICE_ID: z.string().min(1),

  GATE_USERNAME: z.string().min(1),
  GATE_PASSWORD: z.string().min(1),
  GATE_DEVICE_ID: z.string().min(1),

  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),
  TEST_DATA_PREFIX: z.string().default('QA-AUTO'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Environment validation failed for TEST_ENV="${testEnvName}" (loaded from ${envFilePath}):\n${issues}\n\n` +
        `Fill in the missing/invalid keys in env/.env.${testEnvName} (see env/.env.example for the full list).`,
    );
  }
  return parsed.data;
}

export const env = loadEnv();
export const isProd = env.TEST_ENV === 'prod';
export const isReadOnlyEnv = isProd;
