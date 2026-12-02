import type { BranchActivity } from '@/types/branch-activity';
// A real activity feed is not implemented yet. Do not present fictional activity as live.
export async function getBranchActivity(_branchId:string):Promise<BranchActivity[]>{return [];}
