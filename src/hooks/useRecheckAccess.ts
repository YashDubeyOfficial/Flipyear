import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useLibrary } from '@/lib/media';

/** While photo access is off or covers only some photos, looks again each time the app comes back, e.g. from Settings. */
export function useRecheckAccess() {
  const partial = useLibrary((s) => s.status === 'denied' || s.limited);
  const recheck = useLibrary((s) => s.recheckAccess);
  useEffect(() => {
    if (!partial) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') recheck();
    });
    return () => sub.remove();
  }, [partial, recheck]);
}
