import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useScreenMode } from './DetailView';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { palette } from '@/theme';
import { SectionHeader, haptic } from './primitives';
import { FadeView } from './Motion';
import { useAppStore } from '@/store/useAppStore';

/** A section header you can tap to fold its content away. */
/** Pass `open` and `onOpenChange` to control it from outside (e.g. open it from another card). */
export function CollapsibleSection({ title, subtitle, icon, right, initiallyOpen = true, advanced, open: openProp, onOpenChange, children }: {
  /** Detail section: starts open only when the player chose Advanced in Settings. */
  advanced?: boolean;
  title: string; subtitle?: string; icon?: LucideIcon; right?: ReactNode; initiallyOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactNode;
}) {
  const global = useAppStore((st) => st.displayMode ?? 'essential');
  const adv = (useScreenMode() ?? global) === 'advanced';
  const [openState, setOpenState] = useState(advanced ? adv : initiallyOpen);
  // Detail sections follow the screen's current tab when it changes.
  const lastAdv = useRef(adv);
  useEffect(() => { if (advanced && lastAdv.current !== adv) { lastAdv.current = adv; setOpenState(adv); } }, [adv, advanced]);
  const open = openProp ?? openState;
  const setOpen = (f: (o: boolean) => boolean) => { const n = f(open); setOpenState(n); onOpenChange?.(n); };
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => { haptic(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setOpen((o) => !o); }}
      >
        <SectionHeader title={title} subtitle={open ? subtitle : undefined} icon={icon}
          right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{right}<Chevron size={18} color={palette.textSecondary} /></View>} />
      </Pressable>
      {open ? <FadeView>{children}</FadeView> : null}
    </View>
  );
}
