import { useReducer, useCallback, useEffect, useRef } from 'react';
import { ProcessManager } from '../utils/processManager.js';
import { detectStatus, extractLastAction } from '../utils/outputParser.js';
import { saveSession, loadSession, configToInstance, hasExistingSession } from '../store/persistence.js';
import type { AgentInstance, DashboardState, DashboardAction, ProcessOutput } from '../types/index.js';

function generateId(): string {
  return `agent-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const initialState: DashboardState = {
  instances: [],
  selectedIndex: 0,
  focusedInstanceId: null,
  isCreatingNew: false,
};

function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  switch (action.type) {
    case 'ADD_INSTANCE':
      return {
        ...state,
        instances: [...state.instances, action.instance],
        selectedIndex: state.instances.length,
        isCreatingNew: false,
      };

    case 'REMOVE_INSTANCE':
      const filteredInstances = state.instances.filter(i => i.id !== action.id);
      return {
        ...state,
        instances: filteredInstances,
        selectedIndex: Math.min(state.selectedIndex, Math.max(0, filteredInstances.length - 1)),
        focusedInstanceId: state.focusedInstanceId === action.id ? null : state.focusedInstanceId,
      };

    case 'UPDATE_INSTANCE':
      return {
        ...state,
        instances: state.instances.map(i =>
          i.id === action.id ? { ...i, ...action.updates } : i
        ),
      };

    case 'SET_SELECTED':
      return {
        ...state,
        selectedIndex: Math.max(0, Math.min(action.index, state.instances.length - 1)),
      };

    case 'SET_FOCUSED':
      return {
        ...state,
        focusedInstanceId: action.id,
      };

    case 'SET_CREATING':
      return {
        ...state,
        isCreatingNew: action.isCreating,
      };

    case 'LOAD_INSTANCES':
      return {
        ...state,
        instances: action.instances,
        selectedIndex: action.instances.length > 0 ? 0 : 0,
      };

    default:
      return state;
  }
}

export function useAgentManager() {
  const [state, dispatch] = useReducer(dashboardReducer, initialState);
  const processManagers = useRef<Map<string, ProcessManager>>(new Map());
  const stateRef = useRef(state);

  // Keep ref in sync with state
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Load session on mount
  useEffect(() => {
    if (hasExistingSession()) {
      const configs = loadSession();
      const instances = configs.map(configToInstance);
      dispatch({ type: 'LOAD_INSTANCES', instances });
    }
  }, []);

  // Save session when instances change
  useEffect(() => {
    if (state.instances.length > 0) {
      saveSession(state.instances);
    }
  }, [state.instances]);

  const createInstance = useCallback((name: string, task: string, workingDirectory: string) => {
    const id = generateId();
    const instance: AgentInstance = {
      id,
      name,
      task,
      workingDirectory,
      status: 'idle',
      currentAction: 'Starting...',
      output: [],
      createdAt: Date.now(),
    };

    dispatch({ type: 'ADD_INSTANCE', instance });
    return id;
  }, []);

  const startInstance = useCallback((id: string) => {
    const instance = state.instances.find(i => i.id === id);
    if (!instance) return;

    const manager = new ProcessManager(instance.workingDirectory, instance.task, {
      dangerouslySkipPermissions: true,
    });
    processManagers.current.set(id, manager);

    manager.on('output', (output: ProcessOutput) => {
      const currentInstance = stateRef.current.instances.find(i => i.id === id);
      if (!currentInstance) return;

      const newOutput = [...currentInstance.output, output.data];
      const status = detectStatus(newOutput, manager.isRunning());
      const currentAction = extractLastAction(newOutput);

      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { output: newOutput, status, currentAction },
      });
    });

    manager.on('close', () => {
      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { status: 'done', currentAction: 'Process ended' },
      });
    });

    manager.on('error', (err: Error) => {
      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { status: 'error', currentAction: `Error: ${err.message}` },
      });
    });

    manager.start();
    dispatch({
      type: 'UPDATE_INSTANCE',
      id,
      updates: { status: 'running', currentAction: 'Starting...' },
    });
  }, [state.instances]);

  const stopInstance = useCallback((id: string) => {
    const manager = processManagers.current.get(id);
    if (manager) {
      manager.stop();
      processManagers.current.delete(id);
    }
    dispatch({
      type: 'UPDATE_INSTANCE',
      id,
      updates: { status: 'done', currentAction: 'Stopped' },
    });
  }, []);

  const removeInstance = useCallback((id: string) => {
    const manager = processManagers.current.get(id);
    if (manager) {
      manager.stop();
      processManagers.current.delete(id);
    }
    dispatch({ type: 'REMOVE_INSTANCE', id });
  }, []);

  const sendInput = useCallback((id: string, input: string) => {
    const manager = processManagers.current.get(id);
    if (manager) {
      manager.sendInput(input);
    }
  }, []);

  const restartInstance = useCallback((id: string) => {
    const instance = state.instances.find(i => i.id === id);
    if (!instance) return;

    // Stop existing process if any
    const existingManager = processManagers.current.get(id);
    if (existingManager) {
      existingManager.stop();
      processManagers.current.delete(id);
    }

    // Clear output and reset status
    dispatch({
      type: 'UPDATE_INSTANCE',
      id,
      updates: { output: [], status: 'idle', currentAction: 'Restarting...' },
    });

    // Start fresh process
    const manager = new ProcessManager(instance.workingDirectory, instance.task, {
      dangerouslySkipPermissions: true,
    });
    processManagers.current.set(id, manager);

    manager.on('output', (output: ProcessOutput) => {
      const currentInstance = stateRef.current.instances.find(i => i.id === id);
      if (!currentInstance) return;

      const newOutput = [...currentInstance.output, output.data];
      const status = detectStatus(newOutput, manager.isRunning());
      const currentAction = extractLastAction(newOutput);

      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { output: newOutput, status, currentAction },
      });
    });

    manager.on('close', () => {
      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { status: 'done', currentAction: 'Process ended' },
      });
    });

    manager.on('error', (err: Error) => {
      dispatch({
        type: 'UPDATE_INSTANCE',
        id,
        updates: { status: 'error', currentAction: `Error: ${err.message}` },
      });
    });

    manager.start();
    dispatch({
      type: 'UPDATE_INSTANCE',
      id,
      updates: { status: 'running', currentAction: 'Restarting...' },
    });
  }, [state.instances]);

  const selectNext = useCallback(() => {
    dispatch({ type: 'SET_SELECTED', index: state.selectedIndex + 1 });
  }, [state.selectedIndex]);

  const selectPrevious = useCallback(() => {
    dispatch({ type: 'SET_SELECTED', index: state.selectedIndex - 1 });
  }, [state.selectedIndex]);

  const focusSelected = useCallback(() => {
    const instance = state.instances[state.selectedIndex];
    if (instance) {
      dispatch({ type: 'SET_FOCUSED', id: instance.id });
    }
  }, [state.instances, state.selectedIndex]);

  const unfocus = useCallback(() => {
    dispatch({ type: 'SET_FOCUSED', id: null });
  }, []);

  const setCreating = useCallback((isCreating: boolean) => {
    dispatch({ type: 'SET_CREATING', isCreating });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      processManagers.current.forEach(manager => manager.stop());
    };
  }, []);

  return {
    state,
    createInstance,
    startInstance,
    stopInstance,
    removeInstance,
    sendInput,
    restartInstance,
    selectNext,
    selectPrevious,
    focusSelected,
    unfocus,
    setCreating,
  };
}
