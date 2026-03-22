import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';

interface HelpOverlayProps {
  onClose: () => void;
}

const KEYBINDINGS: Array<{ key: string; description: string }> = [
  { key: '1-8', description: 'Switch resource tab' },
  { key: 'j/k ↑/↓', description: 'Navigate rows' },
  { key: 'Enter', description: 'Drill into resource' },
  { key: 'Esc', description: 'Go back / close panel' },
  { key: 'g/G', description: 'Jump to top / bottom' },
  { key: '/', description: 'Filter current list' },
  { key: 'n', description: 'Switch namespace' },
  { key: 'l', description: 'View logs (pods)' },
  { key: 'a', description: 'Ask AI about resource' },
  { key: 'y', description: 'Copy kubectl command' },
  { key: 'Tab', description: 'Switch pane focus' },
  { key: 'f', description: 'Fullscreen panel' },
  { key: 'p/P', description: 'Pause logs / Previous logs' },
  { key: '?', description: 'This help' },
  { key: 'q', description: 'Quit' },
];

export function HelpOverlay({ onClose }: HelpOverlayProps) {
  useInput((input, key) => {
    if (key.escape || input === '?' || input === 'q') {
      onClose();
    }
  });

  return (
    <Overlay title="Keybindings" width={50}>
      <Box flexDirection="column">
        {KEYBINDINGS.map(({ key, description }) => (
          <Box key={key} flexDirection="row">
            <Text color="cyan" bold>
              {key.padEnd(14)}
            </Text>
            <Text>{description}</Text>
          </Box>
        ))}
      </Box>
    </Overlay>
  );
}
