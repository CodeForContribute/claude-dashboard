import type { ChildProcess } from 'child_process';

export type AgentStatus = 'idle' | 'running' | 'blocked' | 'done' | 'error';

export interface AgentInstance {
  id: string;
  name: string;
  task: string;
  workingDirectory: string;
  status: AgentStatus;
  currentAction: string;
  output: string[];
  createdAt: number;
  process?: ChildProcess;
}

export interface AgentConfig {
  id: string;
  name: string;
  task: string;
  workingDirectory: string;
  createdAt: number;
}

export interface SessionData {
  instances: AgentConfig[];
  lastUpdated: number;
}

export interface DashboardState {
  instances: AgentInstance[];
  selectedIndex: number;
  focusedInstanceId: string | null;
  isCreatingNew: boolean;
}

export type DashboardAction =
  | { type: 'ADD_INSTANCE'; instance: AgentInstance }
  | { type: 'REMOVE_INSTANCE'; id: string }
  | { type: 'UPDATE_INSTANCE'; id: string; updates: Partial<AgentInstance> }
  | { type: 'SET_SELECTED'; index: number }
  | { type: 'SET_FOCUSED'; id: string | null }
  | { type: 'SET_CREATING'; isCreating: boolean }
  | { type: 'LOAD_INSTANCES'; instances: AgentInstance[] };

export interface ProcessOutput {
  type: 'stdout' | 'stderr';
  data: string;
  timestamp: number;
}

export interface ParsedStatus {
  status: AgentStatus;
  currentAction: string;
}
