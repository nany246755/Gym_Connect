import { useRef, useState } from 'react';
import { registerMember } from '@/services/auth-service';
import { validateRegistration, authError } from '@/logic/auth-form';
export function useSignupViewModel() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const submit = async () => {
    if (lock.current) return;
    const problem = validateRegistration(name, email, password, confirmation);
    if (problem) { setMessage(problem); return; }
    lock.current = true; setBusy(true); setMessage('');
    try { await registerMember(name, email, password); }
    catch (error) { setMessage(authError(error, 'signup')); }
    finally { lock.current = false; setBusy(false); }
  };
  return { name, setName, email, setEmail, password, setPassword, confirmation, setConfirmation, busy, message, submit };
}
