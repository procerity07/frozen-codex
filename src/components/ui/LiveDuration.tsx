import { Text, type TextProps } from 'react-native';
import { useNow } from '@/store/useNow';
import { formatDuration } from '@/lib/time';

/**
 * A countdown that ticks every second on its own, so only this bit of text redraws each second.
 * The screen around it can use a slow clock (see Home).
 */
export function LiveDuration({ until, prefix = '', suffix = '', ...rest }: { until: number; prefix?: string; suffix?: string } & TextProps) {
  const now = useNow(1000);
  return <Text {...rest}>{prefix}{formatDuration(until - now.getTime())}{suffix}</Text>;
}
