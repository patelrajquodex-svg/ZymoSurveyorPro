import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DataTable, DateFilter, MiniPager, Pager, useDateFilter, usePager } from '../../components/table';
import { Confirm, Empty, Field, FileField, Icon, Info, Modal, PageHead, Select } from '../../components/ui';
import { SaveLabel } from '../../components/Touch';
import { dmy, newId, nowIso, toIso, us } from '../../data/model';
import type { Banner, Faq, MediaFile, Story } from '../../data/types';
import { useApp, useUser } from '../../store/AppContext';

/** Puts a deleted item back in the place it had. */
const putBack = <T extends { id: string }>(list: T[], item: T, before: T[]) => {
  if (!list.some((x) => x.id === item.id)) list.splice(before.findIndex((x) => x.id === item.id), 0, item);
};

const safeUrl = (v: string) => { if (!v.trim()) return true; try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch { return false; } };
const kbOf = (data: string) => Number(((data.length * 0.75) / 1024).toFixed(1));
const addMedia = (list: MediaFile[], folder: string, name: string, source: string, usedBy: string, data: string) => {
  const id = newId('MD', 10);
  list.unshift({ id, name, folder, path: `${folder}/${id}/${name}`, kb: kbOf(data), source, usedBy, updatedAt: nowIso(), preview: data });
};

const pickEdit = ({ show, order, seconds }: Banner) => ({ show, order, seconds });

export const BannersPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Record<string, Pick<Banner, 'show' | 'order' | 'seconds'>>>({});
  const [slide, setSlide] = useState(0);
  const [add, setAdd] = useState(false);
  const [f, setF] = useState({ content: '', url: '', image: '' });
  const dates = useDateFilter();
  const [saved, setSaved] = useState(0);
  const merged = db.banners.map((b) => ({ ...b, ...draft[b.id] })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const chosen = merged.filter((b) => b.show).sort((a, b) => a.order - b.order);
  const rows = merged.filter((b) => dates.test(b.createdAt) && b.content.toLowerCase().includes(query.trim().toLowerCase()));
  const pager = usePager(rows);
  const at = chosen.length ? slide % chosen.length : 0;
  const current = chosen[at];
  const edit = (b: Banner, patch: Partial<Banner>) => {
    if (patch.show && chosen.length >= 5) return toast('You can select up to 5 banners.', 'error');
    setDraft((d) => ({ ...d, [b.id]: { ...pickEdit(b), ...d[b.id], ...patch } }));
  };
  const save = () => {
    if (chosen.some((b) => b.seconds < 3 || b.seconds > 60 || !Number.isInteger(b.seconds))) return toast('Show time must be 3 to 60 seconds.', 'error');
    if (new Set(chosen.map((b) => b.order)).size !== chosen.length) return toast('Give each selected banner a different order.', 'error');
    act((d) => d.banners.forEach((b) => Object.assign(b, draft[b.id])), { module: 'announcements', action: 'Save carousel', details: `${chosen.length} banners` });
    setDraft({});
    setSaved(saved + 1);
    toast('Carousel saved.');
  };
  const submit = () => {
    act((d) => {
      d.banners.unshift({ id: newId('BN', 8), content: f.content.trim(), url: f.url.trim(), image: f.image, show: false, order: Math.max(0, ...d.banners.map((b) => b.order)) + 1, seconds: 6, createdAt: nowIso() });
      addMedia(d.media, 'announcements', 'announcement.webp', 'Announcements', f.content.trim(), f.image);
    }, { module: 'announcements', action: 'Add app announcement', details: f.content.trim() });
    toast('Home banner added.');
    setAdd(false);
    setF({ content: '', url: '', image: '' });
  };
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <div className="panel">
        <h1 className="text-xl font-medium">App Home Banner</h1>
        <div className="mb-3 mt-2 flex flex-wrap items-center justify-between gap-2"><p className="muted text-sm">Select up to 5 banners; set display order and show time (3-60 seconds) for each. {chosen.length}/5 selected.</p><button type="button" className="btn btn-primary" onClick={save}><SaveLabel idle="Save carousel" count={saved} /></button></div>
        <div className="card p-4">
          <div className="mb-3 flex flex-wrap justify-between gap-2"><strong className="font-medium">Carousel preview</strong><span className="muted text-sm font-medium">Draft preview; changes appear in the app after saving.</span></div>
          {!current ? <p className="muted py-10 text-center">Select a banner below to preview the carousel.</p> : (
            <div className="flex items-center justify-center gap-3">
              <button type="button" className="btn btn-outline !px-2" aria-label="Previous banner" onClick={() => setSlide((at + chosen.length - 1) % chosen.length)}><Icon name="chevron-left" className="text-xs" /></button>
              <div className="w-full max-w-[500px]"><img src={current.image} alt={current.content} className="aspect-[5/2] w-full object-cover" /><div className="mt-2 flex justify-between"><span>{current.content}</span><span className="badge b-green">Order {current.order} · {current.seconds} sec</span></div><div className="mt-2 flex justify-center gap-1">{chosen.map((b, i) => <span key={b.id} className="h-1 rounded bg-[#1f9b43]" style={{ width: i === at ? 16 : 5, opacity: i === at ? 1 : 0.6 }} />)}</div></div>
              <button type="button" className="btn btn-outline !px-2" aria-label="Next banner" onClick={() => setSlide((at + 1) % chosen.length)}><Icon name="chevron-right" className="text-xs" /></button>
            </div>
          )}
        </div>
        <div className="my-4 flex flex-wrap items-center gap-2.5"><input className="field min-w-[14rem] !w-auto flex-1 shadow-md" aria-label="Search home banners" placeholder="Search home banners" value={query} onChange={(e) => setQuery(e.target.value)} /><DateFilter filter={dates} /><button type="button" className="btn btn-primary" onClick={() => setAdd(true)}>Add Home Banner</button></div>
        <DataTable rows={pager.rows} columns={[
          { key: 'c', label: 'Content', text: (b) => b.content }, { key: 'u', label: 'URL', text: (b) => b.url || 'No link' },
          { key: 'r', label: 'Record', text: () => '', cell: (b) => <span className={`badge ${b.id === merged[0].id ? 'b-green' : 'b-grey'}`}>{b.id === merged[0].id ? 'Newest' : 'Previous'}</span> },
          { key: 's', label: 'Show in carousel', text: () => '', cell: (b) => <input type="checkbox" aria-label={`Show ${b.content}`} checked={b.show} onChange={(e) => edit(b, { show: e.target.checked })} /> },
          { key: 'o', label: 'Order', text: () => '', cell: (b) => <input type="number" min={1} className="field !w-20" aria-label={`Order of ${b.content}`} value={b.order} onChange={(e) => edit(b, { order: Number(e.target.value) })} /> },
          { key: 't', label: 'Show time (seconds)', text: () => '', cell: (b) => <input type="number" min={3} max={60} className="field !w-24" aria-label={`Show time of ${b.content}`} value={b.seconds} onChange={(e) => edit(b, { seconds: Number(e.target.value) })} /> },
          { key: 'd', label: 'Created At', text: (b) => dmy(b.createdAt) },
        ]} actions={(b) => <button type="button" className="btn btn-primary btn-icon" aria-label={`Open ${b.content}`} onClick={() => navigate(`/announcement/${b.id}`)}><Icon name="search" /></button>} />
        <Pager pager={pager} />
      </div>
      {add && (
        <Modal title="Add Home Banner" onClose={() => setAdd(false)} footer={<><button type="button" className="btn btn-outline" onClick={() => setAdd(false)}>Close</button><button type="button" className="btn btn-primary" disabled={!f.content.trim() || !f.image || !safeUrl(f.url)} onClick={submit}>Submit</button></>}>
          <div className="space-y-3"><Field label="Content"><input className="field" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></Field><Field label="URL (optional)"><input className="field" placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field><Field label="Home Banner Image"><FileField onData={(image) => setF((x) => ({ ...x, image }))} /></Field></div>
        </Modal>
      )}
    </div>
  );
};

export const BannerPage: React.FC = () => {
  const { id } = useParams();
  const { db, act, toast } = useApp();
  const b = db.banners.find((x) => x.id === id);
  const [form, setForm] = useState<{ content: string; url: string } | null>(null);
  if (!b) return <div className="page"><Empty title="Banner not found" /><Link className="btn btn-outline mt-4" to="/announcement">Back to List</Link></div>;
  const newest = [...db.banners].sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0].id === b.id;
  return (
    <div className="page !px-4 sm:!px-9">
      <div className="panel !p-6">
        <div className="mb-4 flex justify-between pb-4" style={{ borderBottom: '1px solid var(--line)' }}><h1 className="text-xl font-medium">App Home Banner</h1><Link to="/announcement" className="btn btn-secondary">Back to List</Link></div>
        <div className="grid gap-8 md:grid-cols-2">
          <dl className="space-y-4"><div><dt className="font-medium">Content</dt><dd className="mt-1">{b.content}</dd></div><div><dt className="font-medium">URL</dt><dt className="mt-2 font-medium">Link to the announcement:</dt><dd className="mt-1 break-all">{b.url ? <a className="link" href={b.url} target="_blank" rel="noreferrer">{b.url}</a> : 'No link'}</dd></div><div><dt className="font-medium">Record</dt><dd className="mt-1"><span className={`badge ${newest ? 'b-green' : 'b-grey'}`}>{newest ? 'Newest' : 'Previous'}</span></dd></div></dl>
          <div><p className="mb-2 font-medium">Content File URL</p><img src={b.image} alt={b.content} className="card w-full p-1" /></div>
        </div>
        <button type="button" className="btn btn-purple mt-5" onClick={() => setForm({ content: b.content, url: b.url })}>Edit Home Banner</button>
      </div>
      {form && (
        <Modal title="Edit Home Banner" onClose={() => setForm(null)} footer={<><button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Cancel</button><button type="button" className="btn btn-purple" disabled={!form.content.trim() || !safeUrl(form.url)} onClick={() => { act((d) => { const x = d.banners.find((i) => i.id === b.id); if (x) Object.assign(x, { content: form.content.trim(), url: form.url.trim() }); }, { module: 'announcements', action: 'Edit app announcement', details: b.id }); toast('Home banner updated.'); setForm(null); }}>Save Changes</button></>}>
          <div className="space-y-3"><Field label="Content"><textarea className="field" rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field><Field label="URL (optional)"><input className="field" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field></div>
        </Modal>
      )}
    </div>
  );
};

const AUDIENCES = ['Surveyors', 'Admins', 'Validators', 'Everyone'];
const EXPIRY: [string, string][] = [['24', '24 hours'], ['48', '48 hours'], ['168', '7 days'], ['0', 'Forever']];
const expired = (s: Story) => !!s.expiresAt && s.expiresAt < nowIso();

export const StoriesPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const blank = { title: '', media: '', type: 'image' as Story['type'], expiry: '24', duration: 5, audience: 'Surveyors', link: '' };
  const [f, setF] = useState(blank);
  const [round, setRound] = useState(0);
  const [missing, setMissing] = useState(false);
  const [audience, setAudience] = useState('');
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState<Story | null>(null);
  const [edit, setEdit] = useState<Story | null>(null);
  const [remove, setRemove] = useState<Story | null>(null);
  const list = db.stories;
  const n = (fn: (s: Story) => boolean) => list.filter(fn).length;
  const rows = list.filter((s) => (!audience || s.audience === audience) && (!status || (status === 'Expired' ? expired(s) : status === 'Enabled' ? s.enabled : !s.enabled)));
  const patch = (id: string, change: (list: Story[], i: number) => void, action: string) => act((d) => { const i = d.stories.findIndex((s) => s.id === id); if (i >= 0) change(d.stories, i); }, { module: 'stories', action, details: id });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.media) return setMissing(true);
    if (f.duration < 1 || f.duration > 60) return toast('Story duration must be 1 to 60 seconds.', 'error');
    if (!safeUrl(f.link)) return toast('The link must start with http:// or https://.', 'error');
    act((d) => {
      d.stories.push({ id: newId('ST', 8), title: f.title.trim() || 'Untitled', media: f.media, type: f.type, audience: f.audience, duration: f.duration, link: f.link.trim(), expiresAt: f.expiry === '0' ? '' : toIso(new Date(Date.now() + Number(f.expiry) * 3600e3)), enabled: true, opens: 0, unique: 0 });
      addMedia(d.media, 'stories', f.type === 'video' ? 'story.mp4' : 'story.webp', 'Stories', f.title.trim() || 'Untitled', f.media);
    }, { module: 'stories', action: 'Add story', details: f.title.trim() });
    setF(blank);
    setRound(round + 1);
    toast('Story added.');
  };
  const media = (s: Story, cls: string) => (s.type === 'video' ? <video src={s.media} className={cls} muted controls={cls.includes('w-full')} /> : <img src={s.media} alt={s.title} className={cls} />);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Surveyor app" title="Stories" text="Manage app story media, target audience, expiry, ordering, and open analytics from one admin workspace." aside={<span className="muted font-medium">{list.length} stories</span>} />
      <div className="panel">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">{([['Total', list.length], ['Enabled', n((s) => s.enabled)], ['Disabled', n((s) => !s.enabled)], ['Expired', n(expired)], ['Forever', n((s) => !s.expiresAt)], ['Media', `${n((s) => s.type === 'image')} image / ${n((s) => s.type === 'video')} video`], ['Audience', `${n((s) => s.audience === 'Surveyors')} surveyor / ${n((s) => s.audience === 'Everyone')} all`]] as const).map(([k, v]) => <div key={k} className="card px-3 py-2"><p className="muted text-xs">{k}</p><p className="font-medium">{v}</p></div>)}</div>
        <form className="mt-4 grid gap-4 md:grid-cols-3" onSubmit={submit}>
          <Field label="Title"><input className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Image or Video"><FileField key={round} video onData={(m, type) => setF((x) => ({ ...x, media: m, type }))} /></Field>
          <Field label="Expiry"><Select value={f.expiry} onChange={(expiry) => setF({ ...f, expiry })} options={EXPIRY} /></Field>
          <Field label="Story duration (seconds)"><input type="number" min={1} max={60} className="field" value={f.duration} onChange={(e) => setF({ ...f, duration: Number(e.target.value) })} /></Field>
          <Field label="Audience"><Select value={f.audience} onChange={(a) => setF({ ...f, audience: a })} options={AUDIENCES} /></Field>
          <Field label="Link"><input className="field" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
          <div className="md:col-span-3"><button type="submit" className="btn btn-primary">Add Story</button></div>
        </form>
        <div className="my-4 flex flex-wrap gap-3"><Field label="Audience" className="w-56"><Select value={audience} onChange={setAudience} options={[['', 'Show all audiences'], ...AUDIENCES.map((a): [string, string] => [a, a])]} /></Field><Field label="Status" className="w-56"><Select value={status} onChange={setStatus} options={[['', 'Show all statuses'], ['Enabled', 'Enabled'], ['Disabled', 'Disabled'], ['Expired', 'Expired']]} /></Field></div>
        <DataTable rows={rows} empty={<Empty title="No stories match this filter" text="Try changing the audience or status filter, or add a new story above." />} columns={[
          { key: 'p', label: 'Preview', text: () => '', cell: (s) => media(s, 'h-12 w-12 rounded-full border-2 border-[#1f9b43] object-cover') }, { key: 't', label: 'Title', text: (s) => s.title }, { key: 'a', label: 'Audience', text: (s) => s.audience }, { key: 'y', label: 'Type', text: (s) => s.type }, { key: 'e', label: 'Expiry', text: (s) => (s.expiresAt ? us(s.expiresAt) : 'Forever') },
          { key: 's', label: 'Status', text: () => '', cell: (s) => <span className={`badge ${s.enabled ? 'b-green' : 'b-grey'}`}>{s.enabled ? 'Enabled' : 'Disabled'}</span> },
          { key: 'n', label: 'Analytics', text: () => '', cell: (s) => <>{expired(s) ? 'Expired' : s.enabled ? 'Live' : 'Off'}<span className="muted block text-sm">{s.duration}s {s.type} timer</span></> }, { key: 'v', label: 'Views', text: () => '', cell: (s) => <>{s.opens} opens<span className="muted block text-sm">{s.unique} unique</span></> },
        ]} actions={(s) => {
          const i = list.indexOf(s);
          const swap = (by: number) => patch(s.id, (l, x) => { [l[x], l[x + by]] = [l[x + by], l[x]]; }, 'Reorder story');
          return <><button type="button" className="btn btn-sm btn-light" disabled={i === 0} onClick={() => swap(-1)}>Up</button><button type="button" className="btn btn-sm btn-light" disabled={i === list.length - 1} onClick={() => swap(1)}>Down</button><button type="button" className="btn btn-sm btn-info" onClick={() => setPreview(s)}>Preview</button><button type="button" className="btn btn-sm btn-purple" onClick={() => setEdit(s)}>Edit</button><button type="button" className="btn btn-sm btn-secondary" onClick={() => patch(s.id, (l, x) => { l[x].enabled = !l[x].enabled; }, s.enabled ? 'Disable story' : 'Enable story')}>{s.enabled ? 'Disable' : 'Enable'}</button><button type="button" className="btn btn-sm btn-danger" onClick={() => setRemove(s)}>Delete</button></>;
        }} />
      </div>
      {missing && <Info title="Missing media" text="Please choose an image or video." onClose={() => setMissing(false)} />}
      {preview && <Modal title={preview.title} onClose={() => setPreview(null)}>{media(preview, 'max-h-[70vh] w-full object-contain')}</Modal>}
      {remove && <Confirm danger text={`Delete the story "${remove.title}"?`} yes="Delete" onYes={() => { patch(remove.id, (l, i) => l.splice(i, 1), 'Delete story'); toast('Story deleted.', 'success', () => { act((d) => putBack(d.stories, remove, db.stories), { module: 'stories', action: 'Restore story', details: remove.id }); toast('Story restored.'); }); setRemove(null); }} onClose={() => setRemove(null)} />}
      {edit && (
        <Modal title="Edit Story" onClose={() => setEdit(null)} footer={<><button type="button" className="btn btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button type="button" className="btn btn-purple" disabled={!edit.title.trim() || !safeUrl(edit.link) || edit.duration < 1 || edit.duration > 60} onClick={() => { patch(edit.id, (l, i) => { l[i] = edit; }, 'Edit story'); toast('Story updated.'); setEdit(null); }}>Save Changes</button></>}>
          <div className="space-y-3"><Field label="Title"><input className="field" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field><Field label="Audience"><Select value={edit.audience} onChange={(a) => setEdit({ ...edit, audience: a })} options={AUDIENCES} /></Field><Field label="Story duration (seconds)"><input type="number" min={1} max={60} className="field" value={edit.duration} onChange={(e) => setEdit({ ...edit, duration: Number(e.target.value) })} /></Field><Field label="Link"><input className="field" value={edit.link} onChange={(e) => setEdit({ ...edit, link: e.target.value })} /></Field></div>
        </Modal>
      )}
    </div>
  );
};

const TARGETS: [string, string][] = [['surveyor', 'Surveyors'], ['staff', 'Validators + Admins'], ['admin', 'Admins only'], ['all', 'All app users']];
export const NotificationsPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const [push, setPush] = useState({ title: '', body: '' });
  const [inner, setInner] = useState({ title: '', body: '', target: 'surveyor', image: '' });
  const [round, setRound] = useState(0);
  const [q, setQ] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState('');
  const rows = db.notifications.filter((r) => (!channel || r.channel === channel) && (!status || r.status === status) && `${r.title} ${r.message} ${r.by}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.at.localeCompare(a.at));
  const pager = usePager(rows);
  const sendPush = () => {
    act((d) => { d.notifications.unshift({ id: newId('NT', 8), at: nowIso(), title: push.title.trim(), message: push.body.trim(), channel: 'Global push', image: false, target: 'surveyor', status: 'Failed', requested: 0, sent: 0, failed: 0, by: user.email, note: 'Not delivered: push needs the backend and Firebase.' }); }, { module: 'notifications', action: 'Send global push', details: push.title.trim() });
    setPush({ title: '', body: '' });
    toast('Recorded, but not delivered: push needs the backend.', 'error');
  };
  const sendInner = () => {
    const staff = db.people.filter((p) => p.active && (inner.target === 'admin' ? p.role === 'Admin' : inner.target === 'surveyor' ? false : p.role !== 'Surveyor'));
    const surveyors = ['surveyor', 'all'].includes(inner.target) ? db.people.filter((p) => p.active && p.role === 'Surveyor').length : 0;
    act((d) => {
      const at = nowIso();
      staff.forEach((p) => d.bell.unshift({ id: newId('BL', 8), to: p.id, title: inner.title.trim(), text: inner.body.trim(), at, read: false }));
      d.notifications.unshift({ id: newId('NT', 8), at, title: inner.title.trim(), message: inner.body.trim(), channel: 'Internal app', image: !!inner.image, target: inner.target, status: surveyors ? (staff.length ? 'Partial' : 'Failed') : 'Sent', requested: staff.length + surveyors, sent: staff.length, failed: surveyors, by: user.email, note: surveyors ? 'The surveyor app is not connected to this portal yet.' : '' });
    }, { module: 'notifications', action: 'Send internal notification', details: inner.title.trim() });
    setInner({ title: '', body: '', target: inner.target, image: '' });
    setRound(round + 1);
    if (surveyors) toast(staff.length ? 'Sent to staff only. The surveyor app is not connected yet.' : 'Recorded, but not delivered: the surveyor app is not connected yet.', 'error');
    else toast('Notification sent.');
  };
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="User communication" title="Notifications" text="Send global device pushes or internal app inbox notifications, then review both histories from one place." aside={<span className="muted font-medium">{rows.length} records</span>} />
      <div className="mb-4 grid items-stretch gap-3 md:grid-cols-2 xl:w-2/3">
        <div className="card space-y-2 p-3"><div className="mb-2 flex justify-between"><strong className="font-medium">Global Push Notification</strong><span className="muted text-xs">Outside-app device push</span></div><input className="field" aria-label="Push title" value={push.title} onChange={(e) => setPush({ ...push, title: e.target.value })} /><textarea className="field" rows={3} aria-label="Push message" value={push.body} onChange={(e) => setPush({ ...push, body: e.target.value })} /><button type="button" className="btn btn-primary w-full" disabled={!push.title.trim() || !push.body.trim()} onClick={sendPush}>Send Global Push</button></div>
        <div className="card space-y-2 p-3"><div className="mb-2 flex justify-between"><strong className="font-medium">Internal App Notification</strong><span className="muted text-xs">Shows inside Android bell inbox</span></div><input className="field" aria-label="Notification title" value={inner.title} onChange={(e) => setInner({ ...inner, title: e.target.value })} /><textarea className="field" rows={3} aria-label="Notification message" value={inner.body} onChange={(e) => setInner({ ...inner, body: e.target.value })} /><Select aria-label="Target" value={inner.target} onChange={(target) => setInner({ ...inner, target })} options={TARGETS} /><FileField key={round} label="Notification image" onData={(image) => setInner((x) => ({ ...x, image }))} /><button type="button" className="btn btn-primary w-full" disabled={!inner.title.trim() || !inner.body.trim()} onClick={sendInner}>Send Inside App</button></div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2"><input className="field !w-56" aria-label="Search notifications" value={q} onChange={(e) => setQ(e.target.value)} /><Select aria-label="Channel" className="!w-40" value={channel} onChange={setChannel} options={[['', 'All channels'], ['Global push', 'Global push'], ['Internal app', 'Internal app']]} /><Select aria-label="Status" className="!w-40" value={status} onChange={setStatus} options={[['', 'All statuses'], 'Sent', 'Partial', 'Failed']} /></div>
      <div className="card"><DataTable rows={pager.rows} empty={<Empty title="No notification history yet" text="Global push and internal app notifications will appear here." />} columns={[
        { key: 't', label: 'Time', text: (r) => us(r.at) }, { key: 'i', label: 'Title', text: () => '', cell: (r) => <strong className="font-medium">{r.title}</strong> }, { key: 'm', label: 'Message', text: (r) => r.message }, { key: 'c', label: 'Channel', text: (r) => r.channel }, { key: 'g', label: 'Image', text: (r) => (r.image ? 'Yes' : '-') }, { key: 'a', label: 'Target', text: (r) => r.target },
        { key: 's', label: 'Status', text: () => '', cell: (r) => <><span className={`badge ${r.status === 'Sent' ? 'b-soft' : r.status === 'Partial' ? 'b-soft-amber' : 'b-soft-grey'}`}>{r.status}</span>{r.note && <span className="muted mt-1 block max-w-[16rem] text-xs">{r.note}</span>}</> },
        { key: 'r', label: 'Requested', text: (r) => r.requested }, { key: 'n', label: 'Sent', text: (r) => r.sent }, { key: 'f', label: 'Failed', text: (r) => r.failed }, { key: 'b', label: 'Sent By', text: (r) => r.by },
      ]} /></div>
      <Pager pager={pager} detailed />
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const blank: Faq = { id: '', question: '', answer: '', category: 'General', active: true };
  const [f, setF] = useState(blank);
  const [draft, setDraft] = useState({ q: '', status: '' });
  const [applied, setApplied] = useState(draft);
  const [remove, setRemove] = useState<Faq | null>(null);
  const rows = db.faqs.filter((x) => (!applied.status || (applied.status === 'Active') === x.active) && `${x.question} ${x.answer} ${x.category}`.toLowerCase().includes(applied.q.trim().toLowerCase()));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.question.trim() || !f.answer.trim()) return toast('Question and answer are required.', 'error');
    act((d) => { const item = { ...f, question: f.question.trim(), answer: f.answer.trim(), category: f.category.trim() || 'General' }; const i = d.faqs.findIndex((x) => x.id === f.id); if (i >= 0) d.faqs[i] = item; else d.faqs.push({ ...item, id: newId('FQ', 8) }); }, { module: 'faqs', action: f.id ? 'Edit FAQ' : 'Add FAQ', details: f.question.trim() });
    toast(f.id ? 'FAQ updated.' : 'FAQ added.');
    setF(blank);
  };
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Content" title="FAQ" text="Manage Android app FAQ questions without shipping a new app build." aside={<span className="muted font-medium">{db.faqs.filter((x) => x.active).length} active / {db.faqs.length} total</span>} />
      <form className="panel mb-4 grid gap-3 md:grid-cols-[2fr_1fr_1fr]" onSubmit={save}>
        <Field label="Question"><input className="field" value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} /></Field><Field label="Category"><input className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /></Field><Field label="Status"><Select value={f.active ? 'Active' : 'Inactive'} onChange={(v) => setF({ ...f, active: v === 'Active' })} options={['Active', 'Inactive']} /></Field>
        <Field label="Answer" className="md:col-span-3"><textarea className="field" rows={4} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 md:col-span-3">{f.id && <button type="button" className="btn btn-outline" onClick={() => setF(blank)}>Cancel</button>}<button type="submit" className="btn btn-primary">{f.id ? 'Save FAQ' : 'Add FAQ'}</button></div>
      </form>
      <form className="panel mb-4 grid items-end gap-3 md:grid-cols-[2fr_1fr_1fr]" onSubmit={(e) => { e.preventDefault(); setApplied(draft); }}><Field label="Search"><input className="field" placeholder="Question, answer, category" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field><Field label="Status"><Select value={draft.status} onChange={(status) => setDraft({ ...draft, status })} options={[['', 'All statuses'], 'Active', 'Inactive']} /></Field><button type="submit" className="btn btn-primary">Apply</button></form>
      <div className="panel"><DataTable rows={rows} empty={<Empty title={db.faqs.length ? 'No FAQ matches' : 'No FAQ yet'} text={db.faqs.length ? 'Change the search or status.' : 'Add the first question above. Android will show active FAQs.'} />} columns={[{ key: 'o', label: 'Order', text: (x) => db.faqs.indexOf(x) + 1 }, { key: 'q', label: 'Question', text: (x) => x.question }, { key: 'c', label: 'Category', text: (x) => x.category }, { key: 's', label: 'Status', text: () => '', cell: (x) => <span className={`badge ${x.active ? 'b-green' : 'b-grey'}`}>{x.active ? 'Active' : 'Inactive'}</span> }, { key: 'a', label: 'Answer', text: (x) => x.answer }]} actions={(x) => <><button type="button" className="btn btn-sm btn-purple" onClick={() => { setF(x); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button type="button" className="btn btn-sm btn-danger" onClick={() => setRemove(x)}>Delete</button></>} /></div>
      {remove && <Confirm danger text={`Delete the question "${remove.question}"?`} yes="Delete" onYes={() => { act((d) => { d.faqs = d.faqs.filter((x) => x.id !== remove.id); }, { module: 'faqs', action: 'Delete FAQ', details: remove.question }); toast('FAQ deleted.', 'success', () => { act((d) => putBack(d.faqs, remove, db.faqs), { module: 'faqs', action: 'Restore FAQ', details: remove.question }); toast('FAQ restored.'); }); setRemove(null); }} onClose={() => setRemove(null)} />}
    </div>
  );
};

const SOURCES = ['Stories', 'Tickets', 'Announcements', 'Notifications', 'Profile pictures', 'Survey photos', 'Payment proofs', 'Other'];
const FOLDERS = ['announcements', 'notifications', 'profiles', 'root', 'stories', 'support-tickets', 'surveys', 'transaction_details'];
const TAG: Record<string, string> = { Stories: 'Story', Tickets: 'Ticket', Announcements: 'Announcement', Notifications: 'Notification', 'Profile pictures': 'Profile', 'Survey photos': 'Survey', 'Payment proofs': 'Payment Proof', Other: 'Other' };
const size = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
const isVideo = (m: MediaFile) => m.name.endsWith('.mp4');

export const MediaLibraryPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const none = { q: '', source: '', type: '', status: '', folder: '' };
  const [draft, setDraft] = useState(none);
  const [f, setF] = useState(none);
  const [open, setOpen] = useState<MediaFile | null>(null);
  const [remove, setRemove] = useState<MediaFile | null>(null);
  const all = [...db.media].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const total = size(Number(all.reduce((t, m) => t + m.kb, 0).toFixed(1)));
  const rows = all.filter((m) => (!f.source || m.source === f.source) && (!f.type || (f.type === 'Video') === isVideo(m)) && (!f.status || (f.status === 'used') === !!m.usedBy) && (!f.folder || m.folder === f.folder) && `${m.name} ${m.path} ${m.usedBy}`.toLowerCase().includes(f.q.trim().toLowerCase()));
  const pager = usePager(rows, 25);
  const videos = all.filter(isVideo).length;
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Content" title="Media Library" text="Review uploaded local media, check broken references, and clean unused files safely." aside={<span className="muted font-medium">{all.length} files · {total}</span>} />
      <div className="mb-3 grid grid-cols-2 gap-2.5 lg:grid-cols-5">{([['Total storage', total], ['In use', all.filter((m) => m.usedBy).length], ['Unused files', all.filter((m) => !m.usedBy).length], ['Images / videos', `${all.length - videos} / ${videos}`], ['Broken refs', all.filter((m) => !m.preview).length]] as const).map(([k, v]) => <div key={k} className="stat"><p className="stat-label">{k}</p><p className="stat-value">{v}</p></div>)}</div>
      <form className="panel mb-3 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_.7fr_1fr_1fr_1fr]" onSubmit={(e) => { e.preventDefault(); setF(draft); }}>
        <Field label="Search"><input className="field" placeholder="File, folder, or linked item" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field>
        <Field label="Media source"><Select value={draft.source} onChange={(source) => setDraft({ ...draft, source })} options={[['', 'All media sources'], ...SOURCES]} /></Field>
        <Field label="Type"><Select value={draft.type} onChange={(type) => setDraft({ ...draft, type })} options={[['', 'All types'], ['Image', 'Images'], ['Video', 'Videos']]} /></Field>
        <Field label="Status"><Select value={draft.status} onChange={(status) => setDraft({ ...draft, status })} options={[['', 'All statuses'], ['used', 'In use'], ['unused', 'Unused files']]} /></Field>
        <Field label="Folder"><Select value={draft.folder} onChange={(folder) => setDraft({ ...draft, folder })} options={[['', 'All folders'], ...FOLDERS]} /></Field>
        <button type="submit" className="btn btn-primary">Apply</button>
      </form>
      <div className="panel">
        <DataTable rows={pager.rows} empty={<Empty title="No media found" text="Change the filters and apply again." />} columns={[
          { key: 'p', label: 'Preview', text: () => '', cell: (m) => (isVideo(m) ? <video src={m.preview} className="h-14 w-20 rounded object-cover" muted /> : <img src={m.preview} alt="" className="h-14 w-20 rounded object-cover" />) },
          { key: 'f', label: 'File', text: () => '', cell: (m) => <div className="max-w-[24rem]"><strong className="break-all font-medium">{m.name}</strong><span className="muted block break-all text-sm">{m.path}</span></div> },
          { key: 't', label: 'Type', text: (m) => (isVideo(m) ? 'Video' : 'Image') }, { key: 'z', label: 'Size', text: (m) => size(m.kb) }, { key: 's', label: 'Status', text: () => '', cell: (m) => <span className={`badge ${m.usedBy ? 'b-green' : 'b-amber'}`}>{m.usedBy ? 'In use' : 'Unused'}</span> },
          { key: 'u', label: 'Used By', text: () => '', cell: (m) => (m.usedBy ? <><span className="badge b-grey">{TAG[m.source]}</span> {m.usedBy}</> : '-') }, { key: 'd', label: 'Updated', text: (m) => us(m.updatedAt) },
        ]} actions={(m) => <><button type="button" className="btn btn-sm btn-purple" onClick={() => setOpen(m)}>Open</button><button type="button" className="btn btn-sm btn-danger" disabled={!!m.usedBy} title={m.usedBy ? 'This file is in use' : undefined} onClick={() => setRemove(m)}>Delete</button></>} />
        <div className="mt-4 flex justify-end"><MiniPager {...pager} suffix={` / ${rows.length} files`} /></div>
      </div>
      {open && <Modal wide title={open.name} onClose={() => setOpen(null)}>{isVideo(open) ? <video src={open.preview} controls className="w-full" /> : <img src={open.preview} alt={open.name} className="w-full" />}</Modal>}
      {remove && <Confirm danger text={`Delete ${remove.name}?`} yes="Delete" onYes={() => { act((d) => { d.media = d.media.filter((m) => m.id !== remove.id); }, { module: 'media', action: 'Delete media', details: remove.path }); toast('File deleted.', 'success', () => { act((d) => putBack(d.media, remove, db.media), { module: 'media', action: 'Restore media', details: remove.path }); toast('File restored.'); }); setRemove(null); }} onClose={() => setRemove(null)} />}
    </div>
  );
};
