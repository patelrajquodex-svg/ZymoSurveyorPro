import type { ListRow } from './shops';

// Invented shops for the sample batch, so the comparison can be tried without the real list.
const row = (id: string, name: string, type: string, address: string, pin: string, phone: string, website: string, lat: number, lng: number, reviews: number, hours: 0 | 1, repeat = 0): ListRow =>
  [`sample-${id}`, name, type, 0, address, pin, phone, website, lat, lng, 0, reviews, reviews ? 4.3 : 0, hours, repeat];

export const SAMPLE_SHOPS: ListRow[] = [
  row('1', 'Sample Suraj Hardware', 'Hardware store', 'Shop No 4, Sample Plaza, Test Road, Vasai West, Maharashtra 401202', '401202', '9000000101', '', 19.3661, 72.8156, 42, 1, 900001),
  row('2', 'Sample Neelkamal Electric Stores', 'Electrical supply store', 'Shop No 11, Demo Market, Station Road, Vasai West, Maharashtra 401202', '401202', '9000000102', 'https://neelkamal.example.com', 19.3672, 72.8171, 18, 1),
  row('3', 'Sample Omkar Paints', 'Paint store', 'Gala 2, Trial Estate, Link Road, Vasai East, Maharashtra 401208', '401208', '9000000103', '', 19.3921, 72.8402, 6, 0),
  row('4', 'Sample Riddhi Lights', 'Lighting store', 'Shop 7, Example Arcade, Ambadi Road, Vasai West, Maharashtra 401202', '401202', '', 'https://riddhi-lights.example.com/vasai', 19.3702, 72.8209, 0, 0),
  row('5', 'Sample Balaji Plywood', 'Plywood supplier', 'Plot 18, Specimen Compound, Waliv Road, Vasai East, Maharashtra 401208', '401208', '9000000105', '', 19.4012, 72.8498, 3, 1),
  row('6', 'Hardware Store', 'Hardware store', '9RXV+4Q, Vasai East, Maharashtra 401208', '401208', '', '', 19.3978, 72.8455, 0, 0),
  row('7', 'Sample Suraj Hardware and Paints', 'Hardware store', 'Sample Plaza, Test Road, Vasai West, Maharashtra 401202', '401202', '9000000101', '', 19.3662, 72.8157, 1, 0, 900001),
];
