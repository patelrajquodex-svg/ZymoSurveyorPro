import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const ValidationDeskDashboard: React.FC = () => {
  const { batches, surveys, tickets, role } = useApp();

  const pendingBatches = batches.filter((b) => b.workflowStatus === 'To Review').length;
  const inProgressBatches = batches.filter((b) => b.workflowStatus === 'In Progress').length;
  const completedBatches = batches.filter((b) => b.workflowStatus === 'Completed').length;
  const totalFlags = batches.reduce((acc, b) => acc + b.reviewFlags, 0);

  const openTickets = tickets.filter((t) => t.status === 'Open').length;
  const inProgressTickets = tickets.filter((t) => t.status === 'In progress').length;
  const pendingTickets = tickets.filter((t) => t.status === 'Pending').length;
  const resolvedTickets = tickets.filter((t) => t.status === 'Resolved').length;
  const closedTickets = tickets.filter((t) => t.status === 'Closed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">
            {role === 'admin' ? 'Admin Review Desk' : 'Validation desk'}
          </h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Monitor assigned batches, clear pending surveys, and track support tickets
          </p>
        </div>
        <Link
          to={role === 'admin' ? '/admin/batches' : '/batches'}
          className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">assignment</span>
          <span>Open Assigned Batches</span>
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <div className="flex items-center justify-between">
            <span className="text-label-sm uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Validation Pending
            </span>
            <span className="material-symbols-outlined text-warning-amber">pending_actions</span>
          </div>
          <p className="font-display text-display-lg-mobile font-bold mt-2">{pendingBatches}</p>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
            {inProgressBatches} in progress
          </p>
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <div className="flex items-center justify-between">
            <span className="text-label-sm uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Total Batches
            </span>
            <span className="material-symbols-outlined text-info-blue">inventory_2</span>
          </div>
          <p className="font-display text-display-lg-mobile font-bold mt-2">{batches.length}</p>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
            {completedBatches} completed
          </p>
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <div className="flex items-center justify-between">
            <span className="text-label-sm uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Total Surveys
            </span>
            <span className="material-symbols-outlined text-brand-lime">fact_check</span>
          </div>
          <p className="font-display text-display-lg-mobile font-bold mt-2">{surveys.length}</p>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
            {surveys.filter((s) => s.status === 'approved').length} approved
          </p>
        </div>

        <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <div className="flex items-center justify-between">
            <span className="text-label-sm uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Review Flags
            </span>
            <span className="material-symbols-outlined text-danger-red">flag</span>
          </div>
          <p className="font-display text-display-lg-mobile font-bold mt-2">{totalFlags}</p>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
            Requires attention
          </p>
        </div>
      </div>

      {/* Support Tickets Summary (from Validator-Admin.mp4!) */}
      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-title-lg font-semibold">Support tickets</h2>
          <Link to="/support" className="text-label-lg text-info-blue hover:underline">
            View all tickets →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'All tickets', value: tickets.length, color: 'text-light-on-surface dark:text-dark-on-surface' },
            { label: 'Open', value: openTickets, color: 'text-info-blue' },
            { label: 'In progress', value: inProgressTickets, color: 'text-warning-amber' },
            { label: 'Pending', value: pendingTickets, color: 'text-neutral-slate' },
            { label: 'Resolved / awaiting approval', value: resolvedTickets, color: 'text-brand-lime' },
            { label: 'Closed', value: closedTickets, color: 'text-light-on-surface-muted' },
          ].map((item) => (
            <Link
              key={item.label}
              to="/support"
              className="p-3.5 rounded border border-light-outline dark:border-dark-outline bg-light-surface-subtle dark:bg-dark-surface-subtle hover:border-brand-green transition-colors"
            >
              <p className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                {item.label}
              </p>
              <p className={`font-display text-headline-md font-bold mt-1.5 ${item.color}`}>
                {item.value}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
