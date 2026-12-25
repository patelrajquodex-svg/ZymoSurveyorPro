/** Real state of this build. Replace with a health call once the backend exists. */
export const SERVICES = [
  { name: 'Backend API', ok: false, status: 'Not connected', lines: ['No backend is connected to this portal yet.'] },
  { name: 'Database', ok: false, status: 'Not connected', lines: ['Changes are saved in this browser only.'] },
  { name: 'Uploads storage', ok: false, status: 'Browser only', lines: ['Uploaded images stay in this browser.'] },
  { name: 'Firebase push', ok: false, status: 'Not connected', lines: ['Push notifications are recorded, not delivered.'] },
];
