import { Linking, Pressable, Text } from 'react-native';
import { MessagesSquare } from 'lucide-react-native';
import { palette, space, type } from '@/theme';

/** The Frozen Codex community server. A public invite: opening it shares nothing from the app. */
export const DISCORD_URL = 'https://discord.gg/U7rW5YzNnA';
export const openDiscord = () => { Linking.openURL(DISCORD_URL).catch(() => undefined); };

/** A small "ask the community" line for pages where players may have questions. */
export function DiscordLink({ label = 'Questions? Ask the community on Discord' }: { label?: string }) {
  return (
    <Pressable onPress={openDiscord} accessibilityRole="link" accessibilityLabel={label} hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.lg, alignSelf: 'flex-start' }}>
      <MessagesSquare size={14} color={palette.cyan} />
      <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}
