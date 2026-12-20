import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { SupportTicket } from '../data/mockData';

export const SupportTicketsPage: React.FC<{ defaultRaiseOpen?: boolean }> = ({
  defaultRaiseOpen = false,
}) => {
  const { tickets, role, createTicket, updateTicket, addTicketReply } = useApp();
  const [tab, setTab] = useState<'queue' | 'mine'>('queue');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(tickets[0]?.id ?? null);
  const [raiseOpen, setRaiseOpen] = useState(defaultRaiseOpen);

  // Raise form
  const [newCategory, setNewCategory] = useState<SupportTicket['category']>('General');
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');

  // Reply & controls
  const [replyText, setReplyText] = useState('');
  const [internalNoteText, setInternalNoteText] = useState('');

  const categories: SupportTicket['category'][] = [
    'General',
    'Account and login',
    'Profile',
    'Surveys and batches',
    'Shop duplicates',
    'Rewards and wallet',
    'Technical issue',
  ];

  const filtered = tickets.filter((t) => {
    if (tab === 'mine' && role === 'validator' && !t.requesterEmail.includes('validator')) return false;
    if (statusFilter !== 'All' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
    if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      t.id.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.requesterName.toLowerCase().includes(q)
    );
  });

  const selected = tickets.find((t) => t.id === selectedId) || filtered[0] || null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim()) return;
    createTicket({
      subject: newSubject.trim(),
      category: newCategory,
      status: 'Open',
      priority: 'Medium',
      assignedTo: 'Super Admin',
      requesterName:
        role === 'super_admin' ? 'Jose Mourinho' : role === 'admin' ? 'Gabriel Martin' : 'Harry Williams',
      requesterEmail:
        role === 'super_admin'
          ? 'zymosuperadmin@zymo.com'
          : role === 'admin'
          ? 'iamadmin@zymo.com'
          : 'iamvalidator@zymo.com',
      zymoId: role === 'super_admin' ? 'SA-00001' : role === 'admin' ? 'AD-00001' : 'VD-00002',
      resolutionNote: '',
      initialMessage: newMessage.trim(),
    });
    setNewSubject('');
    setNewMessage('');
    setRaiseOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">Support Tickets</h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Review support requests from the app and admin panel, update status, and add replies.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRaiseOpen(!raiseOpen)}
          className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Raise ticket</span>
        </button>
      </div>

      {/* Tabs + Filter Bar */}
      <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`px-3.5 py-1.5 rounded text-label-lg ${
              tab === 'queue'
                ? 'bg-brand-green text-light-on-primary font-semibold'
                : 'bg-light-surface-muted dark:bg-dark-surface-muted'
            }`}
          >
            Support queue
          </button>
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={`px-3.5 py-1.5 rounded text-label-lg ${
              tab === 'mine'
                ? 'bg-brand-green text-light-on-primary font-semibold'
                : 'bg-light-surface-muted dark:bg-dark-surface-muted'
            }`}
          >
            My tickets
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-body-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket ID, email, name or subject"
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-1.5"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-1.5"
          >
            <option value="All">All statuses</option>
            <option value="Open">Open</option>
            <option value="In progress">In progress</option>
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-1.5"
          >
            <option value="All">All priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-1.5"
          >
            <option value="All">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline Raise Ticket Form (matches Validator-Admin.mp4!) */}
      {raiseOpen && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-brand-green space-y-4"
        >
          <h2 className="font-headline text-title-md font-bold">Raise a Support Ticket</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body-sm">
            <div>
              <label className="block text-label-md mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as SupportTicket['category'])}
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-label-md mb-1">Subject</label>
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                required
                placeholder="Enter ticket subject"
                className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
              />
            </div>
          </div>
          <div className="text-body-sm">
            <label className="block text-label-md mb-1">Message</label>
            <textarea
              rows={3}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              required
              placeholder="Describe the issue..."
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg"
            >
              Create ticket
            </button>
            <button
              type="button"
              onClick={() => setRaiseOpen(false)}
              className="px-4 py-2 rounded border border-light-outline-strong text-label-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Ticket List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
              <p className="font-semibold">No support tickets</p>
              <p className="text-body-sm text-light-on-surface-muted mt-1">
                No tickets match these filters.
              </p>
            </div>
          ) : (
            filtered.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`p-4 rounded-md border cursor-pointer bg-light-surface dark:bg-dark-surface ${
                  selected?.id === t.id
                    ? 'border-brand-green ring-1 ring-brand-green/40'
                    : 'border-light-outline dark:border-dark-outline'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-body-md">{t.subject}</p>
                    <p className="font-mono text-[12px] text-light-on-surface-muted mt-0.5">{t.id}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
                    {t.status}
                  </span>
                </div>
                <p className="text-body-sm text-light-on-surface-muted mt-2">
                  {t.requesterName} · {t.category} · {t.priority}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-light-outline dark:border-dark-outline">
                <div>
                  <h2 className="font-mono text-title-lg font-bold">{selected.id}</h2>
                  <p className="text-body-md font-medium mt-0.5">{selected.subject}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-label-sm bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container">
                  {selected.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-body-sm">
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">User</p>
                  <p className="font-medium">{selected.requesterName}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Zymo ID</p>
                  <p className="font-mono">{selected.zymoId}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Email</p>
                  <p className="truncate">{selected.requesterEmail}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Category</p>
                  <p>{selected.category}</p>
                </div>
              </div>

              {/* Ticket Controls */}
              <div className="p-4 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-outline dark:border-dark-outline space-y-3">
                <p className="text-label-md font-semibold">Ticket controls</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-body-sm">
                  <select
                    value={selected.status}
                    onChange={(e) =>
                      updateTicket(selected.id, { status: e.target.value as SupportTicket['status'] })
                    }
                    className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface px-3 py-1.5"
                  >
                    <option value="Open">Open</option>
                    <option value="In progress">In progress</option>
                    <option value="Pending">Pending</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                  <select
                    value={selected.priority}
                    onChange={(e) =>
                      updateTicket(selected.id, { priority: e.target.value as SupportTicket['priority'] })
                    }
                    className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface px-3 py-1.5"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                  <select
                    value={selected.assignedTo}
                    onChange={(e) => updateTicket(selected.id, { assignedTo: e.target.value })}
                    className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface px-3 py-1.5"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Gabriel Martin">Gabriel Martin (Admin)</option>
                    <option value="Harry Williams">Harry Williams (Validator)</option>
                  </select>
                </div>
              </div>

              {/* Reply & Internal Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                <div className="space-y-2">
                  <label className="block text-label-md">Reply to surveyor</label>
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!replyText.trim()) return;
                      addTicketReply(selected.id, replyText.trim(), false);
                      setReplyText('');
                    }}
                    className="px-3.5 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
                  >
                    Send reply
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-label-md">Internal note</label>
                  <textarea
                    rows={2}
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    placeholder="Staff-only note..."
                    className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!internalNoteText.trim()) return;
                      addTicketReply(selected.id, internalNoteText.trim(), true);
                      setInternalNoteText('');
                    }}
                    className="px-3.5 py-1.5 rounded bg-light-surface-muted dark:bg-dark-surface-muted border border-light-outline-strong font-semibold text-label-md"
                  >
                    Add internal note
                  </button>
                </div>
              </div>

              {/* Conversation Timeline */}
              <div className="space-y-2 pt-2 border-t border-light-outline dark:border-dark-outline">
                <h3 className="font-semibold text-title-md">Conversation timeline</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded text-body-sm border ${
                        m.isInternal
                          ? 'bg-light-warning-container/40 dark:bg-dark-warning-container/30 border-warning-amber/40'
                          : 'bg-light-surface-subtle dark:bg-dark-surface-subtle border-light-outline dark:border-dark-outline'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-light-on-surface-muted">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {m.author} {m.isInternal ? '(Internal)' : ''}
                        </span>
                        <span>{m.timestamp}</span>
                      </div>
                      <p className="mt-1">{m.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
              Select a ticket to view details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
