import { Redirect } from 'expo-router';

// Default entry point for authenticated gym members.
export default function MemberIndexScreen() {
  return <Redirect href="/member/dashboard" />;
}
