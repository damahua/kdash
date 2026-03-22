import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface TabBarProps {
  tabs: { label: string; shortLabel: string }[];
  activeIndex: number;
}

export function TabBar({ tabs, activeIndex }: TabBarProps) {
  return (
    <Box flexDirection="row" paddingX={1}>
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        return (
          <React.Fragment key={tab.label}>
            {isActive ? (
              <Text backgroundColor={T.accent} color="#1a1b26" bold>
                {` ${i + 1} ${tab.shortLabel} `}
              </Text>
            ) : (
              <Text color={T.fgMuted}>
                {` ${i + 1} ${tab.shortLabel} `}
              </Text>
            )}
          </React.Fragment>
        );
      })}
    </Box>
  );
}
