import React, { useState } from 'react';
import { Box, useApp } from 'ink';
import { Header } from './components/Header.js';
import { StatusBar } from './components/StatusBar.js';
import { Dashboard } from './components/Dashboard.js';
import { FocusedView } from './components/FocusedView.js';
import { NewInstanceForm } from './components/NewInstanceForm.js';
import { QuitConfirmation } from './components/QuitConfirmation.js';
import { useAgentManager } from './hooks/useAgentManager.js';
import { useKeyboard } from './hooks/useKeyboard.js';

export function App() {
  const { exit } = useApp();
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  const {
    state,
    createInstance,
    startInstance,
    stopInstance,
    removeInstance,
    sendInput,
    selectNext,
    selectPrevious,
    focusSelected,
    unfocus,
    setCreating,
    restartInstance,
  } = useAgentManager();

  const focusedInstance = state.focusedInstanceId
    ? state.instances.find(i => i.id === state.focusedInstanceId)
    : null;

  const selectedInstance = state.instances[state.selectedIndex];

  const runningInstances = state.instances.filter(
    i => i.status === 'running' || i.status === 'blocked'
  );

  const handleQuit = () => {
    if (runningInstances.length > 0) {
      setShowQuitConfirm(true);
    } else {
      exit();
    }
  };

  const confirmQuit = () => {
    exit();
  };

  const cancelQuit = () => {
    setShowQuitConfirm(false);
  };

  // Keyboard handling for main dashboard view
  useKeyboard(
    {
      onTab: selectNext,
      onShiftTab: selectPrevious,
      onRight: selectNext,
      onLeft: selectPrevious,
      onDown: () => {
        const newIndex = state.selectedIndex + 3;
        if (newIndex < state.instances.length) {
          selectNext();
          selectNext();
          selectNext();
        }
      },
      onUp: () => {
        const newIndex = state.selectedIndex - 3;
        if (newIndex >= 0) {
          selectPrevious();
          selectPrevious();
          selectPrevious();
        }
      },
      onEnter: focusSelected,
      onN: () => setCreating(true),
      onD: () => {
        if (selectedInstance) {
          removeInstance(selectedInstance.id);
        }
      },
      onS: () => {
        if (selectedInstance) {
          if (selectedInstance.status === 'idle' || selectedInstance.status === 'done' || selectedInstance.status === 'error') {
            startInstance(selectedInstance.id);
          } else {
            stopInstance(selectedInstance.id);
          }
        }
      },
      onR: () => {
        if (selectedInstance && (selectedInstance.status === 'done' || selectedInstance.status === 'error' || selectedInstance.status === 'idle')) {
          restartInstance(selectedInstance.id);
        }
      },
      onQ: handleQuit,
    },
    !state.focusedInstanceId && !state.isCreatingNew && !showQuitConfirm
  );

  const handleCreateInstance = (name: string, task: string, workingDirectory: string) => {
    const id = createInstance(name, task, workingDirectory);
    startInstance(id);
  };

  // If showing quit confirmation
  if (showQuitConfirm) {
    return (
      <Box flexDirection="column">
        <Header instanceCount={state.instances.length} />
        <QuitConfirmation
          runningCount={runningInstances.length}
          onConfirm={confirmQuit}
          onCancel={cancelQuit}
        />
      </Box>
    );
  }

  // If creating a new instance, show the form
  if (state.isCreatingNew) {
    return (
      <Box flexDirection="column">
        <Header instanceCount={state.instances.length} />
        <NewInstanceForm
          onSubmit={handleCreateInstance}
          onCancel={() => setCreating(false)}
        />
      </Box>
    );
  }

  // If focused on an instance, show the focused view
  if (focusedInstance) {
    return (
      <Box flexDirection="column">
        <FocusedView
          instance={focusedInstance}
          onSendInput={(input) => sendInput(focusedInstance.id, input)}
          onBack={unfocus}
          onStop={() => stopInstance(focusedInstance.id)}
          onRestart={() => restartInstance(focusedInstance.id)}
        />
        <StatusBar isFocused={true} />
      </Box>
    );
  }

  // Main dashboard view
  return (
    <Box flexDirection="column">
      <Header instanceCount={state.instances.length} />
      <Dashboard
        instances={state.instances}
        selectedIndex={state.selectedIndex}
        onCreateNew={() => setCreating(true)}
      />
      <StatusBar isFocused={false} selectedStatus={selectedInstance?.status} />
    </Box>
  );
}
