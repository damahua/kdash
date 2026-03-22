import React from 'react';
import { Box, Text } from 'ink';
import { T } from '../theme.js';

interface TabBarProps {
  tabs: { label: string; shortLabel: string }[];
  activeIndex: number;
}

export function TabBar({ tabs, activeIndex }: TabBarProps) {
  return (
    <Box flexDirection="row" paddingX={1} paddingY={0}>
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        if (isActive) {
          return (
            <Box key={tab.label} marginRight={0}>
              <Text color={T.accent} bold>{'['}</Text>
              <Text backgroundColor={T.bgHighlight} color={T.fgBright} bold>
                {` ${i + 1}:${tab.shortLabel} `}
              </Text>
              <Text color={T.accent} bold>{']'}</Text>
            </Box>
          );
        }
        return (
          <Box key={tab.label} marginRight={0}>
            <Text color={T.fgDim}>
              {' '}{i + 1}:{tab.shortLabel}{' '}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}
