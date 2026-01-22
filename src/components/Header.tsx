import React from 'react';
import { Box, Text } from 'ink';

const ASCII_LOGO = `
 ██████╗██╗      █████╗ ██╗   ██╗██████╗ ███████╗
██╔════╝██║     ██╔══██╗██║   ██║██╔══██╗██╔════╝
██║     ██║     ███████║██║   ██║██║  ██║█████╗
██║     ██║     ██╔══██║██║   ██║██║  ██║██╔══╝
╚██████╗███████╗██║  ██║╚██████╔╝██████╔╝███████╗
 ╚═════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚══════╝`;

interface HeaderProps {
  instanceCount: number;
}

export function Header({ instanceCount }: HeaderProps) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text color="yellow">{ASCII_LOGO}</Text>
      <Box marginTop={1}>
        <Text color="gray">Multi-Agent Dashboard</Text>
        <Text color="gray"> │ </Text>
        <Text color="cyan">{instanceCount}</Text>
        <Text color="gray"> instance{instanceCount !== 1 ? 's' : ''}</Text>
      </Box>
      <Box>
        <Text color="gray">{'─'.repeat(60)}</Text>
      </Box>
    </Box>
  );
}
