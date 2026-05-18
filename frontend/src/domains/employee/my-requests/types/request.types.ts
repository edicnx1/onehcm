export interface Request {
  id: string;
  type: string;
  period?: string;
  status: 'pending' | 'approved' | 'rejected' | 'in_progress';
  dateRequest: string;
  motif: string;
}

export type RequestCategory = 
  | 'CONGES'
  | 'REMUNERATION'
  | 'ADMINISTRATIVE'
  | 'SANTE'
  | 'AUTRES';
