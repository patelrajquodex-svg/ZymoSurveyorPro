import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { loginAs } = useApp();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<'validator' | 'admin'>('validator');
  const [username, setUsername] = useState('iamvalidator@zymo.com');
  const [password, setPassword] = useState('••••••••');
  const [remember, setRemember] = useState(true);

  const handleRoleChange = (r: 'validator' | 'admin') => {
    setSelectedRole(r);
    setUsername(r === 'validator' ? 'iamvalidator@zymo.com' : 'iamadmin@zymo.com');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAs(selectedRole);
    navigate(selectedRole === 'admin' ? '/admin/batches' : '/batches');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#95F003]/35 via-[#D2FF9C]/40 to-[#95F003]/50 dark:from-[#0A0D0C] dark:via-[#111615] dark:to-[#1E3700]/40">
      <div className="w-full max-w-[920px] bg-light-surface dark:bg-dark-surface rounded-xl shadow-2xl border border-light-outline dark:border-dark-outline overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Image Panel */}
        <div className="relative hidden md:block bg-light-surface-muted dark:bg-dark-surface-muted">
          <img
            src="/stitch-images/login/images/image_1.png"
            alt="Zymo Portal Team"
            className="w-full h-full object-cover min-h-[520px]"
          />
          <div className="absolute top-5 left-5 flex items-center gap-2 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur px-3 py-1.5 rounded-full shadow">
            <span className="w-5 h-5 rounded-full bg-brand-green flex items-center justify-center text-light-on-primary font-bold text-xs">
              Z
            </span>
            <span className="font-display font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
              Zymo SurveyPRO
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="font-display text-display-lg-mobile font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
              zymo portal<span className="text-brand-green">.</span>
            </h1>
            <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
              Sign in to access your validation &amp; review desk
            </p>
          </div>

          {/* Validator | Admin Role Toggle Pill */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-light-surface-muted dark:bg-dark-surface-muted border border-light-outline dark:border-dark-outline mb-6">
            <button
              type="button"
              onClick={() => handleRoleChange('validator')}
              className={`py-2 rounded text-label-lg transition-all ${
                selectedRole === 'validator'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm font-semibold border border-light-outline dark:border-dark-outline'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface'
              }`}
            >
              Validator
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('admin')}
              className={`py-2 rounded text-label-lg transition-all ${
                selectedRole === 'admin'
                  ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm font-semibold border border-light-outline dark:border-dark-outline'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface'
              }`}
            >
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-label-md text-light-on-surface-subtle dark:text-dark-on-surface-subtle mb-1.5">
                Username or Email
              </label>
              <input
                type="text"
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

            <div className="flex items-center justify-between text-body-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded text-brand-lime focus:ring-brand-green"
                />
                <span>Remember me</span>
              </label>
              <Link to="/super-admin/login" className="text-info-blue hover:underline font-medium">
                Super Admin Login →
              </Link>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-body-md shadow-sm transition-colors"
            >
              Login as {selectedRole === 'validator' ? 'Validator' : 'Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
