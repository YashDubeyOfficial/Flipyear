import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useLibrary } from '@/lib/media';

/** While photo access is off, looks again each time the app comes back, e.g. from Settings. */
export function useRecheckAccess() {
  const denied = useLibrary((s) => s.status === 'denied');
  const recheck = useLibrary((s) => s.recheckAccess);
  useEffect(() => {
    if (!denied) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') recheck();
    });
    return () => sub.remove();
  }, [denied, recheck]);
}
