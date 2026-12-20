import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const MyProfilePage: React.FC = () => {
  const { role, showToast, resetDemoData } = useApp();

  const profile =
    role === 'super_admin'
      ? {
          initials: 'JM',
          name: 'Jose Mourinho',
          zymoId: 'SA-00001',
          roleLabel: 'Super Admin',
          email: 'zymosuperadmin@zymo.com',
          phone: '9820000001',
          upi: 'jose@okaxis',
        }
      : role === 'admin'
      ? {
          initials: 'GM',
          name: 'Gabriel Martin',
          zymoId: 'AD-00001',
          roleLabel: 'Admin',
          email: 'iamadmin@zymo.com',
          phone: '9820001122',
          upi: 'gabriel@okaxis',
        }
      : {
          initials: 'HW',
          name: 'Harry Williams',
          zymoId: 'VD-00002',
          roleLabel: 'Validator',
          email: 'iamvalidator@zymo.com',
          phone: '3434325255',
          upi: 'harry@okaxis',
        };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">My Profile</h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            View your account identity, role, reward details, and quick actions.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="px-3.5 py-1.5 rounded border border-light-outline-strong dark:border-dark-outline-strong text-label-md hover:bg-light-surface-muted"
        >
          Reset Demo Data
        </button>
      </div>

      {/* Header Card */}
      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-light-secondary dark:bg-dark-secondary text-white font-display font-bold text-headline-md flex items-center justify-center">
            {profile.initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-headline-md font-bold">{profile.name}</h2>
              <span className="px-2 py-0.5 rounded-full text-label-sm bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
                Active
              </span>
            </div>
            <p className="text-body-sm text-light-on-surface-muted">{profile.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => showToast('Avatar update dialog opened (demo)')}
          className="px-4 py-2 rounded border border-light-outline-strong dark:border-dark-outline-strong text-label-lg hover:bg-light-surface-muted"
        >
          Change avatar
        </button>
      </div>

      {/* 4 Info Cards (matching Validator-Admin.mp4 & Zymo-SuperAdmin.mp4) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body-sm">
        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-2.5">
          <h3 className="font-headline text-title-md font-bold">Account Details</h3>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Zymo ID</span>
            <span className="font-mono font-semibold">{profile.zymoId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Full Name</span>
            <span className="font-medium">{profile.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Mobile</span>
            <span className="font-mono">{profile.phone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Role</span>
            <span className="font-medium">{profile.roleLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Email</span>
            <span>{profile.email}</span>
          </div>
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-3">
          <h3 className="font-headline text-title-md font-bold">Rewards</h3>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Current Points</span>
            <span className="font-display font-bold text-brand-lime">1,450 pts</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Wallet Access</span>
            <span>Enabled</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">UPI ID</span>
            <span className="font-mono">{profile.upi}</span>
          </div>
          {role !== 'super_admin' && (
            <div className="flex gap-2 pt-2">
              <Link
                to="/rewards/history"
                className="px-3.5 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
              >
                Reward History
              </Link>
              <Link
                to="/rewards/redeem"
                className="px-3.5 py-1.5 rounded border border-light-outline-strong text-label-md font-semibold"
              >
                Redeem Points
              </Link>
            </div>
          )}
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-2">
          <h3 className="font-headline text-title-md font-bold">Security</h3>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Password</span>
            <span>Managed by account reset flow</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Current Session</span>
            <span>Protected by access token</span>
          </div>
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-2">
          <h3 className="font-headline text-title-md font-bold">Profile Source</h3>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Managed By</span>
            <span>Super Admin</span>
          </div>
          <div className="flex justify-between">
            <span className="text-light-on-surface-muted">Visible Fields</span>
            <span>Name, email, password, mobile</span>
          </div>
        </div>
      </div>
    </div>
  );
};
