export interface SuperAdminAccount {
  id: string;
  email: string;
  first: string;
  last: string;
  createdAt: string;
}

// Until the portal has a backend, Super Admin accounts are listed here.
export const SUPER_ADMINS: SuperAdminAccount[] = [
  { id: 'SD-00001', email: 'iamsuperadmin@zymo.com', first: 'Jose', last: 'Mourinho', createdAt: '2026-10-15T23:15:05' },
  { id: 'SD-00002', email: 'patelraj.arch@gmail.com', first: 'Super', last: 'Admin', createdAt: '2026-12-25T13:26:00' },
];

export const findSuperAdmin = (username: string): SuperAdminAccount | undefined => {
  const email = username.trim().toLowerCase();
  return SUPER_ADMINS.find((account) => account.email === email);
};
