import * as LocalAuthentication from 'expo-local-authentication';
import { create } from 'zustand';

import PhotoEngine from '@/modules/photo-engine';

/** Whether the lock of the whole app covers it now. Pop-up windows lie above that cover, so they close. */
export const useAppCovered = create<{ covered: boolean }>(() => ({ covered: false }));

/** System questions that cover the app count as leaving it on Android, and must not lock anything. */
let open = 0;
export const systemPromptOpen = () => open > 0;

export async function duringSystemPrompt<T>(work: () => Promise<T>): Promise<T> {
  open += 1;
  try {
    return await work();
  } finally {
    // The app is told that it is back a moment after the answer.
    setTimeout(() => { open -= 1; }, 600);
  }
}

/** Keeps the app's picture out of Android's recent apps until the returned function is called. */
let hiding = 0;
export function hideFromRecents() {
  hiding += 1;
  if (hiding === 1) PhotoEngine?.hideFromRecents?.(true);
  return () => {
    hiding -= 1;
    if (!hiding) PhotoEngine?.hideFromRecents?.(false);
  };
}

/** 'unprotected': the phone has no screen lock at all, so there is nothing to ask for. */
export type Unlock = 'yes' | 'no' | 'unprotected';

let pending: Promise<Unlock> | undefined;

/**
 * Face ID, Touch ID or fingerprint, with the phone's passcode as the way in when that fails or was
 * never set up. The app and the bin asking at the same moment share one question.
 */
export function unlock(reason: string): Promise<Unlock> {
  pending ??= (async (): Promise<Unlock> => {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) return 'unprotected';
    const result = await duringSystemPrompt(() => LocalAuthentication.authenticateAsync({ promptMessage: reason }));
    return result.success ? 'yes' : 'no';
  })().finally(() => { pending = undefined; });
  return pending;
}
