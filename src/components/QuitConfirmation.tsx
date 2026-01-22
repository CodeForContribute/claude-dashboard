import React from 'react';
import { Box, Text, useInput } from 'ink';

interface QuitConfirmationProps {
  runningCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function QuitConfirmation({ runningCount, onConfirm, onCancel }: QuitConfirmationProps) {
  useInput((input, key) => {
    if (input.toLowerCase() === 'y') {
      onConfirm();
    } else if (input.toLowerCase() === 'n' || key.escape) {
      onCancel();
    }
  });

  return (
    <Box flexDirection="column" padding={2}>
      <Box borderStyle="round" borderColor="yellow" padding={2} flexDirection="column">
        <Text color="yellow" bold>Quit Confirmation</Text>
        <Box marginTop={1}>
          <Text>
            You have <Text color="red" bold>{runningCount}</Text> running instance{runningCount > 1 ? 's' : ''}.
          </Text>
        </Box>
        <Box marginTop={1}>
          <Text>Are you sure you want to quit? All running processes will be stopped.</Text>
        </Box>
        <Box marginTop={2}>
          <Text color="gray">[Y] Yes, quit  [N] No, cancel  [Esc] Cancel</Text>
        </Box>
      </Box>
    </Box>
  );
}
