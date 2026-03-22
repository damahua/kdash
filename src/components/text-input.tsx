import React from 'react';
import { Box, Text } from 'ink';
import InkTextInput from 'ink-text-input';

interface TextInputProps {
  prompt: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
}

export function TextInput({ prompt, value, onChange, onSubmit }: TextInputProps) {
  return (
    <Box flexDirection="row">
      <Text color="cyan">{prompt}</Text>
      <InkTextInput value={value} onChange={onChange} onSubmit={onSubmit} />
    </Box>
  );
}
