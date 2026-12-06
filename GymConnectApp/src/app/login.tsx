import { router } from 'expo-router';
import { Keyboard } from 'react-native';
import { AuthScreen, AuthField, AuthButton, AuthDivider, AuthOptions, AuthMessage } from '@/components/auth-screen';
import { useLoginViewModel } from '@/features/auth/useLoginViewModel';

export default function LoginScreen() {
  const vm = useLoginViewModel();
  const submit = () => { Keyboard.dismiss(); void vm.submit(); };
  return <AuthScreen heading="Welcome" highlight="back." subtitle="Log in to continue your fitness journey with Gym Connect."
    onBack={vm.busy ? undefined : () => router.replace('/welcome')}>
      <AuthField label="Email" icon="mail-outline" value={vm.email} onChangeText={vm.setEmail}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" editable={!vm.busy}/>
      <AuthField label="Password" icon="lock-closed-outline" password value={vm.password} onChangeText={vm.setPassword}
        autoCapitalize="none" autoCorrect={false} autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} editable={!vm.busy}/>
      <AuthOptions remember={vm.remember} onRemember={()=>vm.setRemember(v=>!v)} onReset={()=>{Keyboard.dismiss();void vm.resetPassword();}} busy={vm.busy}/>
      <AuthMessage error={vm.message} notice={vm.notice}/>
      <AuthButton title="Log In" busy={vm.busy} onPress={submit}/>
      <AuthDivider text="Don't have an account?"/>
      <AuthButton title="Create Account" secondary busy={vm.busy} onPress={()=>router.push('/signup')}/>
  </AuthScreen>;
}
