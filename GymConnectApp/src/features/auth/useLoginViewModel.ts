import { useRef, useState } from 'react';
import { login, requestPasswordReset } from '@/services/auth-service';
import { validateLogin, validateEmail, authError } from '@/logic/auth-form';

export function useLoginViewModel() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const run = async (mode: 'login' | 'reset') => {
    if (lock.current) return;
    setMessage(''); setNotice('');
    const problem = mode === 'login' ? validateLogin(email, password) : validateEmail(email);
    if (problem) { setMessage(problem); return; }
    lock.current = true; setBusy(true);
    try {
      if (mode === 'login') await login(email, password, remember);
      else { await requestPasswordReset(email); setNotice('If an account exists, a reset link has been sent to your email.'); }
    } catch (error) { setMessage(authError(error, mode)); }
    finally { lock.current = false; setBusy(false); }
  };
  return { email, setEmail, password, setPassword, remember, setRemember, busy, message, notice,
    submit: () => run('login'), resetPassword: () => run('reset') };
}
