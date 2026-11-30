/** Single place to edit business details and booking rules. */
export const SALON = {
  name: 'Bella Beauty Salon',
  phone: '+1 (555) 123 4567',
  email: 'hello@bellasalon.com',
  address: '123 Beauty St, Toronto, ON',
};

export const BOOKING = {
  open: '09:00',      // first slot
  close: '19:00',     // salon closes (last slot ends here)
  slotMinutes: 30,
  leadMinutes: 60,    // earliest bookable time today = now + lead
  maxDaysAhead: 90,
  closedWeekdays: [], // 0 = Sunday … 6 = Saturday
};
