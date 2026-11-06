import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { countUnread, inboxChanged } from './inbox';

/** Unread inbox count for the tab badge: refreshed on new messages, inbox changes and app resume. */
export function useUnreadCount() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(() => {
    countUnread().then(setCount, () => {});
  }, []);
  useEffect(() => {
    refresh();
    const stopInbox = inboxChanged.subscribe(refresh);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => {
      stopInbox();
      sub.remove();
    };
  }, [refresh]);
  return count;
}
