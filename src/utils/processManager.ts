import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import type { ProcessOutput } from '../types/index.js';

export interface ProcessManagerOptions {
  dangerouslySkipPermissions?: boolean;
  allowedTools?: string[];
  maxTurns?: number;
}

export class ProcessManager extends EventEmitter {
  private process: ChildProcess | null = null;
  private outputBuffer: string[] = [];

  constructor(
    private workingDirectory: string,
    private task: string,
    private options: ProcessManagerOptions = {}
  ) {
    super();
  }

  start(): ChildProcess | null {
    if (this.process) {
      return this.process;
    }

    try {
      // Use stream-json output for piped capture
      const args = [
        '-p', this.task,
        '--output-format', 'stream-json',
      ];

      // Add permission handling flags
      if (this.options.dangerouslySkipPermissions) {
        args.push('--dangerously-skip-permissions');
      } else if (this.options.allowedTools && this.options.allowedTools.length > 0) {
        for (const tool of this.options.allowedTools) {
          args.push('--allowedTools', tool);
        }
      }

      if (this.options.maxTurns) {
        args.push('--max-turns', String(this.options.maxTurns));
      }

      // Build the command string for bash -c wrapper
      // This ensures proper stdout handling for the claude binary
      const quotedArgs = args.map(arg => {
        // Escape single quotes in arguments
        return `'${arg.replace(/'/g, "'\\''")}'`;
      });
      const command = `claude ${quotedArgs.join(' ')}`;

      this.process = spawn('bash', ['-c', command], {
        cwd: this.workingDirectory,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      // Keep stdin open for interactive input
      // The sendInput method can be used to send input to the process

      // Buffer for handling partial JSON lines
      let lineBuffer = '';

      this.process.stdout?.on('data', (data: Buffer) => {
        lineBuffer += data.toString();
        const lines = lineBuffer.split('\n');

        // Keep the last potentially incomplete line in the buffer
        lineBuffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const parsed = JSON.parse(line);
            const text = this.extractText(parsed);
            if (text) {
              // Split multi-line text into separate output entries
              const textLines = text.split('\n').filter(l => l.trim());
              for (const textLine of textLines) {
                this.outputBuffer.push(textLine);
                const output: ProcessOutput = {
                  type: 'stdout',
                  data: textLine,
                  timestamp: Date.now(),
                };
                this.emit('output', output);
              }
            }
          } catch {
            // Not valid JSON, emit as-is
            this.outputBuffer.push(line);
            const output: ProcessOutput = {
              type: 'stdout',
              data: line,
              timestamp: Date.now(),
            };
            this.emit('output', output);
          }
        }
      });

      this.process.stderr?.on('data', (data: Buffer) => {
        const text = data.toString();
        this.outputBuffer.push(text);
        const output: ProcessOutput = {
          type: 'stderr',
          data: text,
          timestamp: Date.now(),
        };
        this.emit('output', output);
      });

      this.process.on('close', (code: number | null) => {
        this.emit('close', code);
        this.process = null;
      });

      this.process.on('error', (err: Error) => {
        this.emit('error', err);
        this.process = null;
      });

      return this.process;
    } catch (err) {
      this.emit('error', err);
      return null;
    }
  }

  sendInput(input: string): boolean {
    if (this.process?.stdin?.writable) {
      try {
        this.process.stdin.write(input + '\n');
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  stop(): void {
    if (this.process) {
      this.process.kill('SIGTERM');
      setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 5000);
    }
  }

  getProcess(): ChildProcess | null {
    return this.process;
  }

  getOutput(): string[] {
    return [...this.outputBuffer];
  }

  clearOutput(): void {
    this.outputBuffer = [];
  }

  isRunning(): boolean {
    return this.process !== null && !this.process.killed;
  }

  private extractText(parsed: Record<string, unknown>): string {
    const results: string[] = [];

    // Extract text from assistant messages
    if (parsed.type === 'assistant' && parsed.message) {
      const message = parsed.message as Record<string, unknown>;
      const content = message.content as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === 'text' && block.text) {
            results.push(String(block.text));
          } else if (block.type === 'tool_use') {
            const toolName = block.name || 'unknown';
            const toolInput = block.input as Record<string, unknown> | undefined;
            if (toolName === 'Read' && toolInput?.file_path) {
              results.push(`[Reading ${toolInput.file_path}]`);
            } else if (toolName === 'Write' && toolInput?.file_path) {
              results.push(`[Writing ${toolInput.file_path}]`);
            } else if (toolName === 'Edit' && toolInput?.file_path) {
              results.push(`[Editing ${toolInput.file_path}]`);
            } else if (toolName === 'Bash' && toolInput?.command) {
              const cmd = String(toolInput.command).slice(0, 50);
              results.push(`[Running: ${cmd}${String(toolInput.command).length > 50 ? '...' : ''}]`);
            } else if (toolName === 'Grep' || toolName === 'Glob') {
              results.push(`[Searching with ${toolName}...]`);
            } else {
              results.push(`[Using ${toolName}...]`);
            }
          }
        }
      }
    }

    // Extract from content_block_delta (streaming text)
    if (parsed.type === 'content_block_delta') {
      const delta = parsed.delta as Record<string, unknown> | undefined;
      if (delta?.type === 'text_delta' && delta.text) {
        results.push(String(delta.text));
      }
    }

    // Extract result text
    if (parsed.type === 'result') {
      if (parsed.result) {
        results.push(`[Result: ${String(parsed.result).slice(0, 100)}]`);
      }
      if (parsed.cost_usd) {
        results.push(`[Cost: $${parsed.cost_usd}]`);
      }
    }

    // Extract tool results
    if (parsed.type === 'user' && parsed.message) {
      const message = parsed.message as Record<string, unknown>;
      const content = message.content as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === 'tool_result') {
            const toolContent = block.content;
            if (typeof toolContent === 'string' && toolContent.length > 0) {
              // Truncate long tool results
              const truncated = toolContent.slice(0, 200);
              results.push(`[Tool output: ${truncated}${toolContent.length > 200 ? '...' : ''}]`);
            }
          }
        }
      }
    }

    // Extract system messages
    if (parsed.type === 'system' && parsed.message) {
      results.push(`[System: ${String(parsed.message).slice(0, 100)}]`);
    }

    // Extract error messages
    if (parsed.type === 'error') {
      const errorMsg = parsed.error || parsed.message || 'Unknown error';
      results.push(`[Error: ${String(errorMsg)}]`);
    }

    return results.join('\n');
  }
}

export function createProcessManager(
  workingDirectory: string,
  task: string,
  options: ProcessManagerOptions = {}
): ProcessManager {
  return new ProcessManager(workingDirectory, task, options);
}
