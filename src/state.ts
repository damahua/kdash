// src/state.ts

import type { AppState, InputMode, OverlayType, PanelType, NavigationEntry, AiExchange } from './types.js';
import { AI_MAX_HISTORY } from './constants.js';

// ── Initial State ─────────────────────────────────────────────────────────────

export const initialState: AppState = {
  currentContext: '',
  currentNamespace: 'default',
  navigationStack: [],
  activeTab: 0,
  selectedRow: 0,
  mode: 'normal',
  overlayType: null,
  panelType: null,
  panelFocused: false,
  aiAvailable: false,
  aiHistory: [],
  filterText: '',
  statusMessage: null,
  lastRefresh: null,
  error: null,
};

// ── Action Types ──────────────────────────────────────────────────────────────

export type AppAction =
  | { type: 'SET_TAB'; tab: number }
  | { type: 'NAVIGATE_DOWN'; maxRows: number }
  | { type: 'NAVIGATE_UP' }
  | { type: 'JUMP_TOP' }
  | { type: 'JUMP_BOTTOM'; maxRows: number }
  | { type: 'DRILL_IN'; entry: NavigationEntry }
  | { type: 'DRILL_OUT' }
  | { type: 'SET_SUB_TAB'; subTab: number }
  | { type: 'SET_MODE'; mode: InputMode }
  | { type: 'OPEN_OVERLAY'; overlayType: OverlayType }
  | { type: 'CLOSE_OVERLAY' }
  | { type: 'SET_NAMESPACE'; namespace: string }
  | { type: 'SET_CONTEXT'; context: string }
  | { type: 'OPEN_PANEL'; panelType: PanelType }
  | { type: 'CLOSE_PANEL' }
  | { type: 'TOGGLE_PANEL_FOCUS' }
  | { type: 'SET_FILTER'; text: string }
  | { type: 'CLEAR_FILTER' }
  | { type: 'SET_STATUS'; message: string | null }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'SET_LAST_REFRESH'; timestamp: number }
  | { type: 'SET_AI_AVAILABLE'; available: boolean }
  | { type: 'ADD_AI_EXCHANGE'; exchange: AiExchange }
  | { type: 'CLEAR_AI_HISTORY' };

// ── Reducer ───────────────────────────────────────────────────────────────────

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, activeTab: action.tab, selectedRow: 0 };

    case 'NAVIGATE_DOWN':
      return {
        ...state,
        selectedRow: Math.min(state.selectedRow + 1, action.maxRows - 1),
      };

    case 'NAVIGATE_UP':
      return {
        ...state,
        selectedRow: Math.max(state.selectedRow - 1, 0),
      };

    case 'JUMP_TOP':
      return { ...state, selectedRow: 0 };

    case 'JUMP_BOTTOM':
      return { ...state, selectedRow: Math.max(action.maxRows - 1, 0) };

    case 'DRILL_IN':
      return {
        ...state,
        navigationStack: [...state.navigationStack, action.entry],
        selectedRow: 0,
      };

    case 'DRILL_OUT':
      return {
        ...state,
        navigationStack: state.navigationStack.slice(0, -1),
      };

    case 'SET_SUB_TAB': {
      const stack = state.navigationStack;
      if (stack.length === 0) return state;
      const updated = stack.map((e, i) =>
        i === stack.length - 1 ? { ...e, subTab: action.subTab } : e
      );
      return { ...state, navigationStack: updated };
    }

    case 'SET_MODE':
      return { ...state, mode: action.mode };

    case 'OPEN_OVERLAY':
      return { ...state, mode: 'overlay', overlayType: action.overlayType };

    case 'CLOSE_OVERLAY':
      return { ...state, mode: 'normal', overlayType: null };

    case 'SET_NAMESPACE':
      return {
        ...state,
        currentNamespace: action.namespace,
        navigationStack: [],
        selectedRow: 0,
        filterText: '',
        mode: 'normal',
      };

    case 'SET_CONTEXT':
      return {
        ...initialState,
        currentContext: action.context,
      };

    case 'OPEN_PANEL':
      return { ...state, panelType: action.panelType, mode: 'panel', panelFocused: true };

    case 'CLOSE_PANEL':
      return { ...state, panelType: null, mode: 'normal', panelFocused: false };

    case 'TOGGLE_PANEL_FOCUS':
      return { ...state, panelFocused: !state.panelFocused };

    case 'SET_FILTER':
      return { ...state, filterText: action.text };

    case 'CLEAR_FILTER':
      return { ...state, filterText: '' };

    case 'SET_STATUS':
      return { ...state, statusMessage: action.message };

    case 'SET_ERROR':
      return { ...state, error: action.error };

    case 'SET_LAST_REFRESH':
      return { ...state, lastRefresh: action.timestamp };

    case 'SET_AI_AVAILABLE':
      return { ...state, aiAvailable: action.available };

    case 'ADD_AI_EXCHANGE': {
      const history = [...state.aiHistory, action.exchange];
      return {
        ...state,
        aiHistory: history.length > AI_MAX_HISTORY ? history.slice(history.length - AI_MAX_HISTORY) : history,
      };
    }

    case 'CLEAR_AI_HISTORY':
      return { ...state, aiHistory: [] };

    default: {
      const _exhaustive: never = action;
      return state;
    }
  }
}
