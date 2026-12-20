import React from 'react';
import type { UserRole } from '../data/mockData';

export const ZymoLogo: React.FC<{ role: UserRole | null }> = ({ role }) => {
  const roleLabel =
    role === 'super_admin' ? 'SUPER ADMIN' : role === 'admin' ? 'ADMIN' : 'VALIDATOR';

  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded bg-brand-green flex items-center justify-center shadow-sm">
        <span className="font-display font-bold text-light-on-primary text-[16px] leading-none">Z</span>
      </div>
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span className="font-display font-bold text-title-md tracking-tight text-light-on-surface dark:text-dark-on-surface">
          Zymo Portal
        </span>
        {role && (
          <span className="px-2 py-0.5 rounded-full text-label-sm uppercase tracking-wider whitespace-nowrap bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
            {roleLabel}
          </span>
        )}
      </div>
    </div>
  );
};
