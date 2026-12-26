import type { Database, Payment, Person } from './types';

export const isUpi = (id: string) => /^[\w.-]{2,}@[a-z][\w.-]+$/i.test(id.trim());

/** The text inside a UPI QR code. Scanning it fills in the payee, amount and note; the payer still checks the name and enters the PIN. */
export const upiLink = (p: Payment, name: string) =>
  `upi://pay?pa=${p.upi}&pn=${encodeURIComponent(name)}&am=${p.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Zymo ${p.id}`)}`;

/** Why this request must not be paid yet, or '' when its UPI ID is the approved one. */
export function upiProblem(p: Payment, person?: Person) {
  if (!isUpi(p.upi)) return 'This is not a valid UPI ID. Mark the request as failed and ask for a new one.';
  const same = person?.upi.trim().toLowerCase() === p.upi.toLowerCase();
  if (person?.upiStatus === 'APPROVED' && same) return '';
  if (person?.upiStatus === 'APPROVED') return `This is not the UPI ID you approved for this person (${person.upi}). Check with them before you approve the new one.`;
  if (person?.upiStatus === 'REJECTED' && same) return 'You rejected this UPI ID earlier.';
  return 'You have not approved this UPI ID yet.';
}

export const UTR = /^\d{12}$/;
export const utrUsedBy = (db: Database, utr: string, id: string) => db.payments.find((p) => p.utr === utr && p.id !== id);
