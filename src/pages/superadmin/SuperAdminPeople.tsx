import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { PersonRecord } from '../../data/mockData';

export const PeopleListPage: React.FC<{ roleType: 'Admin' | 'Validator' | 'Surveyor' }> = ({
  roleType,
}) => {
  const { people, updatePerson, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [upiModalUser, setUpiModalUser] = useState<PersonRecord | null>(null);

  const filtered = people.filter(
    (p) =>
      p.role === roleType &&
      (!search.trim() ||
        `${p.firstName} ${p.lastName} ${p.email} ${p.zymoId}`
          .toLowerCase()
          .includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">{roleType}s</h1>
          <p className="text-body-sm text-light-on-surface-muted mt-0.5">
            Manage {roleType.toLowerCase()} accounts, status, and verification
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${roleType.toLowerCase()}s...`}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-body-sm"
          />
          <button
            type="button"
            onClick={() => showToast(`Exported ${roleType.toLowerCase()}s CSV`)}
            className="px-3.5 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
          >
            Export
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Zymo ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">UPI ID</th>
              <th className="px-4 py-3">UPI Status</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono font-semibold">{p.zymoId}</td>
                <td className="px-4 py-3 font-medium">
                  {p.firstName} {p.lastName}
                </td>
                <td className="px-4 py-3">{p.email}</td>
                <td className="px-4 py-3 font-mono">{p.upiId || 'N/A'}</td>
                <td className="px-4 py-3">
                  {p.upiStatus ? (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        p.upiStatus === 'APPROVED'
                          ? 'bg-light-primary-container text-light-on-primary-container'
                          : p.upiStatus === 'REJECTED'
                          ? 'bg-light-danger-container text-light-on-danger-container'
                          : 'bg-light-warning-container text-light-on-warning-container'
                      }`}
                    >
                      {p.upiStatus}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      p.status === 'Active'
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'bg-light-danger-container text-light-on-danger-container'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 flex items-center gap-2">
                  <Link
                    to={`/super-admin/person/${p.id}`}
                    className="px-2.5 py-1 rounded border border-light-outline-strong text-label-sm hover:bg-light-surface-muted"
                  >
                    View
                  </Link>
                  {p.upiId && (
                    <button
                      type="button"
                      onClick={() => setUpiModalUser(p)}
                      className="px-2.5 py-1 rounded bg-brand-green text-light-on-primary font-semibold text-label-sm"
                    >
                      Review UPI
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirm Action / Review UPI Modal (from Zymo-SuperAdmin.mp4!) */}
      {upiModalUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold">Confirm Action</h3>
              <button type="button" onClick={() => setUpiModalUser(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-body-sm">
              Would you like to approve or reject UPI validation for{' '}
              <span className="font-semibold">
                {upiModalUser.firstName} {upiModalUser.lastName}
              </span>{' '}
              (<span className="font-mono">{upiModalUser.upiId}</span>)?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  updatePerson(upiModalUser.id, { upiStatus: 'REJECTED' });
                  setUpiModalUser(null);
                }}
                className="px-4 py-2 rounded bg-danger-red text-white font-semibold text-label-lg"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  updatePerson(upiModalUser.id, { upiStatus: 'APPROVED' });
                  setUpiModalUser(null);
                }}
                className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PersonDetailsPage: React.FC = () => {
  const { personId } = useParams();
  const { people, updatePerson, showToast } = useApp();
  const person = people.find((p) => p.id === personId) || people[0];

  const [firstName, setFirstName] = useState(person?.firstName || '');
  const [lastName, setLastName] = useState(person?.lastName || '');
  const [phone, setPhone] = useState(person?.phone || '');
  const [status, setStatus] = useState<'Active' | 'Inactive'>(person?.status || 'Active');

  if (!person) return <div className="p-8 text-center">User not found.</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-headline-lg font-bold">{person.role} Details</h1>
        <Link
          to={`/super-admin/${person.role.toLowerCase()}s`}
          className="px-3.5 py-1.5 rounded border border-light-outline-strong text-label-lg"
        >
          Back to list
        </Link>
      </div>

      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
          <div>
            <label className="block text-label-md mb-1">First Name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Email</label>
            <input
              type="email"
              value={person.email}
              disabled
              className="w-full rounded border-light-outline bg-light-surface-muted dark:bg-dark-surface-muted px-3 py-2 opacity-75"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Contact Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-4 text-body-sm">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                checked={status === 'Active'}
                onChange={() => setStatus('Active')}
              />
              <span>Active</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                checked={status === 'Inactive'}
                onChange={() => setStatus('Inactive')}
              />
              <span>Inactive</span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => showToast('Password reset link sent')}
              className="px-4 py-2 rounded bg-reward-plum text-white font-semibold text-label-md"
            >
              Change Password
            </button>
            <button
              type="button"
              onClick={() => updatePerson(person.id, { firstName, lastName, phone, status })}
              className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
            >
              Save profile changes
            </button>
          </div>
        </div>
      </div>

      {/* Temporary Access Restrictions (from Zymo-SuperAdmin.mp4) */}
      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-3">
        <h2 className="font-headline text-title-md font-bold">Temporary access restrictions</h2>
        <p className="text-body-sm text-light-on-surface-muted">
          These restrictions are separate from Active/Inactive. Blocked users can still open Support.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updatePerson(person.id, { restricted: !person.restricted })}
            className={`px-3.5 py-1.5 rounded text-label-md font-semibold ${
              person.restricted
                ? 'bg-danger-red text-white'
                : 'border border-light-outline-strong hover:bg-light-surface-muted'
            }`}
          >
            {person.restricted ? 'Release Admin Panel Access' : 'Restrict Admin Panel Access'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const RolePermissionsPage: React.FC = () => {
  const rows = [
    ['Full platform dashboard', 'Allowed', 'Blocked', 'Blocked', 'Super Admin sees platform-wide metrics, health, and reports.'],
    ['Own review dashboard', 'Allowed', 'Allowed', 'Allowed', 'Admin and Validator see their assigned review/reward summary.'],
    ['Manage admins', 'Allowed', 'Blocked', 'Blocked', 'Create, reset password, disable, activate, and view admins.'],
    ['Manage validators', 'Allowed', 'Blocked', 'Blocked', 'Create, reset password, disable, activate, and view validators.'],
    ['Manage surveyors', 'Allowed', 'Allowed', 'Blocked', 'View surveyors, verify UPI, and deactivate surveyors.'],
    ['First-level survey validation', 'Allowed', 'Allowed', 'Allowed', 'Validator approves/rejects submitted survey records.'],
    ['Final admin review', 'Allowed', 'Allowed', 'Blocked', 'Admin approves/rejects records after validator stage.'],
    ['Duplicate decisions', 'Allowed', 'Allowed', 'Blocked', 'Admin/Super Admin decide not duplicate, duplicate confirmed, or needs recheck.'],
    ['Batch completion', 'Allowed', 'Allowed', 'Blocked', 'Admin/Super Admin complete final review batches.'],
    ['Work detail correction', 'Allowed', 'Allowed', 'Allowed', 'Limited correction for region/work type during review.'],
    ['Stories and announcements', 'Allowed', 'Blocked', 'Blocked', 'Controls app stories, announcements, and global push.'],
    ['Reward settings', 'Allowed', 'Blocked', 'Blocked', 'Only Super Admin changes reward conversion and limits.'],
    ['Own rewards/redeem', 'Allowed', 'Allowed', 'Allowed', 'Admin and Validator can view own rewards and request redeem.'],
    ['Manual payout controls', 'Allowed', 'Blocked', 'Blocked', 'Payment proof upload and payout processing stay with Super Admin.'],
    ['Re-evaluation approval', 'Allowed', 'Allowed', 'Blocked', 'One different reviewer per role; Super Admin resolves escalations.'],
    ['Regions and work types', 'Allowed', 'Blocked', 'Blocked', 'Global operational taxonomy.'],
    ['Audit logs and system health', 'Allowed', 'Blocked', 'Blocked', 'Security, health, and backend state are Super Admin only.'],
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Role Permissions</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Current role capability matrix for Super Admin, Admin, and Validator users.
        </p>
      </div>
      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Feature</th>
              <th className="px-4 py-3">Super Admin</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Validator</th>
              <th className="px-4 py-3">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {rows.map(([feat, sa, ad, vd, notes]) => (
              <tr key={feat}>
                <td className="px-4 py-2.5 font-semibold">{feat}</td>
                {[sa, ad, vd].map((perm, idx) => (
                  <td key={idx} className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        perm === 'Allowed'
                          ? 'bg-light-primary-container text-light-on-primary-container'
                          : 'bg-light-surface-muted text-light-on-surface-muted'
                      }`}
                    >
                      {perm}
                    </span>
                  </td>
                ))}
                <td className="px-4 py-2.5 text-light-on-surface-muted">{notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
