import React from 'react';
import { render } from 'ink-testing-library';
import { SelectList } from '../../src/components/select-list.js';

describe('SelectList', () => {
  const items = ['minikube', 'production', 'staging'];

  test('renders all items', () => {
    const { lastFrame } = render(<SelectList items={items} selectedIndex={0} onSelect={() => {}} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('minikube');
    expect(output).toContain('production');
    expect(output).toContain('staging');
  });

  test('highlights selected item', () => {
    const { lastFrame } = render(<SelectList items={items} selectedIndex={1} onSelect={() => {}} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('▸');
    expect(output).toContain('production');
  });
});
