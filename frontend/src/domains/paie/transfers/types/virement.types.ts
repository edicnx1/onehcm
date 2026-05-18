export interface VirementBatch {
  id: number;
  period_id: number;
  period_label: string;
  bank_code: string;
  file_format: string;
  total_amount: number;
  item_count: number;
  status: string;
  transmitted_at: string | null;
  has_file: boolean;
}
