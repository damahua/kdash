import React from 'react';
import { Box, Text } from 'ink';

interface TabBarProps {
  tabs: { label: string; shortLabel: string }[];
  activeIndex: number;
}

export function TabBar({ tabs, activeIndex }: TabBarProps) {
  return (
    <Box flexDirection="row">
      {tabs.map((tab, i) => {
        const isActive = i === activeIndex;
        return (
          <React.Fragment key={tab.label}>
            {isActive ? (
              <Box>
                <Text color="#1a1a2e" backgroundColor="#61dafb" bold>
                  {' '}{i + 1}:{tab.shortLabel}{' '}
                </Text>
              </Box>
            ) : (
              <Box>
                <Text color="#666">
                  {' '}{i + 1}:{tab.shortLabel}{' '}
                </Text>
              </Box>
            )}
          </React.Fragment>
        );
      })}
    </Box>
  );
}
