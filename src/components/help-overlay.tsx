import React from 'react';
import { Box, Text, useInput } from 'ink';
import { Overlay } from './overlay.js';
import { T } from '../theme.js';

interface HelpOverlayProps {
  onClose: () => void;
}

const SECTIONS: Array<{ title: string; keys: Array<[string, string]> }> = [
  {
    title: 'Navigation',
    keys: [
      ['j/k ↑/↓', 'Move cursor'],
      ['g / G', 'Top / bottom'],
      ['↵ Enter', 'Drill into resource'],
      ['Esc', 'Go back'],
      ['/', 'Filter list'],
    ],
  },
  {
    title: 'Views',
    keys: [
      ['1-8', 'Switch resource tab'],
      ['n', 'Switch namespace'],
      ['Tab', 'Switch pane focus'],
    ],
  },
  {
    title: 'Actions',
    keys: [
      ['l', 'View logs'],
      ['a', 'Ask AI'],
      ['y', 'Copy kubectl cmd'],
      ['f', 'Fullscreen panel'],
      ['p / P', 'Pause / prev logs'],
    ],
  },
  {
    title: '',
    keys: [
      ['?', 'This help'],
      ['q', 'Quit'],
    ],
  },
];

export function HelpOverlay({ onClose }: HelpOverlayProps) {
  useInput((input, key) => {
    if (key.escape || input === '?' || input === 'q') onClose();
  });

  return (
    <Overlay title={`${T.sym.helm} Keybindings`} width={42}>
      <Box flexDirection="column">
        {SECTIONS.map((section, si) => (
          <React.Fragment key={si}>
            {section.title && (
              <Box marginTop={si > 0 ? 1 : 0}>
                <Text color={T.fgMuted} bold>{section.title}</Text>
              </Box>
            )}
            {section.keys.map(([key, desc]) => (
              <Box key={key} flexDirection="row">
                <Box width={12}>
                  <Text color={T.accent} bold>{key}</Text>
                </Box>
                <Text color={T.fg}>{desc}</Text>
              </Box>
            ))}
          </React.Fragment>
        ))}
      </Box>
    </Overlay>
  );
}
