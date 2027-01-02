import * as Location from 'expo-location';

import type { Fix } from '../routing/progress';

// ── The phone's GPS ──────────────────────────────────────────────────────
// The only file that talks to the location system. Positions stay on the
// phone: nothing here sends or saves them.

export interface Position extends Fix {
  /** Metres above sea level. Often 10 m or more off. */
  altitude: number | null;
}

export type Permission = 'granted' | 'denied' | 'unasked';

const permissionOf = (p: Location.LocationPermissionResponse): Permission =>
  p.granted ? 'granted' : p.canAskAgain && p.status === 'undetermined' ? 'unasked' : 'denied';

export const checkPermission = async () =>
  permissionOf(await Location.getForegroundPermissionsAsync());

/** Shows the phone's own question the first time. Later it only checks. */
export const askPermission = async () =>
  permissionOf(await Location.requestForegroundPermissionsAsync());

/** Calls back about once a second until the returned function is called. */
export function watchPosition(
  onPosition: (p: Position) => void,
  onProblem: (message: string) => void,
): () => void {
  let stopped = false;
  let subscription: Location.LocationSubscription | undefined;
  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    ({ coords, timestamp }) => {
      if (stopped) return;
      onPosition({
        at: [coords.longitude, coords.latitude],
        accuracy: coords.accuracy ?? Infinity,
        altitude: coords.altitude,
        // iOS gives -1 when it doesn't know.
        heading: coords.heading != null && coords.heading >= 0 ? coords.heading : null,
        speed: coords.speed != null && coords.speed >= 0 ? coords.speed : null,
        time: timestamp,
      });
    },
    (reason) => {
      if (!stopped) onProblem(reason);
    },
  ).then(
    (s) => {
      if (stopped) s.remove();
      else subscription = s;
    },
    (e: unknown) => {
      if (!stopped) onProblem(String(e));
    },
  );
  return () => {
    stopped = true;
    subscription?.remove();
  };
}
