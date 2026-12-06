import { listEquipmentReports, resolveEquipmentReport, type EquipmentStatusReport } from '@/services/equipment-report-service';
import { logout } from '@/services/auth-service';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { countByStatus, filterEquipment, resetToAvailable, type StatusFilter } from '@/logic/equipment';
import { friendlyError } from '@/logic/errors';
import { getBranches } from '@/services/branch-service';
import { listEquipment, removeEquipment, saveEquipment } from '@/services/equipment-service';
import type { Branch } from '@/types/branch';
import type { Equipment } from '@/types/equipment';

// ViewModel for Admin Equipment Management — inventory (FR-10).
export function useEquipmentInventory() {
  const [reports,setReports]=useState<EquipmentStatusReport[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [items, setItems] = useState<Equipment[]>([]);
  const [status, setStatus] = useState<StatusFilter>('All');
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Loads the branch list; also used by "Try again" (retry clears the error first). State only
  // changes when the request finishes, so it can start from an effect without an extra render.
  const loadBranches = useCallback(() => {
    getBranches()
      .then((list) => {
        setBranches(list);
        setBranchId((current) => current ?? list[0]?.id ?? null);
      })
      .catch((e) => {
        setError(friendlyError(e, 'Could not load branches.'));
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  // Re-check the clock every minute so a machine crossing the stuck limit is flagged without a reload.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const reload = useCallback(async () => {
    if (!branchId) return;
    try {
      const [inventory,observations]=await Promise.all([listEquipment(branchId),listEquipmentReports()]);
      setItems(inventory);setReports(observations.filter(r=>r.branchId===branchId&&r.reviewStatus==='Pending'));
      setNow(new Date());
      setError(null);
    } catch (e) {
      setError(friendlyError(e, 'Could not load equipment.'));
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  // Reload on branch change and whenever the screen comes back into view (after add / edit).
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const run = async (action: () => Promise<void>, failure: string) => {
    try {
      await action();
      await reload();
    } catch (e) {
      setError(friendlyError(e, failure));
    }
  };

  return {
    data: {
      reports,
      branches,
      branch: branches.find((b) => b.id === branchId),
      items: filterEquipment(items, status, query, now),
      total: items.length,
      counts: countByStatus(items),
      status,
      query,
      now,
    },
    loading,
    error,
    // "Try again": the branch list first if that failed, otherwise this branch's equipment.
    retry: () => {
      setError(null);
      if (branches.length === 0) loadBranches();
      else void reload();
    },
    logout: () => { void logout().catch(() => setError('Could not sign out.')); },
    setBranch: (id: string) => {
      setBranchId(id);
      setStatus('All');
      setQuery('');
    },
    setStatus,
    setQuery,
    resolveReport: (id:string)=>run(()=>resolveEquipmentReport(id),'Could not resolve the report.'),
    reset: (item: Equipment) => run(() => saveEquipment(resetToAvailable(item)), 'Could not reset the status.'),
    remove: (item: Equipment) => run(() => removeEquipment(item.id), 'Could not remove the equipment.'),
  };
}
