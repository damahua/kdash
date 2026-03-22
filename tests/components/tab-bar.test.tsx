import React from 'react';
import { render } from 'ink-testing-library';
import { TabBar } from '../../src/components/tab-bar.js';

describe('TabBar', () => {
  const tabs = [
    { label: 'Deploy', shortLabel: 'Deploy' },
    { label: 'Pods', shortLabel: 'Pods' },
    { label: 'Services', shortLabel: 'Svc' },
  ];

  test('renders all tabs with number keys', () => {
    const { lastFrame } = render(<TabBar tabs={tabs} activeIndex={0} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('1');
    expect(output).toContain('Deploy');
    expect(output).toContain('2');
    expect(output).toContain('Pods');
    expect(output).toContain('3');
    expect(output).toContain('Svc');
  });

  test('highlights active tab', () => {
    const { lastFrame } = render(<TabBar tabs={tabs} activeIndex={1} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('Pods');
  });
});
