import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const HealthStatusPage: React.FC = () => {
  const services = [
    { name: 'Backend API', status: 'Healthy', latency: '42 ms' },
    { name: 'MongoDB Cluster', status: 'Healthy', latency: '18 ms' },
    { name: 'Uploads Storage', status: 'Healthy', latency: '65 ms' },
    { name: 'Firebase Push', status: 'Healthy', latency: '91 ms' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Health Status</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Deployed versions and live infrastructure checks
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Android App Version</p>
          <p className="font-mono text-headline-md font-bold mt-1">3.44-staging</p>
        </div>
        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Portal Build</p>
          <p className="font-mono text-headline-md font-bold mt-1">96b9935</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {services.map((s) => (
          <div
            key={s.name}
            className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold">{s.name}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-light-primary-container text-light-on-primary-container font-semibold">
                {s.status}
              </span>
            </div>
            <p className="font-mono text-body-sm text-light-on-surface-muted mt-2">Latency: {s.latency}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const WorkTypesPage: React.FC = () => {
  const { workTypes, addWorkType } = useApp();
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">Work &amp; Shop Types</h1>
          <p className="text-body-sm text-light-on-surface-muted mt-0.5">
            Global operational work categories for surveys
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          + Add Work Type
        </button>
      </div>

      <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline">
        {workTypes.map((w) => (
          <div key={w.id} className="px-4 py-3 flex items-center justify-between text-body-sm">
            <span className="font-medium">{w.name}</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-light-primary-container text-light-on-primary-container font-semibold">
              Active
            </span>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              addWorkType(name.trim());
              setName('');
              setOpen(false);
            }}
            className="w-full max-w-sm rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-headline text-title-lg font-bold">Add Work Type</h3>
            <input
              type="text"
              required
              placeholder="Work type name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border-light-outline-strong bg-light-surface-subtle px-3 py-2 text-body-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-1.5 rounded border text-label-md">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const RegionsPage: React.FC = () => {
  const { regions, addRegion } = useApp();
  const [name, setName] = useState('');
  const [parent, setParent] = useState('Mumbai');
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">Regions</h1>
          <p className="text-body-sm text-light-on-surface-muted mt-0.5">
            Operational zones and city regions
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          + Add Region
        </button>
      </div>

      <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline">
        {regions.map((r) => (
          <div key={r.id} className="px-4 py-3 flex items-center justify-between text-body-sm">
            <div>
              <span className="font-medium">{r.name}</span>
              {r.parent && <span className="text-light-on-surface-muted ml-2">({r.parent})</span>}
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] bg-light-primary-container text-light-on-primary-container font-semibold">
              Active
            </span>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              addRegion(name.trim(), parent.trim());
              setName('');
              setOpen(false);
            }}
            className="w-full max-w-sm rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-headline text-title-lg font-bold">Add Region</h3>
            <input
              type="text"
              required
              placeholder="Region name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border-light-outline-strong bg-light-surface-subtle px-3 py-2 text-body-sm"
            />
            <input
              type="text"
              placeholder="Parent city"
              value={parent}
              onChange={(e) => setParent(e.target.value)}
              className="w-full rounded border-light-outline-strong bg-light-surface-subtle px-3 py-2 text-body-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-1.5 rounded border text-label-md">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdvancedFilterCenterPage: React.FC = () => {
  const presets = [
    { name: 'Survey Status', desc: 'Filter pending, approved, rejected, and duplicate records', status: 'Active' },
    { name: 'Work Type & Tags', desc: 'Filter surveys by trade category or custom tags', status: 'Active' },
    { name: 'Region & Zone', desc: 'Filter by Mumbai, Thane, and operational sub-regions', status: 'Active' },
    { name: 'Date Range', desc: 'Filter submissions and batch completions by date window', status: 'Active' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Advanced Filter Center</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Configured global filter presets available across Operations &amp; Reports
        </p>
      </div>
      <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline">
        {presets.map((p) => (
          <div key={p.name} className="p-4 flex items-center justify-between text-body-sm">
            <div>
              <p className="font-semibold">{p.name}</p>
              <p className="text-light-on-surface-muted">{p.desc}</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-light-primary-container text-light-on-primary-container font-semibold">
              {p.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AuditLogsPage: React.FC = () => {
  const logs = [
    { time: '10/28/2026 10:33 AM', actor: 'Jose Mourinho', action: 'Updated Ticket TK-MVRNFPGCXYUF', target: 'Support' },
    { time: '10/25/2026 02:53 AM', actor: 'Gabriel Martin', action: 'Completed Batch BT-ZOFBSLWOURTT184', target: 'Batches' },
    { time: '10/21/2026 11:15 AM', actor: 'Harry Williams', action: 'Approved Survey SV-88410', target: 'Surveys' },
  ];

  return (
    <div className="space-y-5">
      <h1 className="font-headline text-headline-lg font-bold">Audit Logs</h1>
      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Module</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {logs.map((l, i) => (
              <tr key={i}>
                <td className="px-4 py-3 font-mono">{l.time}</td>
                <td className="px-4 py-3 font-medium">{l.actor}</td>
                <td className="px-4 py-3">{l.action}</td>
                <td className="px-4 py-3">{l.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LoginHistoryPage: React.FC = () => {
  const sessions = [
    { user: 'zymosuperadmin@zymo.com', role: 'Super Admin', id: 'SA-00001', ip: '103.21.14.88', time: '10/28/2026 09:05 AM', status: 'Active' },
    { user: 'iamadmin@zymo.com', role: 'Admin', id: 'AD-00001', ip: '103.21.14.92', time: '10/28/2026 08:40 AM', status: 'Success' },
    { user: 'iamvalidator@zymo.com', role: 'Validator', id: 'VD-00002', ip: '49.36.120.11', time: '10/27/2026 06:12 PM', status: 'Success' },
  ];

  return (
    <div className="space-y-5">
      <h1 className="font-headline text-headline-lg font-bold">Login History</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Active Sessions</p>
          <p className="font-display text-headline-lg font-bold mt-1">1</p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Successful Logins</p>
          <p className="font-display text-headline-lg font-bold mt-1">123</p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Failed Attempts</p>
          <p className="font-display text-headline-lg font-bold mt-1">8</p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Total Events</p>
          <p className="font-display text-headline-lg font-bold mt-1">131</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Zymo ID</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {sessions.map((s, i) => (
              <tr key={i}>
                <td className="px-4 py-3 font-medium">{s.user}</td>
                <td className="px-4 py-3">{s.role}</td>
                <td className="px-4 py-3 font-mono">{s.id}</td>
                <td className="px-4 py-3 font-mono">{s.ip}</td>
                <td className="px-4 py-3">{s.time}</td>
                <td className="px-4 py-3">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const MaintenanceModePage: React.FC = () => {
  const { maintenanceMode, maintenanceMessage, setMaintenance } = useApp();
  const [msg, setMsg] = useState(maintenanceMessage);

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Maintenance Mode</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Temporarily pause mobile app &amp; portal access during deployments
        </p>
      </div>
      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4 text-body-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-title-md">Maintenance Banner</p>
            <p className="text-light-on-surface-muted">
              Current state: <strong>{maintenanceMode ? 'ACTIVE' : 'INACTIVE'}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMaintenance(!maintenanceMode, msg)}
            className={`px-4 py-2 rounded font-semibold text-label-md ${
              maintenanceMode ? 'bg-danger-red text-white' : 'bg-brand-green text-light-on-primary'
            }`}
          >
            {maintenanceMode ? 'Disable Maintenance' : 'Enable Maintenance'}
          </button>
        </div>
        <div>
          <label className="block text-label-md mb-1">Maintenance Notice Message</label>
          <textarea
            rows={3}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
          />
        </div>
      </div>
    </div>
  );
};

export const RestrictedAccessPage: React.FC = () => {
  const { people, updatePerson } = useApp();
  const restrictedUsers = people.filter((p) => p.restricted);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Restricted Access</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Manage users with temporary admin panel or mobile app restrictions
        </p>
      </div>
      <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5">
        {restrictedUsers.length === 0 ? (
          <p className="text-body-sm text-light-on-surface-muted">
            No users are currently restricted. You can restrict a user from their People → Details page.
          </p>
        ) : (
          <div className="divide-y divide-light-outline dark:divide-dark-outline">
            {restrictedUsers.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between text-body-sm">
                <div>
                  <p className="font-semibold">
                    {u.firstName} {u.lastName} ({u.role})
                  </p>
                  <p className="text-light-on-surface-muted">{u.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => updatePerson(u.id, { restricted: false })}
                  className="px-3 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-sm"
                >
                  Release Access
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
