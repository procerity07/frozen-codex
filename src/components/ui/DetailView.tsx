import type { ReactNode } from 'react';
import { CollapsibleSection } from './CollapsibleSection';

/**
 * One screen for everyone: the main content always shows, and the extra detail sits in a labelled section the player
 * can open. The label says what is inside ("Citadel levels, building costs…"), never "advanced". Its content only
 * mounts when opened. Warnings, totals and missing-data notes belong in `essential` so they are never hidden.
 */
export function DetailView({ essential, advanced, advancedLabel = 'More details', advancedSubtitle, id }: { essential: ReactNode; advanced: ReactNode; advancedLabel?: string; advancedSubtitle?: string; id?: string }) {
  return (
    <>
      {essential}
      <CollapsibleSection title={advancedLabel} subtitle={advancedSubtitle} initiallyOpen={false} id={id}>{advanced}</CollapsibleSection>
    </>
  );
}
