import React from 'react';
import { Box, Text } from 'ink';
import { NavigationEntry } from '../types.js';
import { T } from '../theme.js';

interface BreadcrumbProps {
  context: string;
  namespace: string;
  activeTabLabel: string;
  navigationStack: NavigationEntry[];
}

export function Breadcrumb({ context, namespace, activeTabLabel, navigationStack }: BreadcrumbProps) {
  const crumbs = [context, namespace, activeTabLabel, ...navigationStack.map(e => e.resourceName)];

  return (
    <Box flexDirection="row" paddingX={1}>
      <Text color={T.accent} bold>kdash</Text>
      {crumbs.map((seg, i) => (
        <React.Fragment key={i}>
          <Text color={T.fgDim}> {'›'} </Text>
          <Text
            color={i === crumbs.length - 1 ? T.fgBright : T.fgMuted}
            bold={i === crumbs.length - 1}
          >
            {seg}
          </Text>
        </React.Fragment>
      ))}
    </Box>
  );
}
