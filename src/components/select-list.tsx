import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface SelectListProps {
  items: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  title?: string;
}

export function SelectList({ items, selectedIndex, onSelect: _onSelect, title }: SelectListProps) {
  return (
    <Box flexDirection="column">
      {title && (
        <Box marginBottom={1}>
          <Text color={T.accent} bold>{title}</Text>
        </Box>
      )}
      {items.map((item, i) => {
        const sel = i === selectedIndex;
        return (
          <Box key={i}>
            <Text
              color={sel ? T.fgBright : T.fgMuted}
              backgroundColor={sel ? T.bgHighlight : undefined}
              bold={sel}
            >
              {sel ? ` ${T.sym.sel} ` : '   '}{item}{'  '}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
