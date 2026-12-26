import type { ComponentType } from 'react';
import { useAppStore } from '@/store/useAppStore';

/** Starts a page again when the profile changes, so nothing typed or opened for one profile is saved into another. */
export function perProfile<P extends object>(Page: ComponentType<P>) {
  return function PerProfile(props: P) {
    const id = useAppStore((s) => s.activeProfile);
    return <Page key={id} {...props} />;
  };
}
