import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { RedeemRequest } from '../../data/mockData';

export const RedeemRequestsPage: React.FC = () => {
  const { redeemRequests, updateRedeemStatus } = useApp();
  const [selectedReq, setSelectedReq] = useState<RedeemRequest | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Redeem Requests</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Review payout requests, inspect transaction proof, and approve or reject UPI transfers
        </p>
      </div>

      <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
            <tr>
              <th className="px-4 py-3">Request ID</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Points</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">UPI ID</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {redeemRequests.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono font-semibold">{r.id}</td>
                <td className="px-4 py-3">{r.userName}</td>
                <td className="px-4 py-3">{r.userRole}</td>
                <td className="px-4 py-3">{r.points}</td>
                <td className="px-4 py-3 font-semibold">₹{r.amountInr}</td>
                <td className="px-4 py-3 font-mono">{r.upiId}</td>
                <td className="px-4 py-3">{r.status}</td>
                <td className="px-4 py-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReq(r)}
                    className="px-2.5 py-1 rounded border border-light-outline-strong text-label-sm"
                  >
                    Details
                  </button>
                  {r.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateRedeemStatus(r.id, 'Approved')}
                        className="px-2.5 py-1 rounded bg-brand-green text-light-on-primary font-semibold text-label-sm"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRedeemStatus(r.id, 'Rejected')}
                        className="px-2.5 py-1 rounded bg-danger-red text-white font-semibold text-label-sm"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold">Transaction Details</h3>
              <button type="button" onClick={() => setSelectedReq(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div>
                <p className="text-label-sm text-light-on-surface-muted uppercase">Request ID</p>
                <p className="font-mono font-semibold">{selectedReq.id}</p>
              </div>
              <div>
                <p className="text-label-sm text-light-on-surface-muted uppercase">User</p>
                <p className="font-medium">{selectedReq.userName}</p>
              </div>
              <div>
                <p className="text-label-sm text-light-on-surface-muted uppercase">Amount</p>
                <p className="font-bold">₹{selectedReq.amountInr}</p>
              </div>
              <div>
                <p className="text-label-sm text-light-on-surface-muted uppercase">UPI ID</p>
                <p className="font-mono">{selectedReq.upiId}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RewardSettingsPage: React.FC = () => {
  const { rewardSettings, setRewardSettings } = useApp();
  const [form, setForm] = useState(rewardSettings);

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Reward Settings</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Configure survey point values, redemption minimums, and INR conversion rates
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setRewardSettings(form);
        }}
        className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4 text-body-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-label-md mb-1">Points per Independent Survey</label>
            <input
              type="number"
              value={form.pointsPerSurvey}
              onChange={(e) => setForm({ ...form, pointsPerSurvey: Number(e.target.value) })}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Points per Shop Survey</label>
            <input
              type="number"
              value={form.pointsPerShopSurvey}
              onChange={(e) => setForm({ ...form, pointsPerShopSurvey: Number(e.target.value) })}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Minimum Redeem Points</label>
            <input
              type="number"
              value={form.minRedeemPoints}
              onChange={(e) => setForm({ ...form, minRedeemPoints: Number(e.target.value) })}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Conversion Rate (INR per Point)</label>
            <input
              type="number"
              value={form.conversionRateInr}
              onChange={(e) => setForm({ ...form, conversionRateInr: Number(e.target.value) })}
              className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
        >
          Save Reward Settings
        </button>
      </form>
    </div>
  );
};
