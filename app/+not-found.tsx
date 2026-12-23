import { Text, View } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { Home } from 'lucide-react-native';
import { space, type } from '@/theme';
import { Button, Card, Screen } from '@/components/ui';

/** Shown for a wrong or old link, on the website and in the app. */
export default function NotFound() {
  const path = usePathname();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Page not found' }} />
      <Card style={{ gap: space.md, alignItems: 'center' }}>
        <Text style={[type.heading, { textAlign: 'center' }]}>Page not found</Text>
        <Text style={[type.bodySecondary, { textAlign: 'center' }]}>This link may be old or mistyped. Everything in the Codex is reachable from Home.</Text>
        <Text style={[type.caption, { textAlign: 'center' }]} selectable>{path}</Text>
        <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
          <Button label="Go to Home" icon={Home} onPress={() => router.replace('/')} />
        </View>
      </Card>
    </Screen>
  );
}
