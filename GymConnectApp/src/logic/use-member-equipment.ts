
import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import { MUSCLE_LABEL } from '@/logic/equipment';
import { watchBranchName } from '@/services/branch-service';
import { watchEquipment } from '@/services/equipment-service';
import type { Equipment } from '@/types/equipment';

// Represents one gym zone and its equipment.
export type EquipmentZone = {
  name: string;
  items: Equipment[];
};

// Preferred zone order in the Equipment Availability screen.
const ZONE_ORDER = [
  'Strength',
  'Cardio',
  'Free weights',
];

// Filters are a temporary convenience, not shared inventory or a persisted preference.
// Scope them to the signed-in member and branch so another account cannot inherit them.
type EquipmentFilters = {
  key: string;
  selectedZone: string;
  searchQuery: string;
};

let savedFilters: EquipmentFilters | null = null;

function getInitialFilters(key: string): EquipmentFilters {
  return savedFilters?.key === key
    ? savedFilters
    : { key, selectedZone: 'All', searchQuery: '' };
}

type EquipmentLoad = {
  key: string;
  equipment: Equipment[];
  branchName: string;
  branchReady: boolean;
  equipmentReady: boolean;
  branchError: string | null;
  equipmentError: string | null;
};

function initialLoad(key: string, hasBranch: boolean): EquipmentLoad {
  return {
    key, equipment: [], branchName: '',
    branchReady: !hasBranch, equipmentReady: !hasBranch,
    branchError: null, equipmentError: null,
  };
}

export function useMemberEquipment(branchId: string | null, memberId: string) {
  const filterKey = JSON.stringify([memberId, branchId]);
  const [reload, setReload] = useState(0);
  const loadKey = JSON.stringify([memberId, branchId, reload]);
  const [load, setLoad] = useState(() => initialLoad(loadKey, !!branchId));
  const retry = useCallback(() => setReload(n => n + 1), []);
  // Show fresh loading state on retry, branch changes, and account changes.
  const current = load.key === loadKey ? load : initialLoad(loadKey, !!branchId);
  const { equipment, branchName } = current;
  const error = current.branchError ?? current.equipmentError;
  const loading = !error && (!current.branchReady || !current.equipmentReady);

  const [filters, setFilters] = useState(() => getInitialFilters(filterKey));
  const currentFilters = filters.key === filterKey ? filters : getInitialFilters(filterKey);
  const { searchQuery, selectedZone } = currentFilters;

  const setSearchQuery = useCallback((value: string) => {
    const next = { ...getInitialFilters(filterKey), searchQuery: value };
    if (branchId) savedFilters = next;
    setFilters(next);
  }, [filterKey, branchId]);

  const setSelectedZone = useCallback((value: string) => {
    const next = { ...getInitialFilters(filterKey), selectedZone: value };
    if (branchId) savedFilters = next;
    setFilters(next);
  }, [filterKey, branchId]);

  // Both listeners must resolve before presenting the inventory as loaded.
  // Stop listening on blur, branch changes, retry, or account changes.
  useFocusEffect(useCallback(() => {
    let active = true;
    const stops: (() => void)[] = [];
    setLoad(initialLoad(loadKey, !!branchId));
    if (!branchId) return () => { active = false; };

    const update = (patch: Partial<EquipmentLoad>) => {
      if (active) setLoad(previous => previous.key === loadKey
        ? { ...previous, ...patch } : previous);
    };
    const branchFailed = () => update({
      branchReady: true, branchName: '',
      branchError: 'Could not load the selected gym branch. Please retry.',
    });
    const equipmentFailed = () => update({
      equipmentReady: true, equipment: [],
      equipmentError: 'Could not load branch equipment. Please retry.',
    });

    try {
      stops.push(watchBranchName(branchId, name => update({
        branchName: name ?? '', branchReady: true,
        branchError: name ? null : 'The selected gym branch could not be found.',
      }), branchFailed));
    } catch { branchFailed(); }

    try {
      stops.push(watchEquipment(branchId, items => update({
        equipment: items, equipmentReady: true, equipmentError: null,
      }), equipmentFailed));
    } catch { equipmentFailed(); }

    return () => {
      active = false;
      stops.forEach(stop => stop());
    };
  }, [branchId, loadKey]));

  // Group equipment by zone.
  const equipmentZones = useMemo<EquipmentZone[]>(() => {
    const groups = new Map<string, Equipment[]>();

    for (const item of equipment) {
      const existing = groups.get(item.zone);

      if (existing) {
        existing.push(item);
      } else {
        groups.set(item.zone, [item]);
      }
    }

    return Array.from(groups, ([name, items]) => ({
      name,
      items,
    }));
  }, [equipment]);

  // Generate category filters using existing equipment zones.
  const availableZones = useMemo(() => {
    const names = equipmentZones.map(
      (zone) => zone.name
    );

    return names.sort((a, b) => {
      const indexA = ZONE_ORDER.indexOf(a);
      const indexB = ZONE_ORDER.indexOf(b);

      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB;
      }

      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;

      return a.localeCompare(b);
    });
  }, [equipmentZones]);

  // Ensure the selected zone exists in this branch.
  const activeZone =
    selectedZone === 'All' ||
      availableZones.includes(selectedZone)
      ? selectedZone
      : 'All';

  // Apply search and category filters together.
  const filteredZones = useMemo<EquipmentZone[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    return equipmentZones
      .filter(
        (zone) =>
          activeZone === 'All' ||
          zone.name === activeZone
      )
      .map((zone) => ({
        name: zone.name,
        items: zone.items.filter((item) => {
          if (!query) return true;

          const searchableText = [
            item.name,
            item.station,
            item.zone,
            MUSCLE_LABEL[item.muscleGroup],
          ]
            .join(' ')
            .toLowerCase();

          return searchableText.includes(query);
        }),
      }))
      .filter((zone) => zone.items.length > 0);
  }, [equipmentZones, activeZone, searchQuery]);

  // Count equipment matching both filters.
  const visibleEquipmentCount = filteredZones.reduce(
    (total, zone) => total + zone.items.length,
    0
  );

  return {
    equipment,
    equipmentZones,
    filteredZones,
    availableZones,
    selectedZone: activeZone,
    setSelectedZone,
    searchQuery,
    setSearchQuery,
    visibleEquipmentCount,
    branchName,
    loading,
    error,
    retry,
  };
}
