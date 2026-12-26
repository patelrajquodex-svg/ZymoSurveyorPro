import React, { useEffect, useMemo, useState } from 'react';
import { foundId, nowIso, payFor, sameShop } from '../data/model';
import { corrected, foundShops, loadShops, MAX_SHOWN, metresBetween } from '../data/shops';
import type { Indexed, ListedShop, Match, ShopList, Signal } from '../data/shops';
import type { Survey } from '../data/types';
import { cue } from '../feel';
import { useApp, useUser } from '../store/AppContext';
import { Icon } from './ui';

export function useShops(): ShopList | null {
  const [list, setList] = useState<ShopList | null>(null);
  useEffect(() => { let on = true; void loadShops().then((l) => on && setList(l)); return () => { on = false; }; }, []);
  return list;
}

/** Shops that surveyors added to the list. */
export function useFound(list: ShopList | null): Indexed[] {
  const { surveys } = useApp().db;
  return useMemo(() => (list ? foundShops(list, surveys) : []), [list, surveys]);
}
export const matchesFor = (list: ShopList, found: Indexed[], s: Survey): Match[] => (s.shop ? list.find({ ...s.shop, lat: s.lat, lng: s.lng }, found.filter((f) => f.surveyId !== s.id)) : []);

const LABEL: Record<Signal, string> = { contact: 'Contact', website: 'Website', name: 'Shop name', address: 'Address', location: 'Location' };
const ORDER: Signal[] = ['name', 'contact', 'address', 'location', 'website'];
export const distance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
export const mapsLink = (s: ListedShop) => (s.surveyId || s.id.startsWith('sample-') ? `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name)}&query_place_id=${s.id}`);

/** Points out listed shops that share something with the surveyed one. The validator decides whether it is the same shop. */
export const ShopMatches: React.FC<{ survey: Survey; editable?: boolean }> = ({ survey, editable }) => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const list = useShops();
  const found = useFound(list);
  const matches = useMemo(() => (list ? matchesFor(list, found, survey) : []), [list, found, survey]);
  const [picked, setPicked] = useState('');
  const [changing, setChanging] = useState(false);
  const [all, setAll] = useState(false);
  const shop = survey.shop;
  if (!shop) return null;

  const { rewards } = db;
  const pay = (shopId: string) => payFor(db, survey, shopId);
  const decision = survey.listing;
  const decide = (m?: Match) => {
    act((d) => {
      const s = d.surveys.find((x) => x.id === survey.id);
      if (s) s.listing = { shopId: m?.shop.id ?? '', name: m?.shop.name ?? '', signals: m?.signals ?? [], by: user.id, at: nowIso() };
    }, { module: 'survey', action: m ? 'Shop reverified' : 'Marked as new shop', details: m ? `${survey.id}: ${m.shop.name}` : survey.id });
    cue('tab');
    setChanging(false);
    toast(m ? (pay(m.shop.id).points ? `Reverification: the surveyor gets ${pay(m.shop.id).points} of ${rewards.shopPoints} points.` : 'Already verified shop: the surveyor gets no points.') : `New shop: the surveyor gets the full ${rewards.shopPoints} points.`);
  };
  const title = <h3 className="font-semibold">Shop list check</h3>;

  if (decision && !changing) {
    return (
      <section data-shop-check="" className="space-y-2">
        {title}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className={`badge ${!decision.shopId ? 'b-green' : pay(decision.shopId).points ? 'b-amber' : 'b-grey'}`}>{!decision.shopId ? 'New shop' : pay(decision.shopId).points ? 'Reverified shop' : 'Already verified shop'}</span>
          <span>{decision.shopId ? <>Same as <strong>{decision.name}</strong>. {pay(decision.shopId).points ? <>Pays {pay(decision.shopId).points} of {rewards.shopPoints} points</> : 'It was already verified by a surveyor, so it pays no points'}</> : `Pays the full ${pay('').points} points. ${survey.validator === 'Approved' ? 'Added to the shop list' : 'Joins the shop list when you approve it'}`}</span>
          {editable && matches.length > 0 && <button type="button" className="link text-sm" onClick={() => setChanging(true)}>Change</button>}
        </div>
      </section>
    );
  }
  if (!list) return <section data-shop-check="" className="space-y-2">{title}<p className="muted">Comparing with the shop list</p></section>;
  if (!matches.length) return <section data-shop-check="" className="space-y-2">{title}<p>Nothing on the shop list shares its name, location, address, contact or website, so it counts as a new shop.</p></section>;

  const shown = all ? matches : matches.slice(0, MAX_SHOWN);
  const current = shown.find((m) => m.shop.id === picked) ?? shown[0];
  const listed = corrected(current.shop, db.shopChecks[current.shop.id]);
  const before = sameShop(db, survey.id, current.shop.id);
  const { points } = pay(current.shop.id);
  // The scraped list can hold one shop twice, which must not earn twice.
  const twin = current.shop.repeat ? list.shops.find((x) => x.repeat === current.shop.repeat && x.id !== current.shop.id && sameShop(db, survey.id, x.id).length > 0) : undefined;
  const values: Record<Signal, [string, string]> = {
    name: [shop.name, listed.name], contact: [shop.contact, listed.phone], address: [`${shop.address}, ${shop.pin}`, listed.address],
    location: [`${survey.lat.toFixed(5)}, ${survey.lng.toFixed(5)}`, `${distance(metresBetween(survey, listed))} away`], website: [shop.website ?? '', listed.website],
  };
  return (
    <section data-shop-check="" className="space-y-3">
      <div>{title}<p className="muted text-sm">{matches.length === 1 ? 'One listed shop shares' : `${matches.length} listed shops share`} something with this survey. Compare, then decide</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Similar listed shops">
        {shown.map((m) => (
          <button key={m.shop.id} type="button" aria-pressed={m === current} className={`match ${m === current ? 'on' : ''}`} onClick={() => setPicked(m.shop.id)}>
            <span className="block font-medium">{m.shop.name}</span>
            <span className="muted block text-sm">{m.shop.surveyId && 'Found by a surveyor. '}{m.strong ? 'Strong match' : 'Possible match'}: {m.signals.map((s) => LABEL[s].toLowerCase()).join(', ')}</span>
          </button>
        ))}
        {matches.length > shown.length && <button type="button" className="link self-center text-sm" onClick={() => setAll(true)}>Show {matches.length - shown.length} more</button>}
      </div>
      <div className="table-wrap rounded-lg" style={{ border: '1px solid var(--line-strong)' }} tabIndex={0} role="region" aria-label="Comparison">
        <table className="table compare">
          <thead><tr><th><span className="sr-only">Detail</span></th><th>Surveyed</th><th>On the shop list</th><th>Result</th></tr></thead>
          <tbody>
            {ORDER.map((k) => {
              const same = current.signals.includes(k);
              const [a, b] = values[k];
              return <tr key={k} className={same ? 'same' : ''}><td className="muted whitespace-nowrap">{LABEL[k]}</td><td>{a || 'Not given'}</td><td>{b || 'Not given'}</td><td className="whitespace-nowrap font-medium">{same ? <><Icon name="check2" /> Match</> : <span className="muted font-normal">{a && b ? 'Different' : 'Cannot compare'}</span>}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      {before.length > 0 && <p className="note-warn">{points ? <>Also surveyed in {before[0].id}. A shop pays once, so only the batch that is credited first earns points for it</> : <>A surveyor already verified this shop in {(before.find((t) => foundId(t.id) === current.shop.id || (t.paid ?? 0) > 0) ?? before[0]).id}. A shop pays once, so another survey of it earns nothing</>}</p>}
      {twin && !before.length && <p className="note-warn">The list also holds {twin.name}, which looks like the same shop and was already verified. If it is, choose that one, so the shop is not paid twice</p>}
      <div className="flex flex-wrap items-center gap-2">
        {editable && <><button type="button" className="btn btn-primary" onClick={() => decide(current)}>Same shop, {points ? `${rewards.reverifyPercent}% points` : 'no points'}</button><button type="button" className="btn btn-outline" onClick={() => decide()}>{matches.length === 1 ? 'Not this one' : 'None of these'}, it is a new shop</button></>}
        <a className="link text-sm" href={mapsLink(current.shop)} target="_blank" rel="noreferrer">Open the listed shop in Google Maps</a>
        {changing && <button type="button" className="link text-sm" onClick={() => setChanging(false)}>Cancel</button>}
      </div>
    </section>
  );
};
