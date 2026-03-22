// src/services/ai-service.ts

import { EventEmitter } from 'events';
import { execSync, spawn } from 'child_process';
import type { ChildProcess } from 'child_process';
import { AI_MAX_DESCRIBE_SIZE, AI_TIMEOUT_MS } from '../constants.js';
import type { AiExchange } from '../types.js';

export class AiService extends EventEmitter {
  private process: ChildProcess | null = null;
  private timeout: ReturnType<typeof setTimeout> | null = null;

  static isAvailable(): boolean {
    try {
      execSync('which claude');
      return true;
    } catch {
      return false;
    }
  }

  static buildPrompt(
    describeOutput: string,
    question: string,
    history: AiExchange[] = [],
  ): string {
    // Truncate describe output to AI_MAX_DESCRIBE_SIZE by keeping the TAIL
    let truncated = describeOutput;
    if (Buffer.byteLength(describeOutput, 'utf8') > AI_MAX_DESCRIBE_SIZE) {
      // Keep tail: slice from the end so we have at most AI_MAX_DESCRIBE_SIZE bytes
      const buf = Buffer.from(describeOutput, 'utf8');
      truncated = buf.slice(buf.length - AI_MAX_DESCRIBE_SIZE).toString('utf8');
    }

    const parts: string[] = [];

    parts.push('Context:\n' + truncated);

    for (const exchange of history) {
      parts.push('Q: ' + exchange.question);
      parts.push('A: ' + exchange.answer);
    }

    parts.push('Question: ' + question);

    return parts.join('\n\n');
  }

  ask(prompt: string): void {
    // Cancel any existing process
    this.cancel();

    const child = spawn('claude', ['-p'], { stdio: 'pipe' });
    this.process = child;

    let stderrData = '';

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrData += chunk.toString();
    });

    child.stdout?.on('data', (chunk: Buffer) => {
      this.emit('chunk', chunk.toString());
    });

    child.on('close', (code: number | null) => {
      this.clearTimeout();
      this.process = null;
      if (code === 0) {
        this.emit('done');
      } else {
        this.emit('error', new Error(stderrData || `claude exited with code ${code}`));
      }
    });

    // Write prompt to stdin and close
    child.stdin?.write(prompt);
    child.stdin?.end();

    // Set timeout
    this.timeout = setTimeout(() => {
      this.cancel();
      this.emit('error', new Error('AI request timed out'));
    }, AI_TIMEOUT_MS);
  }

  cancel(): void {
    this.clearTimeout();
    if (this.process && !this.process.killed) {
      this.process.kill();
    }
    this.process = null;
  }

  private clearTimeout(): void {
    if (this.timeout !== null) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
  }
}
