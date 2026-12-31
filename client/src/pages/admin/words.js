// Words added for the newer admin tools
export const words = {
  en: {
    search: 'Search by name', askDeleteTrip: 'Delete this trip for good? Students on it will lose this time:', schedule: 'Schedule', saveSchedule: 'Save schedule', copyMonday: 'Use Monday for Tuesday to Friday',
    noRide: 'No ride', saved: 'Saved', editTrip: 'Edit time, driver or van', noTiming: 'No time given yet. Add or edit a trip on the Trips page.',
    tripFull: 'The van is full on one of these days.', hasTrip: 'This student already has another time. Change it from Students, then Schedule.',
  },
  ur: {
    search: 'نام سے تلاش کریں', askDeleteTrip: 'یہ ٹرپ ہمیشہ کے لیے حذف کریں؟ ان طلبہ کا یہ وقت ختم ہو جائے گا:', schedule: 'شیڈول', saveSchedule: 'شیڈول محفوظ کریں', copyMonday: 'پیر والا وقت منگل سے جمعہ تک لگائیں',
    noRide: 'سواری نہیں', saved: 'محفوظ ہو گیا', editTrip: 'وقت، ڈرائیور یا وین بدلیں', noTiming: 'ابھی کوئی وقت نہیں دیا گیا۔ ٹرپس والے صفحے پر ٹرپ بنائیں۔',
    tripFull: 'ان میں سے کسی دن وین بھری ہوئی ہے۔', hasTrip: 'اس طالب علم کا پہلے سے ایک اور وقت ہے۔ طلبہ میں جا کر شیڈول سے بدلیں۔',
  },
};

// Sorts A to Z by whatever name the item has
export const byName = (get) => (a, b) => (get(a) ?? '').localeCompare(get(b) ?? '');
