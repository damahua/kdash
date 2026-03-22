import React, { useEffect } from 'react';
import { Box, Text } from 'ink';
import { ScrollableTable } from './scrollable-table.js';
import { useKubeResources } from '../hooks/use-kube-resources.js';
import type { KubeClient } from '../services/kube-client.js';
import { RESOURCE_TABS } from '../constants.js';
import type { ResourceRow } from '../types.js';

interface ResourceTableProps {
  client: KubeClient;
  tabIndex: number;
  namespace: string;
  selectedRow: number;
  viewportHeight: number;
  filterText: string;
  onRowsLoaded?: (rows: ResourceRow[]) => void;
}

export function ResourceTable({
  client,
  tabIndex,
  namespace,
  selectedRow,
  viewportHeight,
  filterText,
  onRowsLoaded,
}: ResourceTableProps) {
  const tabConfig = RESOURCE_TABS[tabIndex];
  const { rows, loading, error } = useKubeResources(
    client,
    tabConfig.key,
    namespace,
    tabConfig.clusterScoped ?? false,
  );

  useEffect(() => {
    onRowsLoaded?.(rows);
  }, [rows, onRowsLoaded]);

  if (loading) {
    return (
      <Box>
        <Text color="gray">Loading {tabConfig.label}…</Text>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Text color="red">Error: {error}</Text>
      </Box>
    );
  }

  return (
    <ScrollableTable
      columns={tabConfig.columns}
      rows={rows}
      selectedIndex={selectedRow}
      viewportHeight={viewportHeight}
      filterText={filterText}
    />
  );
}
