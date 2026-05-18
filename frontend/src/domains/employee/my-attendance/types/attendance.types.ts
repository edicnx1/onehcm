export interface AttendanceSummary {
  workedHours: number;
  theoreticalHours: number;
  overtimeHours: number;
  attendancePercentage: number;
  hasAssiduity: boolean;
  status: 'Validé' | 'En attente' | 'Erreur';
}

export interface AttendanceDay {
  day: number;
  month: string;
  year: number;
  type: 'regular' | 'supp' | 'anomalie' | 'off';
  entryTime?: string;
  exitTime?: string;
  breakTime?: string;
  workedHours?: string;
  impact?: string;
}

export interface MonthlyAttendance {
  month: string;
  year: number;
  summary: AttendanceSummary;
  days: AttendanceDay[];
}
