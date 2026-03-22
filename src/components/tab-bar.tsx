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
        const active = i === activeIndex;
        return (
          <Box key={tab.label}>
            {active ? (
              <Text>
                <Text color={T.accent} bold>{T.sym.diamond}</Text>
                <Text backgroundColor={T.bgHighlight} color={T.fgBright} bold>
                  {` ${i + 1}:${tab.shortLabel} `}
                </Text>
              </Text>
            ) : (
              <Text color={T.fgDim}>
                {` ${i + 1}:${tab.shortLabel} `}
              </Text>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
