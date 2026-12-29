import React, { useMemo, useState } from 'react';
import { distance, mapsLink, useFound, useShops } from '../components/ShopMatches';
import { MiniPager } from '../components/table';
import { Slide } from '../components/Motion';
import { PillPlate, Roll } from '../components/Touch';
import { Empty, Field, Icon, Modal, PageHead, Select } from '../components/ui';
import { dmyTime, findPerson, fullName, nowIso } from '../data/model';
import { areaOwners, checkOf, corrected, existence, fieldChecks, KINDS, metresBetween, NOT_CHECKED as NONE } from '../data/shops';
import type { FieldCheck, ListedShop } from '../data/shops';
import type { ShopCheck } from '../data/types';
import { cue } from '../feel';
import { useKeys } from '../keys';
import { useApp, useUser } from '../store/AppContext';

const PAGE = 25;
const STATUS: Record<ShopCheck['status'], string> = { open: 'To check', exists: 'Exists', visit: 'Needs a visit', gone: 'Does not exist' };
const BADGE: Record<ShopCheck['status'], string> = { open: 'b-grey', exists: 'b-green', visit: 'b-amber', gone: 'b-red' };
const GONE_REASONS = ['Shop closed for good', 'Never found at this place', 'Same shop listed twice', 'Not a shop we survey', 'Other'];
const n = (v: number) => v.toLocaleString('en-IN');

const EditModal: React.FC<{ shop: ListedShop; onSave: (fixes: ShopCheck['fixes']) => void; onClose: () => void }> = ({ shop, onSave, onClose }) => {
  const [f, setF] = useState({ name: shop.name, type: shop.type, address: shop.address, pin: shop.pin, phone: shop.phone, website: shop.website });
  const input = (k: keyof typeof f, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <Field label={label}><input className="field" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} /></Field>;
  const save = (e: React.FormEvent) => { e.preventDefault(); onSave(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]))); };
  return (
    <Modal title="Edit shop details" onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button type="submit" form="edit-shop" className="btn btn-primary">Save details</button></>}>
      <form id="edit-shop" onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        {input('name', 'Shop name', { required: true })}{input('type', 'Shop type')}
        <Field label="Address" className="sm:col-span-2"><textarea className="field" rows={2} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        {input('pin', 'PIN code', { inputMode: 'numeric', pattern: '\\d{6}', title: 'Six digits' })}{input('phone', 'Contact number', { inputMode: 'tel', pattern: '\\d{8,12}', title: 'Digits only' })}
        {input('website', 'Website (optional)')}
      </form>
    </Modal>
  );
};

const GoneModal: React.FC<{ onSave: (reason: string) => void; onClose: () => void }> = ({ onSave, onClose }) => {
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const final = reason === 'Other' ? other.trim() : reason;
  return (
    <Modal title="This shop does not exist" onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button type="button" className="btn btn-danger" disabled={!final} onClick={() => onSave(final)}>Save</button></>}>
      <Field label="Reason"><Select value={reason} onChange={setReason} options={[['', 'Select...'], ...GONE_REASONS.map((r): [string, string] => [r, r])]} /></Field>
      {reason === 'Other' && <Field label="Write the reason" className="mt-3"><input className="field" value={other} onChange={(e) => setOther(e.target.value)} /></Field>}
    </Modal>
  );
};

const FieldLine: React.FC<{ f: FieldCheck; onConfirm?: () => void; onEdit?: () => void }> = ({ f, onConfirm, onEdit }) => (
  <li className="flex items-start gap-3 py-2.5" style={{ borderBottom: '1px solid var(--line)' }}>
    <Icon name={f.state === 'ok' ? 'check-circle-fill' : f.state === 'missing' ? 'x-circle-fill' : 'question-circle-fill'} className={`mt-0.5 ${f.state === 'ok' ? 'text-[var(--accent)]' : f.state === 'missing' ? 'text-[var(--danger)]' : 'text-[var(--signal-text)]'}`} />
    <div className="min-w-0 flex-1">
      <p className="muted text-sm">{f.label}<span className="sr-only">: {f.state}</span></p>
      <p className="break-words">{f.key === 'phone' && f.value ? <a className="underline" href={`tel:${f.value}`}>{f.value}</a> : f.value || f.why}</p>
      {f.state === 'doubtful' && <p className="text-sm">{f.why}</p>}
    </div>
    {f.state === 'missing' && f.key !== 'location' && onEdit && <button type="button" className="btn btn-sm btn-outline" onClick={onEdit}>Add</button>}
    {f.state === 'doubtful' && onConfirm && <button type="button" className="btn btn-sm btn-outline" onClick={onConfirm}>It is correct</button>}
  </li>
);

const ShopListPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const list = useShops();
  const found = useFound(list);
  const isSuper = user.role === 'super_admin';
  const [status, setStatus] = useState<ShopCheck['status']>('open');
  const [area, setArea] = useState('');
  const [owner, setOwner] = useState('');
  const [kind, setKind] = useState('0');
  const [detail, setDetail] = useState('');
  const [source, setSource] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState('');
  const [dialog, setDialog] = useState<'' | 'edit' | 'gone' | 'areas'>('');
  const close = () => setDialog('');
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); setSelected(''); };

  const { people, shopAreas, shopChecks } = db;
  const validators = useMemo(() => people.filter((p) => p.role === 'Validator' && p.active), [people]);
  const owners = useMemo(() => (list ? areaOwners(list, validators.map((v) => v.id), shopAreas) : {}), [list, validators, shopAreas]);
  const mine = useMemo(() => [...(list?.shops ?? []), ...found].filter((s) => (isSuper ? !owner || owners[s.area] === owner : owners[s.area] === user.id)), [list, found, isSuper, owner, owners, user.id]);
  const areas = useMemo(() => { const m = new Map<string, number>(); for (const s of mine) m.set(s.area, (m.get(s.area) ?? 0) + 1); return [...m].sort((a, b) => a[0].localeCompare(b[0])); }, [mine]);
  const chosen = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mine.filter((s) => {
      if ((area && s.area !== area) || (kind && s.kind !== Number(kind)) || (source && (source === 'found') !== !!s.surveyId)) return false;
      const check = shopChecks[s.id];
      const x = check ? corrected(s, check) : s;
      if (q && ![x.name, x.phone, x.address, x.type].some((t) => t.toLowerCase().includes(q))) return false;
      if (!detail) return true;
      const checks = fieldChecks(x, check?.confirmed);
      return detail === 'complete' ? checks.every((f) => f.state === 'ok') : detail === 'repeat' ? s.repeat > 0 : checks.some((f) => f.key === detail && f.state !== 'ok');
    });
  }, [mine, area, kind, source, query, detail, shopChecks]);

  if (!list) return <div className="page"><PageHead eyebrow="Shop list" title="Loading the shop list" /></div>;

  const statusOf = (s: ListedShop) => checkOf(shopChecks, s).status;
  const rows = chosen.filter((s) => statusOf(s) === status);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages);
  const shown = rows.slice((at - 1) * PAGE, at * PAGE);
  const raw = shown.find((s) => s.id === selected) ?? shown[0];
  const index = raw ? shown.indexOf(raw) : -1;
  const check = raw ? checkOf(shopChecks, raw) : NONE;
  const shop = raw && corrected(raw, check);
  const checks = shop ? fieldChecks(shop, check.confirmed) : [];
  const open = checks.filter((f) => f.state !== 'ok');
  const proof = shop && existence(shop);
  const visitId = raw?.surveyId ?? check.surveyId;
  const visit = visitId ? db.surveys.find((s) => s.id === visitId) : undefined;
  const repeats = raw?.repeat ? list.shops.filter((s) => s.repeat === raw.repeat && s.id !== raw.id) : [];

  const save = (change: Partial<ShopCheck>, action: string, message: string, next = false) => {
    if (!raw) return;
    act((d) => { d.shopChecks[raw.id] = { ...checkOf(d.shopChecks, raw), ...change, by: user.id, at: nowIso() }; }, { module: 'shop-list', action, details: raw.name });
    if (next) setSelected(shown[index + 1]?.id ?? shown[index - 1]?.id ?? '');
    toast(message);
    close();
  };
  const move = (step: number) => { const to = shown[index + step]; if (to) setSelected(to.id); };

  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead
        eyebrow={isSuper ? 'Operations' : 'Validator review'}
        title="Shop List"
        text={isSuper ? 'Scraped shops, and the validator who checks each area.' : 'Scraped shops in your areas. Check that each one really exists and complete its details.'}
        aside={isSuper && <button type="button" className="btn btn-outline text-base" onClick={() => setDialog('areas')}><Icon name="people" /> Assign areas</button>}
      />
      {!list.full && <p className="note-warn mb-4">The scraped data file is not on this server, so only invented sample shops are shown</p>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {(Object.keys(STATUS) as ShopCheck['status'][]).map((k) => (
          <button key={k} type="button" aria-pressed={status === k} className={`pill ${status === k ? 'on' : ''}`} onClick={() => { cue('tab'); pick(setStatus)(k); }}>{status === k && <PillPlate group="shop-tabs" />}{STATUS[k]} <span className="count"><Roll value={n(chosen.filter((s) => statusOf(s) === k).length)} /></span></button>
        ))}
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
        <input className="field lg:!w-72" aria-label="Search shops" placeholder="Search name, phone, address or type" value={query} onChange={(e) => pick(setQuery)(e.target.value)} />
        {isSuper && <Select aria-label="Validator" className="lg:!w-auto" value={owner} onChange={(v) => { pick(setOwner)(v); setArea(''); }} options={[['', 'All validators'], ...validators.map((v): [string, string] => [v.id, fullName(v)])]} />}
        <Select aria-label="Area" className="lg:!w-auto" value={area} onChange={pick(setArea)} options={[['', `All areas (${areas.length})`], ...areas.map(([a, c]): [string, string] => [a, `${a} (${n(c)})`])]} />
        <Select aria-label="Kind of business" className="lg:!w-auto" value={kind} onChange={pick(setKind)} options={[...KINDS.map((k, i): [string, string] => [String(i), k === 'Shop' ? 'Shops only' : k === 'Company' ? 'Companies' : k === 'Other business' ? 'Other businesses' : 'Workers and services']), ['', 'Every kind']]} />
        <Select aria-label="Source" className="lg:!w-auto" value={source} onChange={pick(setSource)} options={[['', 'Scraped and found'], ['scraped', 'Scraped only'], ['found', 'Found by surveyors']]} />
        <Select aria-label="Details" className="lg:!w-auto" value={detail} onChange={pick(setDetail)} options={[['', 'Any details'], ['complete', 'All details present'], ['phone', 'Contact missing or doubtful'], ['address', 'Address missing or doubtful'], ['name', 'Name missing or doubtful'], ['type', 'Shop type missing'], ['pin', 'PIN code missing'], ['repeat', 'Listed more than once']]} />
      </div>
      <div data-own-keys="" className="card grid grid-cols-1 overflow-hidden lg:h-[calc(100vh-270px)] lg:min-h-[520px] lg:grid-cols-[340px_minmax(0,1fr)]">
        <ShopKeys next={index >= 0 && index < shown.length - 1 ? () => move(1) : undefined} back={index > 0 ? () => move(-1) : undefined} />
        <div className="flex min-h-0 flex-col" style={{ borderRight: '1px solid var(--line)' }}>
          <div className="max-h-[320px] min-h-0 flex-1 overflow-y-auto lg:max-h-none" data-elastic="">
            <Slide at={Object.keys(STATUS).indexOf(status)} className="cascade">
            {shown.length === 0 && <Empty title="No shops here" text="Try another tab or fewer filters." />}
            {shown.map((s) => {
              const x = corrected(s, shopChecks[s.id]);
              const left = fieldChecks(x, shopChecks[s.id]?.confirmed).filter((f) => f.state !== 'ok').length;
              return (
                <button key={s.id} type="button" aria-current={s === raw || undefined} onClick={() => setSelected(s.id)} className="block w-full px-4 py-3 text-left" style={{ borderBottom: '1px solid var(--line)', borderLeft: `3px solid ${s === raw ? 'var(--accent)' : 'transparent'}`, background: s === raw ? 'var(--tint-strong)' : undefined }}>
                  <span className="block font-medium">{x.name}</span>
                  <span className="muted block text-sm">{x.type || 'No shop type'}, {s.area}</span>
                  <span className="block text-sm">{left ? `${left} detail${left === 1 ? '' : 's'} to fix` : 'All details present'}</span>
                </button>
              );
            })}
            </Slide>
          </div>
          {pages > 1 && <div className="p-3" style={{ borderTop: '1px solid var(--line)' }}><MiniPager page={at} pages={pages} setPage={(p) => { setPage(p); setSelected(''); }} /></div>}
        </div>
        {shop && raw && proof ? (
          <div className="flex min-h-0 flex-col">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <div className="min-w-0"><p className="muted text-sm">{KINDS[shop.kind]} in {shop.area}</p><h2 className="break-words text-lg font-medium">{shop.name}</h2></div>
              <span className={`badge ${BADGE[check.status]}`}>{STATUS[check.status]}</span>
            </div>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5" data-elastic="" key={raw.id}>
              <section>
                <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Mandatory details</h3>{!isSuper && <button type="button" className="btn btn-sm btn-outline" onClick={() => setDialog('edit')}><Icon name="pencil" /> Edit details</button>}</div>
                <ul className="mt-1">{checks.map((f) => <FieldLine key={f.key} f={f} onEdit={isSuper ? undefined : () => setDialog('edit')} onConfirm={isSuper ? undefined : () => save({ confirmed: [...check.confirmed, f.key] }, 'Detail confirmed', `${f.label} confirmed.`)} />)}</ul>
                {shop.website && <p className="mt-2.5 break-all text-sm"><span className="muted">Website (optional)</span> <a className="link" href={shop.website} target="_blank" rel="noreferrer">{shop.website}</a></p>}
              </section>
              {visit?.shop && (
                <section>
                  <h3 className="font-semibold">Verified by a surveyor</h3>
                  <p className="mt-1">{fullName(findPerson(db, db.batches.find((b) => b.id === visit.batchId)?.surveyorId ?? ''))} surveyed it on {dmyTime(visit.createdAt)}{raw.surveyId && ' and added it to the list'}</p>
                  <ul className="muted mt-1 text-sm"><li>Owner: {`${visit.shop.ownerFirst} ${visit.shop.ownerLast}`.trim() || 'not given'}</li><li>Contact: {visit.shop.contact || 'not given'}</li><li>Landmark: {visit.shop.landmark || 'not given'}</li><li>Survey: {visit.id}</li></ul>
                </section>
              )}
              {!raw.surveyId && <section>
                <h3 className="font-semibold">{visit ? 'What Google Maps showed' : 'Does it exist?'}</h3>
                <p className="mt-1">{{ Likely: 'The listing looks active', Unsure: 'The listing alone is not enough to be sure', Weak: 'Very little shows that this shop exists' }[proof.level]}</p>
                <ul className="muted mt-1 text-sm">{proof.clues.map((c) => <li key={c}>{c}</li>)}</ul>
                <a className="btn btn-outline mt-3" href={mapsLink(shop)} target="_blank" rel="noreferrer"><Icon name="geo-alt" /> Open in Google Maps</a>
              </section>}
              {repeats.length > 0 && <section><h3 className="font-semibold">Possibly the same shop</h3><ul className="mt-1 text-sm">{repeats.map((r) => <li key={r.id}>{r.name}, {r.phone || 'no contact'}, {distance(metresBetween(shop, r))} away</li>)}</ul></section>}
              {check.at && <p className="muted text-sm">{check.reason && `${check.reason}. `}Last change by {fullName(findPerson(db, check.by))}, {dmyTime(check.at)}{check.surveyId && `, from survey ${check.surveyId}`}</p>}
            </div>
            {!isSuper && (
              <div className="flex flex-wrap items-center gap-2 px-5 py-3" style={{ borderTop: '1px solid var(--line)' }}>
                {check.status !== 'exists' && <button type="button" className="btn btn-primary" disabled={open.length > 0} aria-describedby={open.length ? 'exists-hint' : undefined} onClick={() => { cue('approve'); save({ status: 'exists', reason: '' }, 'Shop exists', 'Shop confirmed.', true); }}>Shop exists</button>}
                {check.status !== 'visit' && <button type="button" className="btn btn-outline" onClick={() => save({ status: 'visit', reason: '' }, 'Shop needs a visit', 'Marked for a visit.', true)}>Needs a visit</button>}
                {check.status !== 'gone' && <button type="button" className="btn btn-outline-danger" onClick={() => setDialog('gone')}>Does not exist</button>}
                {check.status !== 'open' && <button type="button" className="link text-sm" onClick={() => save({ status: 'open', reason: '' }, 'Shop check reopened', 'Moved back to To check.', true)}>Move back to To check</button>}
                {open.length > 0 && check.status !== 'exists' && <p id="exists-hint" className="text-sm">To confirm it, first fix: {open.map((f) => f.label.toLowerCase()).join(', ')}</p>}
              </div>
            )}
          </div>
        ) : <div className="p-1"><Empty title="No shop selected" /></div>}
      </div>
      {dialog === 'edit' && shop && <EditModal shop={shop} onClose={close} onSave={(fixes) => save({ fixes }, 'Shop details edited', 'Shop details saved.')} />}
      {dialog === 'gone' && <GoneModal onClose={close} onSave={(reason) => save({ status: 'gone', reason }, 'Shop does not exist', 'Marked as not existing.', true)} />}
      {dialog === 'areas' && (
        <Modal wide title="Assign areas" onClose={close} footer={<button type="button" className="btn btn-primary" onClick={close}>Done</button>}>
          <p className="muted mb-3">Areas are shared out equally until you choose a validator. {validators.map((v) => `${fullName(v)}: ${n(list.shops.filter((s) => owners[s.area] === v.id).length)}`).join(', ')} listings</p>
          <div className="table-wrap max-h-[55vh] overflow-y-auto" tabIndex={0} role="region" aria-label="Areas">
            <table className="table"><thead><tr><th>Area</th><th className="text-right">Listings</th><th className="text-right">Checked</th><th>Validator</th></tr></thead><tbody>
              {list.areas.map((a) => {
                const inArea = list.shops.filter((s) => s.area === a);
                return <tr key={a}><td>{a}</td><td className="text-right tabular-nums">{n(inArea.length)}</td><td className="text-right tabular-nums">{n(inArea.filter((s) => statusOf(s) !== 'open').length)}</td><td><Select aria-label={`Validator for ${a}`} value={owners[a] ?? ''} onChange={(v) => { act((d) => { d.shopAreas[a] = v; }, { module: 'shop-list', action: 'Area assigned', details: `${a}: ${v}` }); toast(`${a} assigned.`); }} options={validators.map((v): [string, string] => [v.id, fullName(v)])} /></td></tr>;
              })}
            </tbody></table>
          </div>
        </Modal>
      )}
    </div>
  );
};

const ShopKeys: React.FC<{ next?: () => void; back?: () => void }> = ({ next, back }) => { useKeys([{ keys: 'j', label: 'Next shop', run: next }, { keys: 'k', label: 'Previous shop', run: back }]); return null; };

export default ShopListPage;
