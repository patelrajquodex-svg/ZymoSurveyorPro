import React, { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { cue } from '../feel';
import { CodeCells } from './Touch';
import { TOTP_DIGITS, generateSecret, loadSecret, otpauthUri, saveSecret, verifyTotp } from '../auth/totp';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 30_000;

const QrCode: React.FC<{ value: string }> = ({ value }) => {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    let d = '';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
      }
    }
    return { size: count + 8, path: d };
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR code for Google Authenticator"
      className="w-44 h-44 rounded border "
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
};

export const AuthenticatorStep: React.FC<{ email: string; onVerified: () => void; onBack: () => void }> = ({
  email,
  onVerified,
  onBack,
}) => {
  const [enrolledSecret] = useState(() => loadSecret(email));
  const [newSecret] = useState(generateSecret);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [checking, setChecking] = useState(false);
  const [passed, setPassed] = useState(false);
  const [tries, setTries] = useState(0);

  const isSetup = !enrolledSecret;
  const secret = enrolledSecret ?? newSecret;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    const wait = Math.ceil((lockedUntil - Date.now()) / 1000);
    if (wait > 0) {
      setError(`Too many incorrect codes. Try again in ${wait} seconds.`);
      return;
    }
    setChecking(true);
    try {
      if (await verifyTotp(secret, code)) {
        if (isSetup) saveSecret(email, secret);
        setPassed(true);
        cue('unlocked');
        // Let the cells turn green before the page changes.
        setTimeout(onVerified, 480);
        return;
      }
      setCode('');
      setTries((n) => n + 1);
      cue('problem');
      if (failures + 1 >= MAX_ATTEMPTS) {
        setFailures(0);
        setLockedUntil(Date.now() + LOCK_MS);
        setError(`Too many incorrect codes. Try again in ${LOCK_MS / 1000} seconds.`);
      } else {
        setFailures(failures + 1);
        setError('Incorrect code. Enter the latest code from Google Authenticator.');
      }
    } catch {
      setError('This browser could not check the code. Open the portal over https or on localhost.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">
          {isSetup ? 'Set up Google Authenticator' : 'Google Authenticator'}
        </h2>
        <p className="text-sm muted mt-1">
          {isSetup
            ? 'In the app, tap +, scan this QR code, then enter the code it shows.'
            : `Enter the ${TOTP_DIGITS}-digit code shown for Zymo Portal in the app.`}
        </p>
        <p className="text-sm font-medium mt-1 break-all">{email}</p>
      </div>

      {isSetup && (
        <div>
          <QrCode value={otpauthUri(email, secret)} />
          <p className="text-sm muted mt-2">
            Can&apos;t scan? Enter this setup key:
          </p>
          <code data-testid="setup-key" className="block text-sm break-all select-all">
            {secret.match(/.{4}/g)?.join(' ')}
          </code>
        </div>
      )}

      <div>
        <label
          htmlFor="totp-code"
          className="label"
        >
          Authenticator code
        </label>
        <CodeCells code={code} length={TOTP_DIGITS} tries={tries} state={passed ? 'ok' : error && !code ? 'wrong' : ''}><input
          id="totp-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          value={code}
          onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, TOTP_DIGITS)); setError(''); }}
          aria-invalid={error !== ''}
          aria-describedby="totp-error"
        /></CodeCells>
        <p id="totp-error" role="alert" className="mt-1.5 text-sm text-[var(--danger)]">
          {error}
        </p>
      </div>

      <button
        type="submit"
        disabled={code.length !== TOTP_DIGITS || checking || passed}
        className="btn btn-primary w-full"
      >
        Verify and login
      </button>

      <button type="button" onClick={onBack} className="link text-sm font-medium">
        Back
      </button>
    </form>
  );
};
