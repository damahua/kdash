// tests/services/kube-logs.test.ts
import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { EventEmitter } from 'events';

// ESM-compatible mock
const mockSpawn = jest.fn();
jest.unstable_mockModule('child_process', () => ({
  spawn: mockSpawn,
}));

// Dynamic import AFTER mock registration
const { KubeLogStream } = await import('../../src/services/kube-logs.js');

// ── Helpers ───────────────────────────────────────────────────────────────────

function createMockProcess() {
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  const proc = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter;
    stderr: EventEmitter;
    kill: jest.Mock;
    killed: boolean;
  };
  proc.stdout = stdout;
  proc.stderr = stderr;
  proc.kill = jest.fn();
  proc.killed = false;
  return proc;
}

// ── Test Suite ────────────────────────────────────────────────────────────────

describe('KubeLogStream', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('emits lines from kubectl logs', (done) => {
    const mockProc = createMockProcess();
    mockSpawn.mockReturnValue(mockProc);

    const stream = new KubeLogStream('my-pod', 'default');
    stream.start();

    const lines: string[] = [];
    stream.on('line', (line: string) => {
      lines.push(line);
      if (lines.length === 2) {
        expect(lines).toEqual(['line1', 'line2']);
        done();
      }
    });

    mockProc.stdout.emit('data', Buffer.from('line1\nline2\n'));
  });

  it('emits error on stderr', (done) => {
    const mockProc = createMockProcess();
    mockSpawn.mockReturnValue(mockProc);

    const stream = new KubeLogStream('my-pod', 'default');
    stream.start();

    stream.on('error', (err: string) => {
      expect(err).toBe('something went wrong');
      done();
    });

    mockProc.stderr.emit('data', Buffer.from('something went wrong'));
  });

  it('stop kills the process', () => {
    const mockProc = createMockProcess();
    mockSpawn.mockReturnValue(mockProc);

    const stream = new KubeLogStream('my-pod', 'default');
    stream.start();
    stream.stop();

    expect(mockProc.kill).toHaveBeenCalled();
  });

  it('start with previous flag uses --previous', () => {
    const mockProc = createMockProcess();
    mockSpawn.mockReturnValue(mockProc);

    const stream = new KubeLogStream('my-pod', 'default');
    stream.start({ previous: true });

    expect(mockSpawn).toHaveBeenCalledWith(
      'kubectl',
      expect.arrayContaining(['--previous']),
      expect.anything(),
    );
  });
});
