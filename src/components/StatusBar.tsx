import React from 'react';
import { Box, Text } from 'ink';
import type { AgentStatus } from '../types/index.js';

interface StatusBarProps {
  isFocused: boolean;
  selectedStatus?: AgentStatus;
}

export function StatusBar({ isFocused, selectedStatus }: StatusBarProps) {
  const canRestart = selectedStatus === 'done' || selectedStatus === 'error' || selectedStatus === 'idle';
  const canStop = selectedStatus === 'running' || selectedStatus === 'blocked';
  const canStart = selectedStatus === 'idle' || selectedStatus === 'done' || selectedStatus === 'error';

  return (
    <Box marginTop={1} flexDirection="column">
      <Box>
        <Text color="gray">{'─'.repeat(60)}</Text>
      </Box>
      <Box gap={2}>
        {isFocused ? (
          <>
            <Text>
              <Text color="yellow">[Esc]</Text>
              <Text color="gray"> Back</Text>
            </Text>
            <Text>
              <Text color="yellow">[S]</Text>
              <Text color="gray"> Stop</Text>
            </Text>
          </>
        ) : (
          <>
            <Text>
              <Text color="yellow">[Tab]</Text>
              <Text color="gray"> Switch</Text>
            </Text>
            <Text>
              <Text color="yellow">[Enter]</Text>
              <Text color="gray"> Focus</Text>
            </Text>
            <Text>
              <Text color="yellow">[N]</Text>
              <Text color="gray"> New</Text>
            </Text>
            {canStart && (
              <Text>
                <Text color="yellow">[S]</Text>
                <Text color="gray"> Start</Text>
              </Text>
            )}
            {canStop && (
              <Text>
                <Text color="yellow">[S]</Text>
                <Text color="gray"> Stop</Text>
              </Text>
            )}
            {canRestart && (
              <Text>
                <Text color="yellow">[R]</Text>
                <Text color="gray"> Restart</Text>
              </Text>
            )}
            <Text>
              <Text color="yellow">[D]</Text>
              <Text color="gray"> Delete</Text>
            </Text>
            <Text>
              <Text color="yellow">[Q]</Text>
              <Text color="gray"> Quit</Text>
            </Text>
          </>
        )}
      </Box>
    </Box>
  );
}
