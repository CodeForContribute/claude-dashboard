import type { AgentStatus, ParsedStatus } from '../types/index.js';

const STATUS_PATTERNS: { pattern: RegExp; status: AgentStatus; actionExtractor?: (match: RegExpMatchArray) => string }[] = [
  {
    pattern: /Reading\s+(.+)/i,
    status: 'running',
    actionExtractor: (match) => `Reading ${match[1]}`,
  },
  {
    pattern: /Writing\s+(.+)/i,
    status: 'running',
    actionExtractor: (match) => `Writing ${match[1]}`,
  },
  {
    pattern: /Editing\s+(.+)/i,
    status: 'running',
    actionExtractor: (match) => `Editing ${match[1]}`,
  },
  {
    pattern: /Running\s+(.+)/i,
    status: 'running',
    actionExtractor: (match) => `Running ${match[1]}`,
  },
  {
    pattern: /Searching\s+(.+)/i,
    status: 'running',
    actionExtractor: (match) => `Searching ${match[1]}`,
  },
  {
    pattern: /Thinking/i,
    status: 'running',
    actionExtractor: () => 'Thinking...',
  },
  {
    pattern: /waiting for input|waiting for response|blocked|permission/i,
    status: 'blocked',
    actionExtractor: () => 'Waiting for input',
  },
  {
    pattern: /Do you want to|Would you like|Shall I|Should I/i,
    status: 'blocked',
    actionExtractor: () => 'Awaiting confirmation',
  },
  {
    pattern: /completed|done|finished|success/i,
    status: 'done',
    actionExtractor: () => 'Task completed',
  },
  {
    pattern: /error|failed|exception/i,
    status: 'error',
    actionExtractor: () => 'Error occurred',
  },
];

export function parseOutput(output: string): ParsedStatus {
  const lines = output.split('\n').filter(line => line.trim());

  // Process lines from most recent to oldest
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];

    for (const { pattern, status, actionExtractor } of STATUS_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        return {
          status,
          currentAction: actionExtractor ? actionExtractor(match) : line.trim().slice(0, 50),
        };
      }
    }
  }

  // Default to running if there's recent output
  if (lines.length > 0) {
    const lastLine = lines[lines.length - 1].trim();
    return {
      status: 'running',
      currentAction: lastLine.slice(0, 50) + (lastLine.length > 50 ? '...' : ''),
    };
  }

  return {
    status: 'idle',
    currentAction: 'Waiting...',
  };
}

export function extractLastAction(outputLines: string[]): string {
  if (outputLines.length === 0) {
    return 'No output yet';
  }

  // Find the last meaningful line
  for (let i = outputLines.length - 1; i >= 0; i--) {
    const line = outputLines[i].trim();
    if (line && !line.startsWith('─') && !line.startsWith('│')) {
      return line.slice(0, 60) + (line.length > 60 ? '...' : '');
    }
  }

  return 'Processing...';
}

export function detectStatus(outputLines: string[], isProcessRunning: boolean): AgentStatus {
  if (!isProcessRunning) {
    return 'done';
  }

  const recentOutput = outputLines.slice(-10).join('\n');
  const parsed = parseOutput(recentOutput);
  return parsed.status;
}
