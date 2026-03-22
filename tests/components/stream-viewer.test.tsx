import React from 'react';
import { render } from 'ink-testing-library';
import { StreamViewer } from '../../src/components/stream-viewer.js';

describe('StreamViewer', () => {
  test('renders lines', () => {
    const { lastFrame } = render(<StreamViewer lines={['line 1', 'line 2']} scrollOffset={0} viewportHeight={10} />);
    expect(lastFrame()).toContain('line 1');
    expect(lastFrame()).toContain('line 2');
  });

  test('applies scroll offset', () => {
    const lines = Array.from({ length: 20 }, (_, i) => `line ${i}`);
    const { lastFrame } = render(<StreamViewer lines={lines} scrollOffset={10} viewportHeight={5} />);
    expect(lastFrame()).toContain('line 10');
    expect(lastFrame()).not.toContain('line 0');
  });

  test('respects viewport height', () => {
    const lines = Array.from({ length: 20 }, (_, i) => `line ${i}`);
    const { lastFrame } = render(<StreamViewer lines={lines} scrollOffset={0} viewportHeight={3} />);
    const output = lastFrame() ?? '';
    expect(output).toContain('line 0');
    expect(output).toContain('line 1');
    expect(output).toContain('line 2');
    expect(output).not.toContain('line 3');
  });
});
