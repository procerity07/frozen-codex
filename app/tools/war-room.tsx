import { Redirect } from 'expo-router';

/** Battle guides now live on each battle event's page; alliance mail is in Profile → Alliance. */
export default function WarRoom() {
  return <Redirect href="/events" />;
}
