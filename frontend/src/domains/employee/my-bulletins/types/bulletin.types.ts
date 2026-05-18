export interface Bulletin {
  id: string;
  numero: string;
  dateEdition: string;
  period: string;
  fileUrl?: string;
}

export interface BulletinFilters {
  year: string;
  month: string;
}
