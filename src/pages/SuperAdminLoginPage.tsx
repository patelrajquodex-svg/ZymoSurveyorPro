import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const SuperAdminLoginPage: React.FC = () => {
  const { loginAs } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('zymosuperadmin@zymo.com');
  const [password, setPassword] = useState('••••••••');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAs('super_admin');
    navigate('/super-admin/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#95F003]/40 via-[#D2FF9C]/45 to-[#95F003]/55 dark:from-[#0A0D0C] dark:via-[#111615] dark:to-[#1E3700]/40">
      <div className="w-full max-w-[920px] bg-light-surface dark:bg-dark-surface rounded-xl shadow-2xl border border-light-outline dark:border-dark-outline overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Form Panel (matches Zymo-SuperAdmin.mp4!) */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-label-sm uppercase tracking-wider mb-3">
              Super Admin
            </div>
            <h1 className="font-display text-display-lg-mobile font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
              zymo portal<span className="text-brand-green">.</span>
            </h1>
            <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
              Platform Control Room &amp; Governance Access
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-label-md text-light-on-surface-subtle dark:text-dark-on-surface-subtle mb-1.5">
                Super Admin Email
              </label>
              <input
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle text-body-md px-3.5 py-2.5 focus:ring-2 focus:ring-brand-green focus:border-brand-green"
              />
            </div>

            <div>
              <label className="block text-label-md text-light-on-surface-subtle dark:text-dark-on-surface-subtle mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle text-body-md px-3.5 py-2.5 focus:ring-2 focus:ring-brand-green focus:border-brand-green"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-body-md shadow-sm transition-colors"
            >
              Login to Control Room
            </button>

            <div className="pt-2 text-center">
              <Link to="/login" className="text-body-sm text-info-blue hover:underline font-medium">
                ← Validator / Admin Login
              </Link>
            </div>
          </form>
        </div>

        {/* Right Image Panel */}
        <div className="relative hidden md:block bg-light-surface-muted dark:bg-dark-surface-muted">
          <img
            src="/stitch-images/super_admin_login/images/image_1.png"
            alt="Super Admin Portal"
            className="w-full h-full object-cover min-h-[520px]"
          />
        </div>
      </div>
    </div>
  );
};
