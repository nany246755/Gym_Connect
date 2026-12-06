import type { Colors } from '@/constants/theme';
import type { EquipmentStatus } from '@/types/equipment';

export function equipmentStatusColors(theme: typeof Colors.light | typeof Colors.dark, status: EquipmentStatus) {
  const colors = {
    Available: {
      foreground: theme.success,
      background: theme.successSoft
    },
    Occupied: {
      foreground: theme.danger,
      background: theme.dangerSoft
    },
    AvailableSoon: {
      foreground: theme.accentText,
      background: theme.accentSoft
    },
    Maintenance: {
      foreground: theme.textSecondary,
      background: theme.backgroundSelected
    },
  };
  return colors[status];
}

// The sport screen uses brand-coloured borders and dots on neutral cards.
export function sportEquipmentStatusColors(theme: typeof Colors.light | typeof Colors.dark, status: EquipmentStatus) {
  return {
    Available: { foreground: theme.sportEquipmentAvailable, badge: theme.sportLime, badgeText: theme.sportOnLime },
    Occupied: { foreground: theme.sportEquipmentOccupied, badge: theme.sportOccupiedBackground, badgeText: theme.sportEquipmentOccupied === theme.sportRed ? theme.sportText : theme.sportEquipmentOccupied },
    AvailableSoon: { foreground: theme.sportEquipmentSoon, badge: theme.sportTeal, badgeText: theme.sportOnLime },
    Maintenance: { foreground: theme.sportEquipmentMaintenance, badge: theme.sportMaintenanceBackground, badgeText: theme.sportText },
  }[status];
}
