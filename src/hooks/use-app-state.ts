// src/hooks/use-app-state.ts

import { createContext, useContext } from 'react';
import type { AppState } from '../types.js';
import type { AppAction } from '../state.js';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used within AppContext.Provider');
  return ctx;
}
