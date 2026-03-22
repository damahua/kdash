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
        <Text color="cyan" bold>
          {title}
        </Text>
      )}
      {items.map((item, i) => {
        const isSelected = i === selectedIndex;
        return (
          <Box key={i}>
            <Text color={isSelected ? 'cyan' : 'white'} bold={isSelected}>
              {isSelected ? '▸ ' : '  '}
              {item}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
