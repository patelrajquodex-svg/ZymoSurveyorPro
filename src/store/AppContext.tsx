import React, { createContext, useCallback, useContext, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { SUPER_ADMINS } from '../auth/superAdmins';
import { newId, nowIso } from '../data/model';
import { cue } from '../feel';
import { createSeed, upgrade } from '../data/seed';
import type { Database, UserRole } from '../data/types';

export interface Session {
  role: UserRole;
  userId: string;
  email: string;
  loginId: string;
}

export interface CurrentUser {
  id: string;
  role: UserRole;
  roleLabel: 'Validator' | 'Admin' | 'Super Admin';
  first: string;
  name: string;
  email: string;
  initials: string;
  avatar: string;
}

interface Toast {
  id: string;
  text: string;
  kind: 'success' | 'error';
  undo?: () => void;
}

interface AuditInput {
  module: string;
  action: string;
  details?: string;
}

interface AppContextType {
  db: Database;
  /** Changes a copy of the data, saves it, and writes an audit record when one is given. */
  act: (change: (draft: Database) => void, audit?: AuditInput) => void;
  user: CurrentUser | null;
  signIn: (session: Omit<Session, 'loginId'>, remember: boolean) => void;
  failSignIn: (username: string, role: string, reason: string) => void;
  signOut: () => void;
  avatars: Record<string, string>;
  setAvatar: (id: string, image: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toasts: Toast[];
  /** With `undo`, the message offers it for a few seconds and shows how long is left. */
  toast: (text: string, kind?: Toast['kind'], undo?: () => void) => void;
  closeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);
const DB_KEY = 'zymo_portal_db_v2';
const SESSION_KEY = 'zymo_portal_session';
const DOOR_KEY = 'zymo_portal_door';
/** The login page this browser used last, so signing out returns to the right one. */
export const lastDoor = () => { try { return localStorage.getItem(DOOR_KEY) === 'super' ? '/slogin' : '/login'; } catch { return '/login'; } };
const THEME_KEY = 'zymo_theme';
const AVATAR_KEY = 'zymo_portal_avatars';
const DEVICE = 'This browser';

function read<T>(store: Storage, key: string): T | null {
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(store: Storage, key: string, value: unknown): boolean {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const ROLE_LABEL = { validator: 'Validator', admin: 'Admin', super_admin: 'Super Admin' } as const;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<Database>(() => { const saved = read<Database>(localStorage, DB_KEY); return saved ? upgrade(saved) : createSeed(); });
  const [session, setSession] = useState<Session | null>(() => read<Session>(sessionStorage, SESSION_KEY) ?? read<Session>(localStorage, SESSION_KEY));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (read<string>(localStorage, THEME_KEY) === 'dark' ? 'dark' : 'light'));
  const [avatars, setAvatars] = useState<Record<string, string>>(() => read<Record<string, string>>(localStorage, AVATAR_KEY) ?? {});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const latest = useRef(db);

  const closeToast = useCallback((id: string) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (text: string, kind: Toast['kind'] = 'success', undo?: () => void) => {
      const id = newId('TS', 6);
      if (kind === 'error') cue('problem');
      setToasts((list) => [...list.slice(-2), { id, text, kind, undo }]);
    },
    []
  );

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    write(localStorage, THEME_KEY, theme);
  }, [theme]);

  const user = useMemo<CurrentUser | null>(() => {
    if (!session) return null;
    const account = session.role === 'super_admin' ? SUPER_ADMINS.find((a) => a.id === session.userId) : db.people.find((p) => p.id === session.userId && p.active);
    if (!account) return null;
    return {
      id: account.id,
      role: session.role,
      roleLabel: ROLE_LABEL[session.role],
      first: account.first,
      name: `${account.first} ${account.last}`.trim(),
      email: account.email,
      initials: `${account.first[0] ?? ''}${account.last[0] ?? ''}`.toUpperCase(),
      avatar: avatars[account.id] ?? '',
    };
  }, [session, db.people, avatars]);

  const commit = useCallback(
    (change: (draft: Database) => void) => {
      const draft = structuredClone(latest.current);
      change(draft);
      latest.current = draft;
      setDb(draft);
      if (!write(localStorage, DB_KEY, draft)) toast('This browser is out of storage space, so the change will be lost on reload.', 'error');
    },
    [toast]
  );

  const actor = user ? `${user.role.replace('_', '')} (${user.id})` : '';
  const act = useCallback<AppContextType['act']>(
    (change, audit) =>
      commit((draft) => {
        change(draft);
        if (audit) draft.audit.unshift({ id: newId('AU', 8), at: nowIso(), status: 'Success', actor, details: 'Portal action completed.', ...audit });
      }),
    [commit, actor]
  );

  const signIn: AppContextType['signIn'] = (next, remember) => {
    const full = { ...next, loginId: newId('LG', 8) };
    commit((d) => {
      d.logins.unshift({ id: full.loginId, ok: true, user: next.email, role: ROLE_LABEL[next.role], session: 'Session', userId: next.userId, at: nowIso(), ip: '-', device: DEVICE, reason: '' });
      const p = d.people.find((x) => x.id === next.userId);
      if (p) p.lastLogin = nowIso();
      d.audit.unshift({ id: newId('AU', 8), at: nowIso(), module: 'auth', action: 'Login', status: 'Success', actor: `${next.role.replace('_', '')} (${next.userId})`, details: 'Signed in.' });
    });
    write(remember ? localStorage : sessionStorage, SESSION_KEY, full);
    try { localStorage.setItem(DOOR_KEY, next.role === 'super_admin' ? 'super' : 'staff'); } catch { /* falls back to the staff login */ }
    setSession(full);
  };

  const failSignIn: AppContextType['failSignIn'] = (username, role, reason) =>
    commit((d) => {
      d.logins.unshift({ id: newId('LG', 8), ok: false, user: username, role, session: '', userId: '', at: nowIso(), ip: '-', device: DEVICE, reason });
    });

  const signOut = () => {
    act((d) => {
      const record = d.logins.find((x) => x.id === session?.loginId);
      if (record) record.session = 'Revoked';
    }, { module: 'auth', action: 'Logout', details: 'Signed out.' });
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    // Whoever signs in next must not be able to take back this person's step.
    setToasts((list) => list.filter((t) => !t.undo));
  };

  const setAvatar = (id: string, image: string) => {
    const next = { ...avatars, [id]: image };
    setAvatars(next);
    if (!write(localStorage, AVATAR_KEY, next)) toast('That image is too large to keep in this browser.', 'error');
  };

  return (
    <AppContext.Provider
      value={{ db, act, user, signIn, failSignIn, signOut, avatars, setAvatar, theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), toasts, toast, closeToast }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used within AppProvider');
  return value;
}

/** For pages behind the login, where a user always exists. */
export function useUser(): CurrentUser {
  const { user } = useApp();
  if (!user) throw new Error('useUser must be used on a signed-in page');
  return user;
}
