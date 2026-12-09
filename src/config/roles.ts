import path from 'path';
import { env } from './env';

export const ROLE_NAMES = ['super-admin', 'sub-admin', 'counter', 'gate', 'public'] as const;

export type RoleName = (typeof ROLE_NAMES)[number];

export interface RoleConfig {
  /** Role name, matches a Playwright project name. */
  name: RoleName;
  /** Base URL of the UI the role logs into. `public` has no login. */
  baseURL: string;
  /** Path to the saved storageState JSON for this role (git-ignored). Null when the role has no persisted session (guest/public). */
  storageStatePath: string | null;
  /** Whether global.setup.ts should log this role in and persist storageState. */
  requiresLogin: boolean;
}

const AUTH_DIR = path.resolve(__dirname, '..', '..', '.auth');

export const roleConfigs: Record<RoleName, RoleConfig> = {
  'super-admin': {
    name: 'super-admin',
    baseURL: env.ADMIN_URL,
    storageStatePath: path.join(AUTH_DIR, 'super-admin.json'),
    requiresLogin: true,
  },
  'sub-admin': {
    name: 'sub-admin',
    baseURL: env.ADMIN_URL,
    storageStatePath: path.join(AUTH_DIR, 'sub-admin.json'),
    requiresLogin: true,
  },
  counter: {
    name: 'counter',
    baseURL: env.COUNTER_URL,
    storageStatePath: path.join(AUTH_DIR, 'counter.json'),
    requiresLogin: true,
  },
  gate: {
    name: 'gate',
    baseURL: env.GATE_URL,
    storageStatePath: path.join(AUTH_DIR, 'gate.json'),
    requiresLogin: true,
  },
  public: {
    name: 'public',
    baseURL: env.PUBLIC_URL,
    storageStatePath: null,
    requiresLogin: false,
  },
};

export function getRoleConfig(role: RoleName): RoleConfig {
  return roleConfigs[role];
}
