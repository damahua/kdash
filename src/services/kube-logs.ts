// src/services/kube-logs.ts

import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

export interface LogStreamOptions {
  previous?: boolean;
  tail?: number;
}

export class KubeLogStream extends EventEmitter {
  private pod: string;
  private namespace: string;
  private container?: string;
  private proc: ChildProcess | null = null;
  private buffer: string = '';

  constructor(pod: string, namespace: string, container?: string) {
    super();
    this.pod = pod;
    this.namespace = namespace;
    this.container = container;
  }

  start(options: LogStreamOptions = {}): void {
    const { previous = false, tail = 100 } = options;

    const args = ['logs', '-f', this.pod, '-n', this.namespace, '--tail', String(tail)];

    if (this.container) {
      args.push('-c', this.container);
    }

    if (previous) {
      args.push('--previous');
    }

    this.proc = spawn('kubectl', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    this.proc.stdout?.on('data', (chunk: Buffer) => {
      this.buffer += chunk.toString();
      const lines = this.buffer.split('\n');
      // Keep the last element (potentially incomplete line) in the buffer
      this.buffer = lines.pop() ?? '';
      for (const line of lines) {
        this.emit('line', line);
      }
    });

    this.proc.stderr?.on('data', (chunk: Buffer) => {
      this.emit('error', chunk.toString());
    });

    this.proc.on('close', (code: number | null) => {
      // Flush any remaining buffered content
      if (this.buffer.length > 0) {
        this.emit('line', this.buffer);
        this.buffer = '';
      }
      this.emit('close', code);
      this.proc = null;
    });
  }

  stop(): void {
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }

  get isRunning(): boolean {
    return this.proc !== null;
  }
}
