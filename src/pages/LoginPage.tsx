import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { findSuperAdmin } from '../auth/superAdmins';
import { AuthenticatorStep } from '../components/AuthenticatorStep';
import { RoadScene } from '../components/Road';
import { Icon } from '../components/ui';
import { useApp } from '../store/AppContext';

const home = (role: string) => (role === 'super_admin' ? '/dashboard' : '/batches');

interface Credentials { username: string; setUsername: (v: string) => void; password: string; setPassword: (v: string) => void; remember: boolean; setRemember: (v: boolean) => void }
function useCredentials(): Credentials {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  return { username, setUsername, password, setPassword, remember, setRemember };
}

const LoginFields: React.FC<{ c: Credentials; error: string; button: string }> = ({ c, error, button }) => {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <div className="login-field">
        <Icon name="person" />
        <input aria-label="Username" placeholder="Username" autoComplete="username" required value={c.username} onChange={(e) => c.setUsername(e.target.value)} />
      </div>
      <div className="login-field">
        <Icon name="lock" />
        <input aria-label="Password" placeholder="Password" type={visible ? 'text' : 'password'} autoComplete="current-password" required value={c.password} onChange={(e) => c.setPassword(e.target.value)} />
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}><Icon name={visible ? 'eye-slash' : 'eye'} /></button>
      </div>
      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={c.remember} onChange={(e) => c.setRemember(e.target.checked)} /> Remember me</label>
      {error && <p role="alert" className="login-error">{error}</p>}
      <button type="submit" className="login-submit">{button}</button>
    </>
  );
};

/** Validators and Admins sign in here. */
export const LoginPage: React.FC = () => {
  const { db, user, signIn, failSignIn } = useApp();
  const navigate = useNavigate();
  const [role, setRole] = useState<'validator' | 'admin'>('validator');
  const [error, setError] = useState('');
  const c = useCredentials();
  if (user) return <Navigate to={home(user.role)} replace />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = role === 'admin' ? 'Admin' : 'Validator';
    const email = c.username.trim().toLowerCase();
    // There is no backend yet, so the password cannot be checked here.
    const person = db.people.find((p) => p.role === label && p.email.toLowerCase() === email);
    const problem = !person ? `No ${label.toLowerCase()} account uses this username.` : !person.active ? 'This account is inactive. Contact a Super Admin.' : '';
    setError(problem);
    if (!person || problem) return failSignIn(c.username.trim(), label, problem);
    signIn({ role, userId: person.id, email: person.email }, c.remember);
    navigate(home(role));
  };

  return (
    <div className="staff-login">
      <main className="staff-card">
        <div className="staff-photo">
          <img src="/brand/login-photo.jpg" alt="A Zymo reviewer talking with a tradesman at her desk" />
          <img src="/brand/logo-tile.png" alt="Zymo" className="staff-tile" />
        </div>
        <div className="staff-form">
          <h1 className="login-title">zymo portal</h1>
          <p className="muted mb-7 mt-2">Check survey batches before points are paid</p>
          <form onSubmit={submit} className="space-y-4">
            <div className="login-roles" role="group" aria-label="Role">
              {(['validator', 'admin'] as const).map((r) => (
                <button key={r} type="button" aria-pressed={role === r} onClick={() => { setRole(r); setError(''); }}>{r === 'admin' ? 'Admin' : 'Validator'}</button>
              ))}
            </div>
            <LoginFields c={c} error={error} button="Login" />
          </form>
        </div>
      </main>
      <div className="staff-road" aria-hidden="true" />
    </div>
  );
};

/** Super Admins have their own address and must also pass Google Authenticator. */
export const SuperLoginPage: React.FC = () => {
  const { user, signIn, failSignIn } = useApp();
  const navigate = useNavigate();
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState('');
  const c = useCredentials();
  const account = findSuperAdmin(c.username);
  if (user) return <Navigate to={home(user.role)} replace />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = account ? '' : 'No Super Admin account uses this username.';
    setError(problem);
    if (problem) return failSignIn(c.username.trim(), 'Super Admin', problem);
    setNeedsCode(true);
  };
  const verified = () => {
    if (!account) return;
    signIn({ role: 'super_admin', userId: account.id, email: account.email }, c.remember);
    navigate(home('super_admin'));
  };

  return (
    <main className="super-login">
      <div className="super-scene"><RoadScene /></div>
      <div className="super-form">
        <p className="flex items-center gap-2.5 font-medium"><img src="/brand/logo.png" alt="" className="h-6" /> zymo portal</p>
        <h1 className="login-title mt-10">The last check before points are paid</h1>
        <p className="super-sub">Super Admin login, protected by Google Authenticator</p>
        {needsCode && account ? (
          <div className="card mt-8 p-5"><AuthenticatorStep email={account.email} onVerified={verified} onBack={() => setNeedsCode(false)} /></div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4"><LoginFields c={c} error={error} button="Continue" /></form>
        )}
      </div>
    </main>
  );
};
