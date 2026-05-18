export interface LeaveBalance {
  type: string;
  total: number;
  available: number;
  used: number;
  nextLeaveDate?: string;
  impactPaie: string;
}

export interface LeaveRequest {
  id: string;
  type: string;
  status: 'pending' | 'approved' | 'rejected';
  duration: number;
  startDate: string;
  endDate: string;
  impactPaie: string;
}

export interface MonthlyLeave {
  month: string;
  year: number;
  balances: LeaveBalance[];
  requests: LeaveRequest[];
}
