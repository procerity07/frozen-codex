import { useEffect, useState, type ReactNode } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { palette } from '@/theme';
import { SectionHeader, haptic } from './primitives';
import { FadeView } from './Motion';
import { useAppStore } from '@/store/useAppStore';

/** A section header you can tap to fold its content away. */
/** Pass `open` and `onOpenChange` to control it from outside (e.g. open it from another card). */
export function CollapsibleSection({ title, subtitle, icon, right, initiallyOpen = true, id, open: openProp, onOpenChange, forceOpen, children }: {
  /** A deep link asked for this section: open it even if the player closed it before. */
  forceOpen?: boolean;
  /** Stable id: remembers on this device whether the player left the section open or closed. */
  id?: string;
  title: string; subtitle?: string; icon?: LucideIcon; right?: ReactNode; initiallyOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactNode;
}) {
  const remembered = useAppStore((st) => (id ? st.openSections?.[id] : undefined));
  const [openState, setOpenState] = useState(remembered ?? initiallyOpen);
  const open = openProp ?? (id ? remembered ?? initiallyOpen : openState);
  const setOpen = (f: (o: boolean) => boolean) => {
    const n = f(open); setOpenState(n); onOpenChange?.(n);
    if (id) useAppStore.setState((st) => ({ openSections: { ...st.openSections, [id]: n } }));
  };
  useEffect(() => {
    if (!forceOpen) return;
    setOpenState(true);
    if (id) useAppStore.setState((st) => ({ openSections: { ...st.openSections, [id]: true } }));
  }, [forceOpen, id]);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}${subtitle ? `: ${subtitle}` : ''}`}
        accessibilityHint={open ? 'Collapse' : 'Expand'}
        onPress={() => { haptic(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setOpen((o) => !o); }}
      >
        <SectionHeader title={title} subtitle={subtitle} icon={icon}
          right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{right}<Chevron size={18} color={palette.textSecondary} /></View>} />
      </Pressable>
      {open ? <FadeView>{children}</FadeView> : null}
    </View>
  );
}
