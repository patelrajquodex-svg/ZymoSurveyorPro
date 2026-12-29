import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SUPER_ADMINS } from '../auth/superAdmins';
import { Avatar, FileField, Icon, Modal } from '../components/ui';
import { findPerson, us, wallet } from '../data/model';
import { useApp, useUser } from '../store/AppContext';

const Rows: React.FC<{ rows: [string, React.ReactNode][] }> = ({ rows }) => (
  <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5" style={{ borderBottom: '1px solid var(--line)' }}><dt className="muted">{k}</dt><dd className="break-all text-right font-medium">{v || '-'}</dd></div>)}</dl>
);
const Card: React.FC<{ icon: string; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <section className="card p-5"><h2 className="mb-2 flex items-center gap-2 text-lg font-medium"><Icon name={icon} className="text-[var(--accent)]" />{title}</h2>{children}</section>
);

export const ProfilePage: React.FC = () => {
  const { db, setAvatar, toast } = useApp();
  const user = useUser();
  const [picking, setPicking] = useState(false);
  const [image, setImage] = useState('');
  const isSuper = user.role === 'super_admin';
  const me = findPerson(db, user.id);
  const created = me?.createdAt ?? SUPER_ADMINS.find((a) => a.id === user.id)?.createdAt ?? '';
  const last = me?.lastLogin || db.logins.find((l) => l.ok && l.userId === user.id)?.at || '';
  const points = wallet(db, user.id).points;
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <p className="eyebrow">Account</p>
      <h1 className="title">My Profile</h1>
      <p className="sub mb-4">View your account identity, role, reward details, and quick actions.</p>
      <div className="card mb-4 flex flex-wrap items-center gap-5 p-5">
        <Avatar initials={user.initials} image={user.avatar} className="h-20 w-20 rounded-full text-2xl" />
        <div className="flex-1"><p className="eyebrow">{user.roleLabel}</p><p className="text-xl font-semibold">{user.name}</p><p className="muted break-all">{user.email}</p><p className="muted text-sm">Use JPG or PNG for your account avatar.</p></div>
        <div className="flex flex-col items-end gap-2">
          <span className="badge b-soft">Active</span>
          <div className="flex gap-2">
            <button type="button" className="btn btn-sm btn-secondary !py-1" onClick={() => { setImage(''); setPicking(true); }}>Change Avatar</button>
            {user.avatar && <button type="button" className="btn btn-sm btn-outline-danger !py-1" onClick={() => { const old = user.avatar; setAvatar(user.id, ''); toast('Avatar removed.', 'success', () => setAvatar(user.id, old)); }}>Remove Avatar</button>}
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card icon="person" title="Account Details"><Rows rows={[['Zymo ID', user.id], ['Full Name', user.name], ['Mobile', me?.mobile], ['Role', user.roleLabel], ['Email', user.email], ['Status', 'Active'], ['Status Reason', '-'], ['Created', us(created)], ['Updated', us(me?.updatedAt ?? last)], ['Last Login', us(last)]]} /></Card>
        <Card icon="gift" title="Rewards">
          {isSuper ? <Rows rows={[['Current Points', 'Not applicable'], ['Wallet Access', 'Super Admin uses payout controls']]} /> : (
            <><Rows rows={[['Current Points', points || '-'], ['Wallet Access', 'Enabled'], ['UPI ID', me?.upi]]} /><div className="mt-4 flex gap-2"><Link to="/reward-history" className="btn btn-primary">Reward History</Link><Link to="/redeem-points" className="btn btn-secondary">Redeem Points</Link></div></>
          )}
        </Card>
        <Card icon="shield-check" title="Security"><Rows rows={[['Login Email', user.email], ['Password', 'Not checked until the backend is connected'], ['Sign-in code', isSuper ? 'Google Authenticator' : 'Not required']]} /></Card>
        <Card icon="check-circle" title="Profile Source"><Rows rows={[['Managed By', isSuper ? 'Portal code' : 'Super Admin'], ['Create Form Fields', isSuper ? 'Seeded account' : 'Name, email, mobile'], ['Sensitive Data', 'Password is never shown']]} /></Card>
      </div>
      {picking && (
        <Modal title="Change Avatar" onClose={() => setPicking(false)} footer={<><button type="button" className="btn btn-outline" onClick={() => setPicking(false)}>Cancel</button><button type="button" className="btn btn-primary" disabled={!image} onClick={() => { setAvatar(user.id, image); setPicking(false); toast('Avatar updated.'); }}>Save</button></>}>
          <FileField label="Avatar image" onData={setImage} />
          {image && <img src={image} alt="New avatar preview" className="mx-auto mt-4 h-32 w-32 rounded-full object-cover" />}
        </Modal>
      )}
    </div>
  );
};
