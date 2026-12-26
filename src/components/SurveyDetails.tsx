import React, { lazy, Suspense, useMemo, useState } from 'react';
import { nowIso, surveyKind, surveyTitle } from '../data/model';
import type { DuplicateStatus, Survey } from '../data/types';
import { useApp, useUser } from '../store/AppContext';
import { ShopMatches } from './ShopMatches';
import { Field, Icon, Modal, Select } from './ui';

const SurveyMap = lazy(() => import('./SurveyMap'));

export const Pair: React.FC<{ label: string; optional?: boolean; children?: React.ReactNode; aside?: React.ReactNode }> = ({ label, optional, children, aside }) => (
  <div>
    <p className="text-sm"><span className="muted">{label}</span>{optional && <span className="muted opacity-70"> (optional)</span>} {aside}</p>
    <div className="mt-0.5 whitespace-pre-line break-words">{children || 'Not provided'}</div>
  </div>
);
const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => <h3 className="font-semibold">{children}</h3>;
const phone = (n: string) => n && <a className="underline" href={`tel:${n}`}>{n}</a>;
const mail = (m: string) => m && <a className="underline" href={`mailto:${m}`}>{m}</a>;

export const LocationButton: React.FC<{ survey: Survey }> = ({ survey }) => {
  const [open, setOpen] = useState(false);
  const points = useMemo(() => [{ id: survey.id, lat: survey.lat, lng: survey.lng, color: '#8dee02', ring: false, label: `${surveyTitle(survey)} - ${surveyKind(survey)}` }], [survey]);
  return (
    <>
      <button type="button" className="btn btn-sm btn-outline !py-1" onClick={() => setOpen(true)}><Icon name="geo-alt" /> View Location</button>
      {open && (
        <Modal wide title="Survey location" onClose={() => setOpen(false)} footer={<button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>Close</button>}>
          <Suspense fallback={<p>Loading map...</p>}><SurveyMap points={points} className="h-[360px]" /></Suspense>
          <p className="muted mt-2 text-sm">{survey.lat.toFixed(5)}, {survey.lng.toFixed(5)}</p>
        </Modal>
      )}
    </>
  );
};

export const MultiSelect: React.FC<{ id?: string; options: string[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; free?: boolean }> = ({ id, options, value, onChange, placeholder = 'Select...', free }) => {
  const [text, setText] = useState('');
  const add = (v: string) => v.trim() && !value.includes(v.trim()) && onChange([...value, v.trim()]);
  return (
    <div className="field flex flex-wrap items-center gap-1.5">
      {value.map((v) => <span key={v} className="badge b-soft">{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}><Icon name="x" /></button></span>)}
      {free ? (
        <input id={id} className="min-w-[7rem] flex-1 bg-transparent outline-none" placeholder={value.length ? '' : placeholder} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => { add(text); setText(''); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text); setText(''); } }} />
      ) : (
        <select id={id} className="min-w-[7rem] flex-1 cursor-pointer bg-transparent outline-none" value="" onChange={(e) => add(e.target.value)}>
          <option value="">{placeholder}</option>
          {options.filter((o) => !value.includes(o)).map((o) => <option key={o}>{o}</option>)}
        </select>
      )}
    </div>
  );
};

export const ClassificationModal: React.FC<{ survey: Survey; onClose: () => void }> = ({ survey, onClose }) => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const shop = survey.type === 'shop';
  const [region, setRegion] = useState(survey.region);
  const [types, setTypes] = useState(shop ? survey.shopTypes : survey.workTypes);
  const save = () => {
    act((d) => {
      const s = d.surveys.find((x) => x.id === survey.id);
      if (!s) return;
      s.region = region;
      if (shop) s.shopTypes = types; else s.workTypes = types;
      s.updatedAt = nowIso();
      s.classification.push(`classified - ${user.role.replace('_', '')} - ${user.id} - ${new Date().toLocaleString('en-US')}`);
    }, { module: 'survey', action: 'Classify survey', details: survey.id });
    toast('Classification saved.');
    onClose();
  };
  return (
    <Modal title="Survey Classification" onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!region || !types.length} onClick={save}>Save</button></>}>
      <div className="space-y-4">
        <Field label="Region"><Select value={region} onChange={setRegion} options={[['', 'Select...'], ...db.regions.filter((r) => r.active).map((r): [string, string] => [r.name, r.name])]} /></Field>
        <Field label={shop ? 'Shop Types' : 'Work Types'}><MultiSelect options={(shop ? db.shopTypes : db.workTypes).filter((o) => o.active).map((o) => o.name)} value={types} onChange={setTypes} /></Field>
      </div>
    </Modal>
  );
};

/** Body of a survey: used in the batch review and in re-evaluation. */
export const SurveyDetails: React.FC<{ survey: Survey; editable?: boolean }> = ({ survey: s, editable }) => {
  const { act, toast } = useApp();
  const user = useUser();
  const [classify, setClassify] = useState(false);
  const shop = s.shop;
  const canDecideDuplicate = user.role !== 'validator' && s.duplicate !== 'No Issue';
  return (
    <div className="space-y-4">
      <Heading>{shop ? 'Shop Survey Information' : 'Independent Survey Information'}</Heading>
      {shop ? <div className="grid gap-4 sm:grid-cols-2"><Pair label="Submitted shop types">{s.tags.length ? '' : 'Not recorded (older survey)'}</Pair><Pair label="Submitted tags (legacy)">{s.tags.join(', ')}</Pair></div> : <Pair label="Submitted skills">{s.tags.join(', ')}</Pair>}
      {s.duplicate !== 'No Issue' && (
        <div className="note-warn flex flex-wrap items-center gap-3">
          <span>Duplicate check: {s.duplicate}</span>
          {canDecideDuplicate && (
            <Select aria-label="Duplicate decision" className="!w-auto font-normal" value={s.duplicate} onChange={(v) => { act((d) => { const x = d.surveys.find((i) => i.id === s.id); if (x) x.duplicate = v as DuplicateStatus; }, { module: 'survey', action: 'Duplicate decision', details: `${s.id}: ${v}` }); toast('Duplicate decision saved.'); }}
              options={[['Possible Duplicate', 'Possible duplicate'], ['Confirmed Duplicate', 'Duplicate confirmed'], ['Needs Recheck', 'Needs recheck'], ['No Issue', 'Not a duplicate']]} />
          )}
        </div>
      )}
      {shop && <ShopMatches survey={s} editable={editable} />}
      <Heading>Reviewer Classification</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        <Pair label={shop ? 'Shop types' : 'Work types'} aside={editable && <button type="button" className="btn btn-sm btn-light !px-1.5" data-classify="" aria-label="Edit classification" onClick={() => setClassify(true)}><Icon name="pencil" /></button>}>{(shop ? s.shopTypes : s.workTypes).join(', ')}</Pair>
        <Pair label="Region">{s.region}</Pair>
      </div>
      {shop ? (
        <div className="rule space-y-4 pt-4">
          <Heading>Shop Details</Heading>
          <div className="grid gap-4 sm:grid-cols-3">
            <Pair label="Shop name">{shop.name}</Pair><Pair label="Owner first name">{shop.ownerFirst}</Pair><Pair label="Owner surname" optional>{shop.ownerLast}</Pair>
            <Pair label="Shop email" optional>{mail(shop.email)}</Pair><Pair label="Shop contact">{phone(shop.contact)}</Pair><Pair label="Shop address">{shop.address}</Pair>
            <Pair label="Landmark">{shop.landmark}</Pair><Pair label="City">{shop.city}</Pair><Pair label="State">{shop.state}</Pair><Pair label="Pin code">{shop.pin}</Pair><Pair label="Website" optional>{shop.website}</Pair>
          </div>
        </div>
      ) : (
        <div className="rule space-y-4 pt-4">
          <Heading>Professional Information</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            <Pair label="First name">{s.first}</Pair><Pair label="Surname" optional>{s.last}</Pair>
            <Pair label="Email" optional>{mail(s.email)}</Pair><Pair label="Mobile">{phone(s.mobile)}</Pair>
          </div>
          <Pair label="Address" optional>{s.address}</Pair>
        </div>
      )}
      <div className="rule space-y-2 pt-4"><Heading>{shop ? 'Shop Location' : 'Survey Conducted At'}</Heading><LocationButton survey={s} /></div>
      {shop && <div className="space-y-2"><Heading>Shop Photos</Heading>{s.photo ? <img src={s.photo} alt={`${shop.name} shop`} className="card max-h-72 w-full max-w-md object-contain p-2" /> : 'Not provided'}</div>}
      {!shop && <div className="space-y-2"><Heading>Worker Service Areas</Heading><Pair label="Service area PIN codes">{s.servicePins}</Pair></div>}
      {s.reason && <Pair label="Rejection reason">{s.reason}</Pair>}
      {s.comment && <Pair label="Validator comment">{s.comment}</Pair>}
      {s.classification.length > 0 && (
        <details className="rule pt-4"><summary className="cursor-pointer">Classification History</summary><ol className="ml-7 mt-1 list-decimal text-[.95rem]">{s.classification.map((c) => <li key={c}>{c}</li>)}</ol></details>
      )}
      {classify && <ClassificationModal survey={s} onClose={() => setClassify(false)} />}
    </div>
  );
};
