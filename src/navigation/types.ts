import type { NavigatorScreenParams } from '@react-navigation/native';

import type { Route } from '../routing/engine';
import type { Place } from '../routing/places';

// Bottom-tab routes.
export type MainTabsParamList = {
  Map: undefined;
  Routes: undefined;
  Report: undefined;
  Profile: undefined;
};

// Root stack. Onboarding screens (Welcome → EmailSignup → Profile → Resort)
// stack before the main tabbed app. Alerts / Emergency / Friends are pushed on
// top of the tabs.
export type RootStackParamList = {
  Welcome: undefined;
  SignIn: undefined;
  EmailSignup: undefined;
  ProfileSetup: undefined;
  // 'onboarding' (default): part of signup, resets into the app on confirm.
  // 'change': reached from Account to switch resort, returns back on confirm.
  Resort: { mode?: 'onboarding' | 'change' } | undefined;
  Main: NavigatorScreenParams<MainTabsParamList> | undefined;
  RouteOptions: { to: Place };
  /** fromHere: the route starts at the user's own position. */
  Navigation: { route: Route; to: Place; fromHere: boolean };
  Alerts: undefined;
  Emergency: undefined;
  Friends: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
