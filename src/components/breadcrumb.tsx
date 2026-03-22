import React from 'react';
import { Box, Text } from 'ink';
import { NavigationEntry } from '../types.js';

interface BreadcrumbProps {
  context: string;
  namespace: string;
  activeTabLabel: string;
  navigationStack: NavigationEntry[];
}

export function Breadcrumb({ context, namespace, activeTabLabel, navigationStack }: BreadcrumbProps) {
  const segments = [context, namespace, activeTabLabel, ...navigationStack.map(e => e.resourceName)];
  const lastIndex = segments.length - 1;

  return (
    <Box flexDirection="row" gap={0}>
      <Text color="cyan" bold>kdash</Text>
      {segments.map((seg, i) => (
        <React.Fragment key={i}>
          <Text color="gray"> {'>'} </Text>
          <Text color={i === lastIndex ? 'white' : 'gray'}>{seg}</Text>
        </React.Fragment>
      ))}
    </Box>
  );
}
