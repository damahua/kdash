import { useInput } from 'ink';
import { useAppState } from './use-app-state.js';
import { RESOURCE_TABS } from '../constants.js';

interface KeybindingHandlers {
  maxRows: number;
  onDrillIn: () => void;
  onOpenLogs: () => void;
  onOpenAi: () => void;
  onOpenCommands: () => void;
  onQuit: () => void;
}

export function useKeybindings({
  maxRows,
  onDrillIn,
  onOpenLogs,
  onOpenAi,
  onOpenCommands,
  onQuit,
}: KeybindingHandlers): void {
  const { state, dispatch } = useAppState();

  useInput((input, key) => {
    const { mode, navigationStack } = state;

    // input mode: only handle Esc; all other keys go to the text input component
    if (mode === 'input') {
      if (key.escape) {
        dispatch({ type: 'CLEAR_FILTER' });
      }
      return;
    }

    // overlay mode: overlays handle their own keys via useInput
    if (mode === 'overlay') {
      return;
    }

    // panel mode
    if (mode === 'panel') {
      if (key.escape || input === 'q') {
        dispatch({ type: 'CLOSE_PANEL' });
        return;
      }
      if (key.tab) {
        dispatch({ type: 'TOGGLE_PANEL_FOCUS' });
        return;
      }
      // Scroll keys are handled by panel components
      return;
    }

    // normal mode
    if (key.escape) {
      if (navigationStack.length > 0) {
        dispatch({ type: 'DRILL_OUT' });
      }
      return;
    }

    if (input === 'q') {
      onQuit();
      return;
    }

    // Number keys 1-9
    const numMatch = input.match(/^([1-9])$/);
    if (numMatch) {
      const num = parseInt(numMatch[1]!, 10) - 1;
      if (navigationStack.length === 0) {
        // top level: SET_TAB if valid
        if (num < RESOURCE_TABS.length) {
          dispatch({ type: 'SET_TAB', tab: num });
        }
      } else {
        // in detail: SET_SUB_TAB
        dispatch({ type: 'SET_SUB_TAB', subTab: num });
      }
      return;
    }

    if (input === 'j' || key.downArrow) {
      dispatch({ type: 'NAVIGATE_DOWN', maxRows });
      return;
    }

    if (input === 'k' || key.upArrow) {
      dispatch({ type: 'NAVIGATE_UP' });
      return;
    }

    if (input === 'g') {
      dispatch({ type: 'JUMP_TOP' });
      return;
    }

    if (input === 'G') {
      dispatch({ type: 'JUMP_BOTTOM', maxRows });
      return;
    }

    if (key.return) {
      onDrillIn();
      return;
    }

    if (input === '/') {
      dispatch({ type: 'SET_MODE', mode: 'input' });
      return;
    }

    if (input === 'n') {
      dispatch({ type: 'OPEN_OVERLAY', overlayType: 'namespace' });
      return;
    }

    if (input === '?') {
      dispatch({ type: 'OPEN_OVERLAY', overlayType: 'help' });
      return;
    }

    if (input === 'l') {
      onOpenLogs();
      return;
    }

    if (input === 'a') {
      onOpenAi();
      return;
    }

    if (input === 'y') {
      onOpenCommands();
      return;
    }

    if (key.tab && state.panelType !== null) {
      dispatch({ type: 'TOGGLE_PANEL_FOCUS' });
      return;
    }
  });
}
