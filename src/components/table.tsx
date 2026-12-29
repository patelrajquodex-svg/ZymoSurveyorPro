import React, { useEffect, useRef, useState } from 'react';
import { inRange } from '../data/model';
import { useApp } from '../store/AppContext';
import type { Selection } from './Live';
import { Icon } from './ui';

export interface Column<T> {
  key: string;
  label: string;
  /** Plain text used in the CSV, and in the table when there is no cell. */
  text: (row: T) => string | number;
  cell?: (row: T) => React.ReactNode;
  hidden?: boolean;
}

/** Closes a popup on an outside click or Escape. */
export function usePopup() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return { open, setOpen, ref };
}

export function useColumns<T>(all: Column<T>[]) {
  const defaults = all.filter((c) => !c.hidden).map((c) => c.key);
  const [order, setOrder] = useState(() => all.map((c) => c.key));
  const [on, setOn] = useState(defaults);
  const byKey = new Map(all.map((c) => [c.key, c]));
  const ordered = order.map((k) => byKey.get(k)).filter((c): c is Column<T> => !!c);
  return {
    ordered,
    shown: ordered.filter((c) => on.includes(c.key)),
    isOn: (k: string) => on.includes(k),
    toggle: (k: string) => setOn((list) => (list.includes(k) ? (list.length > 1 ? list.filter((x) => x !== k) : list) : [...list, k])),
    move: (k: string, by: number) =>
      setOrder((list) => {
        const i = list.indexOf(k);
        const j = i + by;
        if (j < 0 || j >= list.length) return list;
        const next = [...list];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      }),
    selectAll: () => setOn(all.map((c) => c.key)),
    reset: () => {
      setOrder(all.map((c) => c.key));
      setOn(defaults);
    },
  };
}

export function ColumnsMenu<T>({ columns }: { columns: ReturnType<typeof useColumns<T>> }) {
  const { open, setOpen, ref } = usePopup();
  return (
    <div className="relative" ref={ref}>
      <button type="button" className={`btn btn-outline ${open ? '!!bg-[var(--chip)]' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="list-check" /> Columns <Icon name="caret-down-fill" className="text-[.6rem]" />
      </button>
      {open && (
        <div className="menu right-0 mt-1 max-h-72 w-72 overflow-y-auto px-3">
          <div className="mb-2 flex gap-2">
            <button type="button" className="btn btn-sm btn-outline" onClick={columns.selectAll}>All</button>
            <button type="button" className="btn btn-sm btn-outline" onClick={columns.reset}>Default</button>
          </div>
          {columns.ordered.map((c) => (
            <div key={c.key} className="flex items-center gap-2 py-1">
              <label className="flex flex-1 cursor-pointer items-center gap-2">
                <input type="checkbox" checked={columns.isOn(c.key)} onChange={() => columns.toggle(c.key)} /> {c.label}
              </label>
              <button type="button" className="muted px-1.5" aria-label={`Move ${c.label} up`} onClick={() => columns.move(c.key, -1)}><Icon name="arrow-up" /></button>
              <button type="button" className="muted px-1.5" aria-label={`Move ${c.label} down`} onClick={() => columns.move(c.key, 1)}><Icon name="arrow-down" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const csvCell = (value: string | number) => {
  const text = String(value);
  // A leading = + - @ would run as a formula when the file is opened in Excel.
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) && text !== '-' ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Saves rows as a CSV file that opens in Excel. */
export function useCsv<T>(name: string, columns: Column<T>[]) {
  const { toast } = useApp();
  const save = async (rows: T[], kind: string, onStep?: (done: number) => void) => {
    const lines = [columns.map((c) => csvCell(c.label))];
    // Written in small steps, so the page stays alive on long lists and the button can show how far it is.
    const step = onStep ? Math.max(1, Math.ceil(rows.length / 24)) : 400;
    for (let i = 0; i < rows.length; i += step) {
      for (const r of rows.slice(i, i + step)) lines.push(columns.map((c) => csvCell(c.text(r))));
      onStep?.(Math.min(1, (i + step) / rows.length));
      await new Promise((done) => setTimeout(done, onStep ? 16 : 0));
    }
    const url = URL.createObjectURL(new Blob([`\ufeff${lines.map((x) => x.join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}_${kind}_${Date.now()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Export downloaded.');
  };
  return save;
}

export function ExportMenu<T>({ name, columns, page, all }: { name: string; columns: Column<T>[]; page: T[]; all: T[] }) {
  const { open, setOpen, ref } = usePopup();
  const write = useCsv(name, columns);
  const [done, setDone] = useState<number | null>(null);
  const save = async (rows: T[], kind: string) => {
    setOpen(false);
    setDone(0);
    await write(rows, kind, setDone);
    setTimeout(() => setDone(null), 260);
  };
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn btn-primary to-bar" data-busy={done !== null || undefined} aria-disabled={done !== null} aria-expanded={open} onClick={() => done === null && setOpen(!open)}>
        <span className="to-bar-label"><Icon name="cloud-download" /> Export <Icon name="caret-down-fill" className="text-[.6rem]" /></span>
        <span className="to-bar-track" aria-hidden="true"><i style={{ transform: `scaleX(${done ?? 0})` }} /></span>
      </button>
      {open && (
        <div className="menu right-0 mt-1">
          <button type="button" className="menu-item" onClick={() => save(page, 'current_page')}>Current page CSV</button>
          <button type="button" className="menu-item" onClick={() => save(all, 'all_filtered')}>All filtered CSV</button>
        </div>
      )}
    </div>
  );
}

export function usePager<T>(rows: T[], initial = 10) {
  const [size, setSize] = useState(initial);
  const [wanted, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(wanted, pages);
  return { page, pages, size, total: rows.length, rows: rows.slice((page - 1) * size, page * size), setPage, setSize: (s: number) => { setSize(s); setPage(1); } };
}
type PagerState = Omit<ReturnType<typeof usePager>, 'rows'>;

/** The grey "<< < 1 > >>  Show 10  Total: n" bar used under the lists. */
export const Pager: React.FC<{ pager: PagerState; detailed?: boolean }> = ({ pager, detailed }) => {
  const { page, pages, setPage } = pager;
  const step = (label: string, icon: string, to: number, off: boolean) => (
    <button type="button" aria-label={label} disabled={off} onClick={() => setPage(to)} className="px-2.5 py-1.5 disabled:opacity-40"><Icon name={icon} className="text-xs" /></button>
  );
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4">
      <div className="flex items-stretch overflow-hidden rounded" style={{ background: 'var(--chip)' }}>
        {step('First page', 'chevron-double-left', 1, page === 1)}
        {step('Previous page', 'chevron-left', page - 1, page === 1)}
        {Array.from({ length: Math.min(5, pages) }, (_, i) => first + i).map((p) => (
          <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)} className="px-3 py-1.5" style={p === page ? { background: 'var(--primary)', color: 'var(--on-primary)' } : undefined}>{p}</button>
        ))}
        {step('Next page', 'chevron-right', page + 1, page === pages)}
        {step('Last page', 'chevron-double-right', pages, page === pages)}
      </div>
      <select aria-label="Rows per page" className="field !w-auto" value={pager.size} onChange={(e) => pager.setSize(Number(e.target.value))}>
        {[10, 25, 50, 100].map((s) => <option key={s} value={s}>Show {s}</option>)}
      </select>
      <span>{detailed ? `Page ${page} of ${pages} / Total: ${pager.total}` : `Total: ${pager.total}`}</span>
    </div>
  );
};

export const MiniPager: React.FC<{ page: number; pages: number; setPage: (p: number) => void; suffix?: string }> = ({ page, pages, setPage, suffix = '' }) => (
  <div className="flex items-center gap-3">
    <button type="button" className="btn btn-outline btn-icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" /></button>
    <span>Page {page} of {pages}{suffix}</span>
    <button type="button" className="btn btn-outline btn-icon" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" /></button>
  </div>
);

/** Date fields that take effect only when Apply is pressed. */
export function useDateFilter() {
  const [draft, setDraft] = useState({ from: '', to: '' });
  const [range, setRange] = useState({ from: '', to: '' });
  return {
    draft,
    setDraft,
    apply: () => setRange(draft),
    clear: () => { setDraft({ from: '', to: '' }); setRange({ from: '', to: '' }); },
    test: (iso: string) => inRange(iso, range.from, range.to),
  };
}

export const DateFilter: React.FC<{ filter: ReturnType<typeof useDateFilter>; label?: string }> = ({ filter, label = 'Created date' }) => (
  <>
    <span className="muted text-sm">{label}</span>
    <label className="muted flex items-center gap-2 text-sm">From <input type="date" className="field !w-40 text-base" value={filter.draft.from} onChange={(e) => filter.setDraft({ ...filter.draft, from: e.target.value })} /></label>
    <label className="muted flex items-center gap-2 text-sm">To <input type="date" className="field !w-40 text-base" value={filter.draft.to} onChange={(e) => filter.setDraft({ ...filter.draft, to: e.target.value })} /></label>
    <button type="button" className="btn btn-primary" onClick={filter.apply}>Apply</button>
    <button type="button" className="btn btn-outline" onClick={filter.clear}>Clear dates</button>
  </>
);

const isId = (v: string | number) => typeof v === 'string' && /^(BT|SV|TK|TR|AD|VD|SD)-[A-Z0-9]+$/.test(v);

export function DataTable<T extends { id: string }>({ columns, rows, actions, empty, select }: { columns: Column<T>[]; rows: T[]; select?: Selection; actions?: (row: T) => React.ReactNode; empty?: React.ReactNode }) {
  const page = rows.map((r) => r.id);
  const some = page.filter((id) => select?.has(id)).length;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {select && <th className="!w-10 !pr-0"><input type="checkbox" aria-label="Select all rows on this page" checked={some > 0 && some === page.length} ref={(el) => { if (el) el.indeterminate = some > 0 && some < page.length; }} onChange={() => select.all(page)} /></th>}
            {columns.map((c) => <th key={c.key}>{c.label}</th>)}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody className="cascade">
          {rows.map((r) => (
            <tr key={r.id} data-picked={select?.has(r.id) || undefined}>
              {select && <td className="!pr-0"><input type="checkbox" aria-label={`Select ${r.id}`} checked={select.has(r.id)} onChange={(e) => select.pick(r.id, page, (e.nativeEvent as MouseEvent).shiftKey)} /></td>}
              {columns.map((c) => <td key={c.key}>{c.cell ? c.cell(r) : isId(c.text(r)) ? <span className="id">{c.text(r)}</span> : c.text(r)}</td>)}
              {actions && <td><div className="flex gap-2">{actions(r)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && empty && <div className="p-3">{empty}</div>}
    </div>
  );
}
