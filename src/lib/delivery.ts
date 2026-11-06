import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import type { PushBackgroundStatus } from 'react-native-appwrite';
import { push } from './appwrite';

/**
 * What background delivery is allowed to do on this device. Re-checked whenever the app comes
 * back to the foreground, since the permission screens are other apps' activities.
 */
export function useDeliveryStatus() {
  const [status, setStatus] = useState<PushBackgroundStatus | null>(null);

  const refresh = useCallback(() => {
    push.backgroundStatus().then(
      (st) => {
        if (__DEV__ && st) {
          console.log(
            `[exploud] status: exact=${st.exactAlarms} battery=${st.ignoringBatteryOptimizations} restricted=${st.backgroundRestricted} bestEffort=${st.bestEffort}`,
          );
        }
        setStatus(st);
      },
      () => setStatus(null),
    );
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  return { status, refresh };
}

/**
 * Open Android's "Alarms & reminders" page for Exploud. Some phones (several Xiaomi, Oppo and
 * Vivo builds) don't offer that page to apps, so fall back to App info, where it is listed.
 */
export async function allowExactAlarms() {
  const opened = await push.requestExactAlarms().catch(() => false);
  if (!opened) await Linking.openSettings().catch(() => {});
}

/** Ask to lift battery optimisation; fall back to App info (Battery > Unrestricted). */
export async function allowUnrestrictedBattery() {
  const opened = await push.requestIgnoreBatteryOptimizations().catch(() => false);
  if (!opened) await Linking.openSettings().catch(() => {});
}

/** Both granted: the SDK can wake on time and Android won't hold the app back. */
export const deliveryReady = (st: PushBackgroundStatus | null) =>
  !!st && st.exactAlarms && st.ignoringBatteryOptimizations && !st.backgroundRestricted;
