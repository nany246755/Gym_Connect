import type { BranchWithStatus } from '@/types/branch';
import type { Coordinates } from '@/logic/branch-distance';
export type BranchMapProps = {
  branches: BranchWithStatus[];
  selectedId: string | null;
  location: Coordinates | null;
  onSelect: (id: string) => void;
};
