import { useState } from 'react';
import { login } from '@/services/auth-service';

export type LoginRole = 'member' | 'admin';

/** Phase 1 demonstration only; replace this with a real auth service in Phase 2. */
export function validateDemoLogin(email: string, password: string): string | null {
  if (!email.trim() || !password.trim()) return 'Please enter your email and password.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address.';
  return null;
}

/** ViewModel: owns the login form state and its validation. */
export function useLoginViewModel() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<LoginRole>('member');

  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const problem = validateDemoLogin(email, password);
    if (problem) return problem;
    if (busy) return null;
    setBusy(true);
    try { await login(email, password); return null; }
    catch (error) {
      const code = (error as {code?:string}).code;
      if (code === 'auth/network-request-failed') return 'Check your internet connection and try again.';
      return 'Unable to sign in. Check your credentials or contact your administrator.';
    } finally { setBusy(false); }
  };
  const validate = () => validateDemoLogin(email, password);
  return { email, setEmail, password, setPassword, showPassword, setShowPassword, role, setRole, validate, busy, submit };
}
