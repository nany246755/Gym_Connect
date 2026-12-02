import { useEffect, useState } from 'react';
import { observeIdentity, readRole, logout, type AppRole } from '@/services/auth-service';
import { getProfile } from '@/services/profile-service';
export function useAuthSession() {
  const [session, setSession] = useState<{ ready: boolean; uid: string | null; role: AppRole | null }>({ready:false,uid:null,role:null});
  useEffect(() => {
    let active = true; let generation = 0;
    const unsubscribe = observeIdentity(async uid => {
      const ticket = ++generation;
      if (!uid) { if (active) setSession({ready:true,uid:null,role:null}); return; }
      if (active) setSession({ready:false,uid:null,role:null});
      try {
        const role = await readRole(uid);
        if (role === 'member') await getProfile();
        if (active && ticket === generation) setSession({ready:true,uid,role});
      } catch {
        if (active && ticket === generation) { await logout().catch(() => {}); setSession({ready:true,uid:null,role:null}); }
      }
    });
    return () => {active=false; generation++; unsubscribe();};
  }, []);
  return session;
}
