import { Redirect } from 'expo-router';
import { storage } from '@/lib/media';
export default function Gate() {
  return <Redirect href={storage.getBoolean('onboarding.done') ? '/home' : '/onboarding/permission'} />;
}
