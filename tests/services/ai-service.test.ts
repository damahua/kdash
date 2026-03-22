// tests/services/ai-service.test.ts
import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { EventEmitter } from 'events';

// ── Mock child_process ────────────────────────────────────────────────────────

const mockExecSync = jest.fn();
const mockSpawn = jest.fn();

jest.unstable_mockModule('child_process', () => ({
  execSync: mockExecSync,
  spawn: mockSpawn,
}));

// Dynamic import AFTER mock registration
const { AiService } = await import('../../src/services/ai-service.js');

// ── Helper ────────────────────────────────────────────────────────────────────

function createMockProcess() {
  const proc = new EventEmitter() as EventEmitter & {
    stdout: EventEmitter;
    stderr: EventEmitter;
    stdin: { write: jest.Mock; end: jest.Mock };
    kill: jest.Mock;
    killed: boolean;
  };

  proc.stdout = new EventEmitter();
  proc.stderr = new EventEmitter();
  proc.stdin = { write: jest.fn(), end: jest.fn() };
  proc.kill = jest.fn(() => { proc.killed = true; });
  proc.killed = false;

  return proc;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('AiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ── isAvailable ─────────────────────────────────────────────────────────────

  describe('isAvailable', () => {
    it('returns true when claude is in PATH', () => {
      mockExecSync.mockReturnValue(Buffer.from('/usr/local/bin/claude'));
      expect(AiService.isAvailable()).toBe(true);
      expect(mockExecSync).toHaveBeenCalledWith('which claude');
    });

    it('returns false when claude is not in PATH', () => {
      mockExecSync.mockImplementation(() => { throw new Error('not found'); });
      expect(AiService.isAvailable()).toBe(false);
    });
  });

  // ── buildPrompt ──────────────────────────────────────────────────────────────

  describe('buildPrompt', () => {
    it('assembles describe output and question', () => {
      const result = AiService.buildPrompt('pod info here', 'What is wrong?', []);
      expect(result).toContain('pod info here');
      expect(result).toContain('What is wrong?');
    });

    it('includes history Q&A pairs in the prompt', () => {
      const history = [
        { question: 'Is it running?', answer: 'Yes, it is running.' },
        { question: 'Any errors?', answer: 'No errors found.' },
      ];
      const result = AiService.buildPrompt('some context', 'New question?', history);
      expect(result).toContain('Is it running?');
      expect(result).toContain('Yes, it is running.');
      expect(result).toContain('Any errors?');
      expect(result).toContain('No errors found.');
    });

    it('truncates describe output beyond 8KB by keeping the tail', () => {
      // Create input longer than 8KB (AI_MAX_DESCRIBE_SIZE)
      const bigInput = 'x'.repeat(10 * 1024); // 10KB
      const result = AiService.buildPrompt(bigInput, 'question?', []);
      // Result must be shorter than the original big input (truncation happened)
      expect(result.length).toBeLessThan(bigInput.length);
      // Total prompt should be well under 10KB
      expect(Buffer.byteLength(result, 'utf8')).toBeLessThan(10 * 1024);
    });

    it('ends with the question', () => {
      const result = AiService.buildPrompt('context', 'Why is it failing?', []);
      expect(result).toMatch(/Question: Why is it failing\?$/);
    });
  });

  // ── ask ──────────────────────────────────────────────────────────────────────

  describe('ask', () => {
    it('streams response chunks via chunk events and emits done on close(0)', (done) => {
      const mockProc = createMockProcess();
      mockSpawn.mockReturnValue(mockProc);

      const service = new AiService();
      const chunks: string[] = [];

      service.on('chunk', (data: string) => chunks.push(data));
      service.on('done', () => {
        expect(chunks).toEqual(['Hello', ', world', '!']);
        expect(mockSpawn).toHaveBeenCalledWith('claude', ['-p'], { stdio: 'pipe' });
        done();
      });

      service.ask('test prompt');

      // Simulate streaming output
      mockProc.stdout.emit('data', Buffer.from('Hello'));
      mockProc.stdout.emit('data', Buffer.from(', world'));
      mockProc.stdout.emit('data', Buffer.from('!'));

      // Simulate successful close
      mockProc.emit('close', 0);
    });

    it('emits error on non-zero exit with stderr content', (done) => {
      const mockProc = createMockProcess();
      mockSpawn.mockReturnValue(mockProc);

      const service = new AiService();

      service.on('error', (err: Error) => {
        expect(err.message).toContain('something went wrong');
        done();
      });

      service.ask('test prompt');

      // Simulate stderr output
      mockProc.stderr.emit('data', Buffer.from('something went wrong'));

      // Simulate non-zero close
      mockProc.emit('close', 1);
    });

    it('writes prompt to stdin and closes it', () => {
      const mockProc = createMockProcess();
      mockSpawn.mockReturnValue(mockProc);

      const service = new AiService();
      service.ask('my prompt');

      expect(mockProc.stdin.write).toHaveBeenCalledWith('my prompt');
      expect(mockProc.stdin.end).toHaveBeenCalled();
    });

    it('cancels any existing process before starting a new one', () => {
      const mockProc1 = createMockProcess();
      const mockProc2 = createMockProcess();
      mockSpawn.mockReturnValueOnce(mockProc1).mockReturnValueOnce(mockProc2);

      const service = new AiService();
      service.ask('first prompt');
      service.ask('second prompt');

      expect(mockProc1.kill).toHaveBeenCalled();
      expect(mockSpawn).toHaveBeenCalledTimes(2);
    });

    it('kills the process and emits error on timeout', (done) => {
      const mockProc = createMockProcess();
      mockSpawn.mockReturnValue(mockProc);

      const service = new AiService();

      service.on('error', (err: Error) => {
        expect(err.message).toContain('timed out');
        expect(mockProc.kill).toHaveBeenCalled();
        done();
      });

      service.ask('prompt');

      // Advance timers past AI_TIMEOUT_MS (60s)
      jest.advanceTimersByTime(61000);
    });
  });

  // ── cancel ───────────────────────────────────────────────────────────────────

  describe('cancel', () => {
    it('kills the running process', () => {
      const mockProc = createMockProcess();
      mockSpawn.mockReturnValue(mockProc);

      const service = new AiService();
      service.ask('prompt');
      service.cancel();

      expect(mockProc.kill).toHaveBeenCalled();
    });

    it('does nothing when no process is running', () => {
      const service = new AiService();
      expect(() => service.cancel()).not.toThrow();
    });
  });
});
