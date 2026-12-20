import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const RedeemPointsPage: React.FC = () => {
  const { rewardSettings, createRedeemRequest, redeemRequests } = useApp();
  const [points, setPoints] = useState(250);
  const [upiId, setUpiId] = useState('harry@okaxis');

  const availablePoints = 1450;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (points < rewardSettings.minRedeemPoints) return;
    createRedeemRequest(points, upiId);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Redeem Points</h1>
        <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
          Convert your earned validation points directly to your verified UPI ID.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Available Balance</p>
          <p className="font-display text-headline-lg font-bold text-brand-lime mt-1">
            {availablePoints} pts
          </p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Min Redeem</p>
          <p className="font-display text-headline-lg font-bold mt-1">
            {rewardSettings.minRedeemPoints} pts
          </p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <p className="text-label-sm uppercase text-light-on-surface-muted">Conversion Rate</p>
          <p className="font-display text-headline-lg font-bold mt-1">
            1 pt = ₹{rewardSettings.conversionRateInr}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
          <div>
            <label className="block text-label-md mb-1">Points to Redeem</label>
            <input
              type="number"
              min={rewardSettings.minRedeemPoints}
              max={availablePoints}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Verified UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              required
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg"
        >
          Submit Redeem Request (₹{points * rewardSettings.conversionRateInr})
        </button>
      </form>

      <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <h2 className="font-headline text-title-md font-bold mb-3">Recent Requests</h2>
        <div className="divide-y divide-light-outline dark:divide-dark-outline text-body-sm">
          {redeemRequests.map((r) => (
            <div key={r.id} className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-mono font-semibold">{r.id}</span> · {r.points} pts (₹{r.amountInr}) →{' '}
                <span className="font-mono">{r.upiId}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-label-sm bg-light-surface-muted dark:bg-dark-surface-muted">
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RewardHistoryPage: React.FC = () => {
  const { redeemRequests } = useApp();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Reward History</h1>
        <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
          Track all credited points and UPI payout transactions.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Request ID</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">UPI ID</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {redeemRequests.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono font-semibold">{r.id}</td>
                <td className="px-4 py-3">{r.points} pts</td>
                <td className="px-4 py-3 font-semibold">₹{r.amountInr}</td>
                <td className="px-4 py-3 font-mono">{r.upiId}</td>
                <td className="px-4 py-3">{r.status}</td>
                <td className="px-4 py-3 text-light-on-surface-muted">{r.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
