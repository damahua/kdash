// tests/state.test.ts
import { describe, test, expect } from '@jest/globals';
import { appReducer, initialState } from '../src/state.js';
import type { AppState } from '../src/types.js';

describe('appReducer', () => {
  // ── SET_TAB ──────────────────────────────────────────────────────────────
  describe('SET_TAB', () => {
    it('changes activeTab', () => {
      const next = appReducer(initialState, { type: 'SET_TAB', tab: 3 });
      expect(next.activeTab).toBe(3);
    });

    it('resets selectedRow to 0', () => {
      const state: AppState = { ...initialState, selectedRow: 5 };
      const next = appReducer(state, { type: 'SET_TAB', tab: 2 });
      expect(next.selectedRow).toBe(0);
    });
  });

  // ── NAVIGATE_DOWN ─────────────────────────────────────────────────────────
  describe('NAVIGATE_DOWN', () => {
    it('increments selectedRow', () => {
      const state: AppState = { ...initialState, selectedRow: 2 };
      const next = appReducer(state, { type: 'NAVIGATE_DOWN', maxRows: 10 });
      expect(next.selectedRow).toBe(3);
    });

    it('does not exceed maxRows-1', () => {
      const state: AppState = { ...initialState, selectedRow: 9 };
      const next = appReducer(state, { type: 'NAVIGATE_DOWN', maxRows: 10 });
      expect(next.selectedRow).toBe(9);
    });
  });

  // ── NAVIGATE_UP ───────────────────────────────────────────────────────────
  describe('NAVIGATE_UP', () => {
    it('decrements selectedRow', () => {
      const state: AppState = { ...initialState, selectedRow: 3 };
      const next = appReducer(state, { type: 'NAVIGATE_UP' });
      expect(next.selectedRow).toBe(2);
    });

    it('does not go below 0', () => {
      const state: AppState = { ...initialState, selectedRow: 0 };
      const next = appReducer(state, { type: 'NAVIGATE_UP' });
      expect(next.selectedRow).toBe(0);
    });
  });

  // ── JUMP_TOP ──────────────────────────────────────────────────────────────
  describe('JUMP_TOP', () => {
    it('sets selectedRow to 0', () => {
      const state: AppState = { ...initialState, selectedRow: 7 };
      const next = appReducer(state, { type: 'JUMP_TOP' });
      expect(next.selectedRow).toBe(0);
    });
  });

  // ── JUMP_BOTTOM ───────────────────────────────────────────────────────────
  describe('JUMP_BOTTOM', () => {
    it('sets selectedRow to maxRows-1', () => {
      const state: AppState = { ...initialState, selectedRow: 0 };
      const next = appReducer(state, { type: 'JUMP_BOTTOM', maxRows: 8 });
      expect(next.selectedRow).toBe(7);
    });
  });

  // ── DRILL_IN ──────────────────────────────────────────────────────────────
  describe('DRILL_IN', () => {
    it('pushes an entry onto the navigation stack', () => {
      const entry = { resourceKind: 'Deployment', resourceName: 'my-app', subTab: 0 };
      const next = appReducer(initialState, { type: 'DRILL_IN', entry });
      expect(next.navigationStack).toHaveLength(1);
      expect(next.navigationStack[0]).toEqual(entry);
    });

    it('resets selectedRow to 0', () => {
      const state: AppState = { ...initialState, selectedRow: 4 };
      const entry = { resourceKind: 'Pod', resourceName: 'my-pod', subTab: 0 };
      const next = appReducer(state, { type: 'DRILL_IN', entry });
      expect(next.selectedRow).toBe(0);
    });
  });

  // ── DRILL_OUT ─────────────────────────────────────────────────────────────
  describe('DRILL_OUT', () => {
    it('pops the last entry from the navigation stack', () => {
      const state: AppState = {
        ...initialState,
        navigationStack: [
          { resourceKind: 'Deployment', resourceName: 'my-app', subTab: 0 },
          { resourceKind: 'Pod', resourceName: 'my-pod', subTab: 0 },
        ],
      };
      const next = appReducer(state, { type: 'DRILL_OUT' });
      expect(next.navigationStack).toHaveLength(1);
      expect(next.navigationStack[0].resourceKind).toBe('Deployment');
    });

    it('does not go below empty stack', () => {
      const next = appReducer(initialState, { type: 'DRILL_OUT' });
      expect(next.navigationStack).toHaveLength(0);
    });
  });

  // ── SET_MODE ──────────────────────────────────────────────────────────────
  describe('SET_MODE', () => {
    it('changes input mode', () => {
      const next = appReducer(initialState, { type: 'SET_MODE', mode: 'input' });
      expect(next.mode).toBe('input');
    });
  });

  // ── OPEN_OVERLAY ──────────────────────────────────────────────────────────
  describe('OPEN_OVERLAY', () => {
    it('sets mode to overlay', () => {
      const next = appReducer(initialState, { type: 'OPEN_OVERLAY', overlayType: 'namespace' });
      expect(next.mode).toBe('overlay');
    });

    it('sets overlayType', () => {
      const next = appReducer(initialState, { type: 'OPEN_OVERLAY', overlayType: 'help' });
      expect(next.overlayType).toBe('help');
    });
  });

  // ── CLOSE_OVERLAY ─────────────────────────────────────────────────────────
  describe('CLOSE_OVERLAY', () => {
    it('returns mode to normal', () => {
      const state: AppState = { ...initialState, mode: 'overlay', overlayType: 'help' };
      const next = appReducer(state, { type: 'CLOSE_OVERLAY' });
      expect(next.mode).toBe('normal');
    });

    it('clears overlayType', () => {
      const state: AppState = { ...initialState, mode: 'overlay', overlayType: 'help' };
      const next = appReducer(state, { type: 'CLOSE_OVERLAY' });
      expect(next.overlayType).toBeNull();
    });
  });

  // ── SET_NAMESPACE ─────────────────────────────────────────────────────────
  describe('SET_NAMESPACE', () => {
    it('changes namespace', () => {
      const next = appReducer(initialState, { type: 'SET_NAMESPACE', namespace: 'kube-system' });
      expect(next.currentNamespace).toBe('kube-system');
    });

    it('clears navigation stack', () => {
      const state: AppState = {
        ...initialState,
        navigationStack: [{ resourceKind: 'Pod', resourceName: 'p', subTab: 0 }],
      };
      const next = appReducer(state, { type: 'SET_NAMESPACE', namespace: 'kube-system' });
      expect(next.navigationStack).toHaveLength(0);
    });

    it('resets selectedRow to 0', () => {
      const state: AppState = { ...initialState, selectedRow: 5 };
      const next = appReducer(state, { type: 'SET_NAMESPACE', namespace: 'kube-system' });
      expect(next.selectedRow).toBe(0);
    });
  });

  // ── OPEN_PANEL ────────────────────────────────────────────────────────────
  describe('OPEN_PANEL', () => {
    it('sets panelType', () => {
      const next = appReducer(initialState, { type: 'OPEN_PANEL', panelType: 'logs' });
      expect(next.panelType).toBe('logs');
    });

    it('sets mode to panel', () => {
      const next = appReducer(initialState, { type: 'OPEN_PANEL', panelType: 'ai' });
      expect(next.mode).toBe('panel');
    });

    it('sets panelFocused to true', () => {
      const next = appReducer(initialState, { type: 'OPEN_PANEL', panelType: 'logs' });
      expect(next.panelFocused).toBe(true);
    });
  });

  // ── CLOSE_PANEL ───────────────────────────────────────────────────────────
  describe('CLOSE_PANEL', () => {
    it('clears panelType', () => {
      const state: AppState = { ...initialState, panelType: 'logs', mode: 'panel', panelFocused: true };
      const next = appReducer(state, { type: 'CLOSE_PANEL' });
      expect(next.panelType).toBeNull();
    });

    it('returns mode to normal', () => {
      const state: AppState = { ...initialState, panelType: 'logs', mode: 'panel', panelFocused: true };
      const next = appReducer(state, { type: 'CLOSE_PANEL' });
      expect(next.mode).toBe('normal');
    });

    it('sets panelFocused to false', () => {
      const state: AppState = { ...initialState, panelType: 'logs', mode: 'panel', panelFocused: true };
      const next = appReducer(state, { type: 'CLOSE_PANEL' });
      expect(next.panelFocused).toBe(false);
    });
  });

  // ── ADD_AI_EXCHANGE ───────────────────────────────────────────────────────
  describe('ADD_AI_EXCHANGE', () => {
    it('appends an exchange to aiHistory', () => {
      const exchange = { question: 'What is this pod?', answer: 'It is a pod.' };
      const next = appReducer(initialState, { type: 'ADD_AI_EXCHANGE', exchange });
      expect(next.aiHistory).toHaveLength(1);
      expect(next.aiHistory[0]).toEqual(exchange);
    });

    it('caps at 5 entries, dropping oldest', () => {
      let state = initialState;
      for (let i = 0; i < 5; i++) {
        state = appReducer(state, {
          type: 'ADD_AI_EXCHANGE',
          exchange: { question: `Q${i}`, answer: `A${i}` },
        });
      }
      // Now add a 6th — should drop Q0
      const next = appReducer(state, {
        type: 'ADD_AI_EXCHANGE',
        exchange: { question: 'Q5', answer: 'A5' },
      });
      expect(next.aiHistory).toHaveLength(5);
      expect(next.aiHistory[0].question).toBe('Q1');
      expect(next.aiHistory[4].question).toBe('Q5');
    });
  });
});
