import React from 'react';
import { Box, Text } from 'ink';

interface TabBarProps {
  tabs: { label: string; shortLabel: string }[];
  activeIndex: number;
}

export function TabBar({ tabs, activeIndex }: TabBarProps) {
  return (
    <Box flexDirection="row" gap={1}>
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        return (
          <Box key={tab.label}>
            <Text color={isActive ? 'cyan' : 'gray'} bold={isActive}>
              {isActive ? '▸' : ' '}{i + 1} {tab.shortLabel}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
