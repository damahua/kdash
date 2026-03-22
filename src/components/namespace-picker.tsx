import React, { useState } from 'react';
import { useInput } from 'ink';
import { Overlay } from './overlay.js';
import { SelectList } from './select-list.js';

interface NamespacePickerProps {
  namespaces: string[];
  currentNamespace: string;
  onSelect: (ns: string) => void;
  onClose: () => void;
}

export function NamespacePicker({ namespaces, currentNamespace, onSelect, onClose }: NamespacePickerProps) {
  const defaultIndex = namespaces.indexOf(currentNamespace);
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex >= 0 ? defaultIndex : 0);

  useInput((_input, key) => {
    if (key.escape) {
      onClose();
    } else if (_input === 'j' || key.downArrow) {
      setSelectedIndex((i) => Math.min(i + 1, namespaces.length - 1));
    } else if (_input === 'k' || key.upArrow) {
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (key.return) {
      const ns = namespaces[selectedIndex];
      if (ns !== undefined) {
        onSelect(ns);
      }
    }
  });

  return (
    <Overlay title="Switch Namespace" width={40}>
      <SelectList items={namespaces.map(ns => ns === currentNamespace ? `${ns} (current)` : ns)} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
    </Overlay>
  );
}
