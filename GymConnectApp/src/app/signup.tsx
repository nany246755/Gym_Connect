import { router } from 'expo-router';
import { Keyboard } from 'react-native';
import { AuthScreen, AuthField, AuthButton, AuthDivider, AuthMessage } from '@/components/auth-screen';
import { useSignupViewModel } from '@/features/auth/useSignupViewModel';

export default function SignupScreen() {
  const vm = useSignupViewModel();
  const submit = () => { Keyboard.dismiss(); void vm.submit(); };
  return <AuthScreen heading="Create your" highlight="account." subtitle="Join Gym Connect and start training smarter today."
    onBack={vm.busy ? undefined : () => router.replace('/login')}>
      <AuthField label="Full Name" icon="person-outline" value={vm.name} onChangeText={vm.setName}
        autoCapitalize="words" autoComplete="name" maxLength={50} editable={!vm.busy}/>
      <AuthField label="Email" icon="mail-outline" value={vm.email} onChangeText={vm.setEmail}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" editable={!vm.busy}/>
      <AuthField label="Password" icon="lock-closed-outline" password value={vm.password} onChangeText={vm.setPassword}
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" editable={!vm.busy}/>
      <AuthField label="Confirm Password" icon="lock-closed-outline" password value={vm.confirmation} onChangeText={vm.setConfirmation}
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" returnKeyType="go" onSubmitEditing={submit} editable={!vm.busy}/>
      <AuthMessage error={vm.message}/>
      <AuthButton title="Sign Up" busy={vm.busy} onPress={submit}/>
      <AuthDivider text="Already have an account?"/>
      <AuthButton title="Log In" secondary busy={vm.busy} onPress={()=>router.replace('/login')}/>
  </AuthScreen>;
}
