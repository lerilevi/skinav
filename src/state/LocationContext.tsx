import { useIsFocused } from '@react-navigation/native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import {
  askPermission,
  checkPermission,
  watchPosition,
  type Permission,
  type Position,
} from '../services/location';

// ── Where the user is ────────────────────────────────────────────────────
// One GPS watch for the whole app. It only runs while a page that shows or
// uses the position is open, to save the battery in the cold.

interface LocationState {
  permission: Permission;
  position: Position | null;
  /** GPS is allowed but not answering. */
  problem: boolean;
  /** Asks for permission if needed. Resolves to the answer. */
  turnOn: () => Promise<Permission>;
  addUser: () => () => void;
}

const LocationContext = createContext<LocationState | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [permission, setPermission] = useState<Permission>('unasked');
  const [position, setPosition] = useState<Position | null>(null);
  const [problem, setProblem] = useState(false);
  const [users, setUsers] = useState(0);

  // The answer can change in the phone's Settings while the app is away.
  useEffect(() => {
    const check = () => void checkPermission().then(setPermission, () => {});
    check();
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => listener.remove();
  }, []);

  const on = permission === 'granted' && users > 0;
  useEffect(() => {
    if (!on) return;
    return watchPosition(
      (p) => {
        setPosition(p);
        setProblem(false);
      },
      () => setProblem(true),
    );
  }, [on]);

  // A position from before the permission was taken away must not stay around.
  useEffect(() => {
    if (permission !== 'granted') setPosition(null);
  }, [permission]);

  const turnOn = useCallback(async () => {
    const answer = await askPermission();
    setPermission(answer);
    return answer;
  }, []);

  const addUser = useCallback(() => {
    setUsers((n) => n + 1);
    return () => setUsers((n) => n - 1);
  }, []);

  const value = useMemo(
    () => ({ permission, position, problem, turnOn, addUser }),
    [permission, position, problem, turnOn, addUser],
  );
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

/** The live position. GPS runs while the page that calls this is open. */
export function useLocation(): Omit<LocationState, 'addUser'> {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation must be used within a LocationProvider');
  const { addUser } = ctx;
  const focused = useIsFocused();
  useEffect(() => (focused ? addUser() : undefined), [focused, addUser]);
  return ctx;
}
