import React from 'react';
import { Box, Text } from 'ink';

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
          <Text color="#61dafb" bold>{title}</Text>
        </Box>
      )}
      {items.map((item, i) => {
        const isSelected = i === selectedIndex;
        return (
          <Box key={i}>
            <Text
              color={isSelected ? '#ffffff' : '#888'}
              backgroundColor={isSelected ? '#1a3a5c' : undefined}
              bold={isSelected}
            >
              {isSelected ? ' ▸ ' : '   '}{item}{'  '}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
