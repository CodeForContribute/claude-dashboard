import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { AgentConfig, AgentInstance, SessionData } from '../types/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const SESSION_FILE = join(DATA_DIR, 'sessions.json');

function ensureDataDir(): void {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function saveSession(instances: AgentInstance[]): void {
  ensureDataDir();

  const configs: AgentConfig[] = instances.map(instance => ({
    id: instance.id,
    name: instance.name,
    task: instance.task,
    workingDirectory: instance.workingDirectory,
    createdAt: instance.createdAt,
  }));

  const sessionData: SessionData = {
    instances: configs,
    lastUpdated: Date.now(),
  };

  try {
    writeFileSync(SESSION_FILE, JSON.stringify(sessionData, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save session:', err);
  }
}

export function loadSession(): AgentConfig[] {
  ensureDataDir();

  if (!existsSync(SESSION_FILE)) {
    return [];
  }

  try {
    const data = readFileSync(SESSION_FILE, 'utf-8');
    const sessionData: SessionData = JSON.parse(data);
    return sessionData.instances;
  } catch (err) {
    console.error('Failed to load session:', err);
    return [];
  }
}

export function clearSession(): void {
  ensureDataDir();

  const emptySession: SessionData = {
    instances: [],
    lastUpdated: Date.now(),
  };

  try {
    writeFileSync(SESSION_FILE, JSON.stringify(emptySession, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to clear session:', err);
  }
}

export function hasExistingSession(): boolean {
  if (!existsSync(SESSION_FILE)) {
    return false;
  }

  try {
    const data = readFileSync(SESSION_FILE, 'utf-8');
    const sessionData: SessionData = JSON.parse(data);
    return sessionData.instances.length > 0;
  } catch {
    return false;
  }
}

export function configToInstance(config: AgentConfig): AgentInstance {
  return {
    ...config,
    status: 'idle',
    currentAction: 'Ready to start',
    output: [],
    process: undefined,
  };
}
