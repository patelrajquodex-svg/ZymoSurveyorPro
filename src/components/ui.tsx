import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useApp } from '../store/AppContext';
import { Figure } from './Figure';
import type { FigureName } from './Figure';

export const Icon: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => (
  <i className={`bi bi-${name} ${className}`} aria-hidden="true" />
);

export const Toasts: React.FC = () => {
  const { toasts, closeToast } = useApp();
  return (
    <div className="fixed right-4 top-3 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" role="status">
      <AnimatePresence initial={false}>
      {toasts.map((t) => (
        <m.div
          key={t.id}
          layout
          initial={{ opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: 48, transition: { duration: 0.18 } }}
          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          className={`overflow-hidden rounded border shadow-lg ${t.kind === 'error' ? 'toast bad' : 'toast'}`}
        >
          <div className="flex items-start gap-2 px-3 py-2.5 text-[.95rem]">
            <Icon name={t.kind === 'error' ? 'exclamation-circle-fill' : 'check-circle-fill'} />
            <span className="flex-1">{/\. /.test(t.text) ? t.text : t.text.replace(/\.$/, '')}</span>
            <button type="button" aria-label="Close message" onClick={() => closeToast(t.id)}>
              <Icon name="x-lg" className="text-xs" />
            </button>
          </div>
          <div className="toast-bar h-[3px]" />
        </m.div>
      ))}
      </AnimatePresence>
    </div>
  );
};

export const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, footer, wide }) => {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const titleId = useId();
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea,a[href]') ?? []);
    (focusable()[1] ?? focusable()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (Array.from(document.querySelectorAll('[role=dialog]')).at(-1) !== box.current) return;
      if (e.key === 'Escape') close.current();
      // Ctrl+Enter presses the main button, except one that has to be held.
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.repeat) {
        const main = Array.from(box.current?.querySelectorAll<HTMLButtonElement>('.btn-primary, .btn-danger') ?? []).at(-1);
        if (main && !main.disabled && !main.classList.contains('hold')) { e.preventDefault(); main.click(); }
      }
      if (e.key !== 'Tab') return;
      const list = focusable();
      const edge = e.shiftKey ? list[0] : list[list.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? list[list.length - 1] : list[0])?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      before?.focus();
    };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-3 py-7" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`modal-in mx-auto w-full rounded-2xl shadow-2xl ${wide ? 'max-w-[800px]' : 'max-w-[500px]'}`} style={{ background: 'var(--surface)' }}>
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid var(--line)' }}>
          <h2 id={titleId} className="text-xl font-medium">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="muted px-1 text-lg">
            <Icon name="x-lg" />
          </button>
        </div>
        <div className="p-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-4 py-3" style={{ borderTop: '1px solid var(--line)' }}>{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export const Confirm: React.FC<{ text: string; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo?: () => void; onClose: () => void }> = ({ text, yes, no = 'Cancel', danger, onYes, onNo, onClose }) => (
  <Modal
    title="Confirm Action"
    onClose={onClose}
    footer={
      <>
        <button type="button" className={`btn ${onNo ? 'btn-danger' : 'btn-secondary'}`} onClick={onNo ?? onClose}>{no}</button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onYes}>{yes}</button>
      </>
    }
  >
    {text}
  </Modal>
);

export const Info: React.FC<{ title: string; text: string; onClose: () => void }> = ({ title, text, onClose }) => (
  <Modal title={title} onClose={onClose} wide footer={<button type="button" className="btn btn-outline" onClick={onClose}>Close</button>}>
    {text}
  </Modal>
);

/** With a figure it fills an empty page or panel; without one it is a short note inside a list. */
export const Empty: React.FC<{ title: string; text?: string; icon?: string; figure?: FigureName }> = ({ title, text, icon = 'inbox', figure }) => figure ? (
  <div className="flex flex-col items-center px-4 py-8 text-center">
    <Figure name={figure} className="w-[220px]" />
    <p className="mt-2 text-lg font-medium">{title}</p>
    {text && <p className="muted max-w-[34ch]">{text}</p>}
  </div>
) : (
  <div className="flex items-center gap-3 px-3 py-3">
    <Icon name={icon} className="muted text-lg" />
    <div className="min-w-0">
      <p className="font-medium">{title}</p>
      {text && <p className="muted text-sm">{text}</p>}
    </div>
  </div>
);

export const PageHead: React.FC<{ title: string; text?: string; aside?: React.ReactNode }> = ({ title, text, aside }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div className="max-w-[46rem]">
      <h1 className="title">{title}</h1>
      {text && <p className="sub mt-1">{text}</p>}
    </div>
    {aside && <div className="flex flex-wrap items-center gap-2 text-sm">{aside}</div>}
  </div>
);

export const Field: React.FC<{ label: string; children: React.ReactElement<{ id?: string }>; className?: string }> = ({ label, children, className = '' }) => {
  const id = useId();
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      {React.cloneElement(children, { id })}
    </div>
  );
};

type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & { options: (string | [string, string])[]; onChange: (value: string) => void };
export const Select: React.FC<SelectProps> = ({ options, onChange, className = '', ...rest }) => (
  <select {...rest} className={`field ${className}`} onChange={(e) => onChange(e.target.value)}>
    {options.map((o) => {
      const [value, text] = typeof o === 'string' ? [o, o] : o;
      return <option key={value} value={value}>{text}</option>;
    })}
  </select>
);

const MAX_FILE = 5 * 1024 * 1024;
/** Reads an image (scaled down so it fits in browser storage) or, when allowed, a small video. */
export async function readMedia(file: File, allowVideo = false): Promise<{ data: string; type: 'image' | 'video' }> {
  if (file.size > MAX_FILE) throw new Error('The file is larger than 5 MB.');
  if (allowVideo && file.type.startsWith('video/')) {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('The file could not be read.'));
      reader.readAsDataURL(file);
    });
    return { data, type: 'video' };
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL('image/webp', 0.8), type: 'image' };
}

export const FileField: React.FC<{ id?: string; onData: (data: string, type: 'image' | 'video') => void; video?: boolean; label?: string; disabled?: boolean }> = ({ id, onData, video, label, disabled }) => {
  const { toast } = useApp();
  return (
    <input
      id={id}
      type="file"
      aria-label={label}
      disabled={disabled}
      accept={`image/jpeg,image/png,image/webp${video ? ',video/mp4,video/webm' : ''}`}
      className="field"
      onChange={async (e) => {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return onData('', 'image');
        try {
          const media = await readMedia(file, video);
          onData(media.data, media.type);
        } catch (error) {
          input.value = '';
          onData('', 'image');
          toast(error instanceof Error ? error.message : 'The file could not be read.', 'error');
        }
      }}
    />
  );
};

export const Avatar: React.FC<{ initials: string; image: string; className?: string }> = ({ initials, image, className = 'h-9 w-9 rounded-[10px]' }) =>
  image ? (
    <img src={image} alt="" className={`${className} object-cover`} />
  ) : (
    <span className={`${className} inline-flex shrink-0 items-center justify-center text-[.95rem] font-semibold`} style={{ background: 'var(--tint-strong)', color: 'var(--accent)' }}>{initials}</span>
  );

const TICKET_BADGE: Record<string, string> = { Open: 'b-blue', 'In progress': 'b-amber', Pending: 'b-amber', Resolved: 'b-green', Closed: 'b-grey' };
export const ticketBadge = (status: string) => `badge ${TICKET_BADGE[status] ?? 'b-grey'}`;
export const decisionBadge = (d: string) => `badge ${d === 'Approved' ? 'b-green' : d === 'Rejected' ? 'b-red' : 'b-grey'}`;
