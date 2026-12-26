import { Accelerometer } from 'expo-sensors';
import { useEffect, useEffectEvent } from 'react';

/** Calls back once per deliberate shake (two hard jolts within 600 ms). */
export function useShake(enabled: boolean, onShake: () => void) {
  const fire = useEffectEvent(onShake);
  useEffect(() => {
    if (!enabled) return;
    let firstJolt = 0;
    let lastFire = 0;
    let armed = true;
    Accelerometer.setUpdateInterval(60);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const g = Math.sqrt(x * x + y * y + z * z);
      if (g < 1.4) { armed = true; return; }
      if (g < 1.9 || !armed) return;
      armed = false;
      const now = Date.now();
      if (now - lastFire < 900) return;
      if (now - firstJolt < 600) {
        lastFire = now;
        firstJolt = 0;
        fire();
      } else {
        firstJolt = now;
      }
    });
    return () => sub.remove();
  }, [enabled]);
}
