export type HolidayType = 'company' | 'optional' | 'regional';
export type HolidayApplicability = 'all' | 'locations';
export type HolidayStatus = 'active' | 'inactive';

export interface HolidayLocation { id: string; name: string; city: string; status: HolidayStatus; }
export interface Holiday {
  id: string; name: string; date: string; type: HolidayType; appliesTo: HolidayApplicability;
  locationIds: string[]; locations: HolidayLocation[]; isPaid: boolean; description: string;
  color: string; status: HolidayStatus; createdBy: { id: string; name: string | null };
  createdAt: string; updatedAt: string; dayOfWeek?: string;
}
export interface HolidayPayload {
  name: string; date: string; type: HolidayType; appliesTo: HolidayApplicability;
  locationIds: string[]; isPaid: boolean; description?: string; color?: string; status?: HolidayStatus;
}
export interface HolidayMeta {
  types: Array<{ value: HolidayType; label: string }>; locations: HolidayLocation[];
  defaults: { type: HolidayType; appliesTo: HolidayApplicability; isPaid: boolean; status: HolidayStatus };
}
export interface HolidaySummary {
  year: number; totalHolidays: number; upcomingHolidays: number; officeLocations: number;
  nextHoliday: (Pick<Holiday, 'id' | 'name' | 'date' | 'type' | 'appliesTo' | 'locationIds' | 'locations' | 'isPaid'> & { daysUntil: number }) | null;
}
export interface HolidayFilters {
  month: string; locationId: string; type: HolidayType | ''; status: HolidayStatus | ''; search: string;
  page: number; limit: number; sort: 'date' | 'name' | 'createdAt'; order: 'asc' | 'desc';
}
export interface HolidayPage { holidays: Holiday[]; pagination: { page: number; limit: number; total: number; totalPages: number }; }
