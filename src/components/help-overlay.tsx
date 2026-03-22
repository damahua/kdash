import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';
import { T } from '../theme.js';

interface HelpOverlayProps {
  onClose: () => void;
}

const KEYS: Array<[string, string]> = [
  ['1-8',      'Switch resource tab'],
  ['j/k ↑/↓',  'Navigate rows'],
  ['Enter',    'Drill into resource'],
  ['Esc',      'Go back / close'],
  ['g/G',      'Jump top / bottom'],
  ['/',        'Filter list'],
  ['n',        'Switch namespace'],
  ['l',        'View logs'],
  ['a',        'Ask AI'],
  ['y',        'Copy kubectl cmd'],
  ['Tab',      'Switch pane'],
  ['f',        'Fullscreen panel'],
  ['p/P',      'Pause / prev logs'],
  ['?',        'This help'],
  ['q',        'Quit'],
];

export function HelpOverlay({ onClose }: HelpOverlayProps) {
  useInput((input, key) => {
    if (key.escape || input === '?' || input === 'q') onClose();
  });

  return (
    <Overlay title="Keybindings" width={45}>
      <Box flexDirection="column">
        {KEYS.map(([key, desc]) => (
          <Box key={key} flexDirection="row">
            <Box width={12}>
              <Text color={T.accent} bold>{key}</Text>
            </Box>
            <Text color={T.fg}>{desc}</Text>
          </Box>
        ))}
      </Box>
    </Overlay>
  );
}
