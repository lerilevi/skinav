import { Alert, Linking } from 'react-native';

/** iOS asks only once. After a "no", only Settings can change it. */
export function explainLocationOff() {
  Alert.alert(
    'Location is off',
    'SnoWeGo can’t see where you are. Turn on Location for SnoWeGo in your phone’s Settings.',
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => void Linking.openSettings() },
    ],
  );
}
