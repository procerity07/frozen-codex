import { useState, type ReactNode } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { palette } from '@/theme';
import { SectionHeader, haptic } from './primitives';
import { FadeView } from './Motion';

/** A section header you can tap to fold its content away. */
/** Pass `open` and `onOpenChange` to control it from outside (e.g. open it from another card). */
export function CollapsibleSection({ title, subtitle, icon, right, initiallyOpen = true, open: openProp, onOpenChange, children }: {
  title: string; subtitle?: string; icon?: LucideIcon; right?: ReactNode; initiallyOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactNode;
}) {
  const [openState, setOpenState] = useState(initiallyOpen);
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
