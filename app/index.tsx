import { Redirect } from 'expo-router';

/**
 * The address every launch starts from. Tabs live at /world, /discover and /me, so without this the
 * app opens on "Unmatched Route". WORLD is the entry point; the tab layout sends a first-time child
 * on to the welcome screen.
 */
export default function Index() {
  return <Redirect href="/world" />;
}
