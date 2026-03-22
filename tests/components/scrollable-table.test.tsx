import React from 'react';
import { render } from 'ink-testing-library';
import { ScrollableTable } from '../../src/components/scrollable-table.js';
import type { ResourceColumn, ResourceRow } from '../../src/types.js';

const columns: ResourceColumn[] = [
  { key: 'name', label: 'NAME' },
  { key: 'status', label: 'STATUS' },
];

const rows: ResourceRow[] = [
  { name: 'pod-a', raw: {}, cells: { name: 'pod-a', status: 'Running' } },
  { name: 'pod-b', raw: {}, cells: { name: 'pod-b', status: 'Pending' } },
  { name: 'pod-c', raw: {}, cells: { name: 'pod-c', status: 'Failed' } },
];

describe('ScrollableTable', () => {
  test('renders column headers', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('NAME');
    expect(output).toContain('STATUS');
  });

  test('renders all rows within viewport', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('pod-a');
    expect(output).toContain('pod-b');
    expect(output).toContain('pod-c');
  });

  test('shows empty message when no rows', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={[]} selectedIndex={0} viewportHeight={10} />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('No resources found');
  });

  test('filters rows by filterText', () => {
    const { lastFrame } = render(
      <ScrollableTable columns={columns} rows={rows} selectedIndex={0} viewportHeight={10} filterText="pod-a" />
    );
    const output = lastFrame() ?? '';
    expect(output).toContain('pod-a');
    expect(output).not.toContain('pod-b');
  });
});
