import type { PushMessage, PushNotificationOpened, PushSubscription } from 'react-native-appwrite';
import { push } from './appwrite';

/** What /notify puts in `data` (see functions/notify): a ping, or `type: 'pair'` for a pair request. */
export type ExploudData = { url?: string; source?: string; notificationId?: string; type?: 'pair'; pairId?: string };

export type Envelope = {
  messageId?: string;
  notification?: { title?: string; body?: string; image?: string };
  data?: ExploudData;
};

let subscription: PushSubscription | null = null;

/**
 * Subscribe to the signed-in user's own topic (users/<USER_ID>) in background mode: the SDK's
 * native Android module saves the subscription and posts a notification per message while the
 * app is closed. No foreground service (push.setForeground is never called).
 */
export async function startPush(onMessage: (envelope: Envelope) => void) {
  if (subscription) return subscription;
  if (__DEV__) {
    push
      .onOpen(() => console.log('[exploud] push connected'))
      .onClose(() => console.log('[exploud] push disconnected'))
      .onError((e) => console.warn('[exploud] push error', e.message));
  }
  subscription = await push.subscribe(
    (message: PushMessage) => {
      if (__DEV__) console.log('[exploud] push message', message.topic, message.data);
      try {
        onMessage(JSON.parse(message.data) as Envelope);
      } catch {
        // Non-JSON payload: ignore.
      }
    },
    { background: true, retry: true, title: 'Exploud' },
  );
  if (__DEV__) console.log('[exploud] push subscribed (background)');
  return subscription;
}

/** Sign-out: close the connection and stop background delivery, saved subscriptions included. */
export function stopPush() {
  push.close();
  subscription = null;
}

export function asExploudData(opened: PushNotificationOpened | null): ExploudData | null {
  if (!opened) return null;
  const d = opened.data as Record<string, unknown>;
  return {
    url: typeof d.url === 'string' ? d.url : undefined,
    source: typeof d.source === 'string' ? d.source : undefined,
    notificationId: typeof d.notificationId === 'string' ? d.notificationId : undefined,
    type: d.type === 'pair' ? 'pair' : undefined,
    pairId: typeof d.pairId === 'string' ? d.pairId : undefined,
  };
}
