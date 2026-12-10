import React, { useEffect, useRef } from 'react';
import { X, Check, Upload, ImageIcon, FileText } from 'lucide-react';

/* ───────── Modal / Sheet ───────── */
export const Sheet: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  label?: string;
}> = ({ open, onClose, children, size = 'md', label }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size];

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm animate-fadeIn" onClick={onClose} />
      <div className={`relative w-full ${w} max-h-[95vh] sm:max-h-[92vh] overflow-y-auto bg-paper rounded-t-[28px] sm:rounded-[28px] shadow-2xl animate-sheet safe-bottom`}>
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-[#CFCFC8]" />
        </div>
        <button
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-line flex items-center justify-center hover:border-ink transition"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </div>
    </div>
  );
};

/* ───────── Stepper ───────── */
export const Stepper: React.FC<{ steps: string[]; current: number }> = ({ steps, current }) => (
  <div>
    <div className="flex items-center gap-1.5">
      {steps.map((_, i) => (
        <div key={i} className="h-1 flex-1 rounded-full bg-line overflow-hidden">
          <div className={`h-full bg-ink transition-all duration-500 ${i <= current ? 'w-full' : 'w-0'}`} />
        </div>
      ))}
    </div>
    <div className="mt-3 flex items-center justify-between text-xs">
      <span className="font-semibold text-ink">
        Étape {current + 1} sur {steps.length} · {steps[current]}
      </span>
      <span className="text-muted">{Math.round(((current + 1) / steps.length) * 100)} %</span>
    </div>
  </div>
);

/* ───────── Field ───────── */
export const Field: React.FC<{
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, hint, required, error, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="field-label">
      {label} {required && <span className="text-danger">*</span>}
    </span>
    {children}
    {error ? <p className="mt-1.5 text-xs font-medium text-danger">{error}</p> : hint && <p className="field-hint">{hint}</p>}
  </label>
);

/* ───────── Segmented choice ───────── */
export function Choice<T extends string>({
  value,
  onChange,
  options,
  cols = 3,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; sub?: string; icon?: React.ReactNode }[];
  cols?: number;
}) {
  return (
    <div className={`grid gap-2.5`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            type="button"
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`relative text-left rounded-2xl border px-4 py-3.5 transition-all ${
              active ? 'border-ink bg-ink text-white shadow-lg' : 'border-line bg-white hover:border-ink'
            }`}
          >
            {o.icon && <div className="mb-2">{o.icon}</div>}
            <div className="text-sm font-semibold">{o.label}</div>
            {o.sub && <div className={`text-xs mt-0.5 ${active ? 'text-white/70' : 'text-muted'}`}>{o.sub}</div>}
            {active && (
              <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-saffron text-ink flex items-center justify-center">
                <Check className="w-3 h-3" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Upload tile ───────── */
export const UploadTile: React.FC<{
  label: string;
  hint: string;
  value?: string;
  onFile: (f: File) => void;
  onRemove?: () => void;
  accept?: string;
  aspect?: string;
  error?: boolean;
  capture?: boolean;
}> = ({ label, hint, value, onFile, onRemove, accept = 'image/*', aspect = 'aspect-[4/3]', error, capture }) => {
  const ref = useRef<HTMLInputElement>(null);
  const isImage = value?.startsWith('data:image') || value?.startsWith('http');
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className={`group relative w-full ${aspect} rounded-2xl border-2 border-dashed overflow-hidden text-left transition-all ${
          value ? 'border-trust bg-white' : error ? 'border-danger bg-danger/5' : 'border-line bg-white hover:border-ink'
        }`}
      >
        <input
          ref={ref}
          type="file"
          accept={accept}
          {...(capture ? { capture: 'user' as any } : {})}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = '';
          }}
        />
        {value && isImage ? (
          <>
            <img src={value} alt={label} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-ink/80 to-transparent flex items-center justify-between">
              <span className="text-white text-xs font-semibold flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-trust flex items-center justify-center"><Check className="w-2.5 h-2.5" strokeWidth={3} /></span>
                {label}
              </span>
              <span className="text-[11px] text-white/80 underline">Remplacer</span>
            </div>
          </>
        ) : value ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-trust">
            <FileText className="w-8 h-8" />
            <span className="text-xs font-semibold">{label} — document ajouté</span>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
            <div className="w-11 h-11 rounded-full bg-paper border border-line flex items-center justify-center group-hover:bg-ink group-hover:text-white transition">
              {accept.includes('pdf') ? <Upload className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
            </div>
            <span className="text-sm font-semibold text-ink">{label}</span>
            <span className="text-xs text-muted leading-snug">{hint}</span>
          </div>
        )}
      </button>
      {value && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label="Retirer la photo"
          className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-full bg-ink/85 hover:bg-danger text-white text-[11px] font-semibold flex items-center gap-1 shadow-md transition"
        >
          <X className="w-3 h-3" /> Retirer
        </button>
      )}
    </div>
  );
};

/* ───────── Toast ───────── */
export const Toast: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] animate-fadeUp">
      <div className="bg-ink text-white pl-4 pr-5 py-3 rounded-full shadow-2xl text-sm font-medium flex items-center gap-2.5">
        <span className="w-2 h-2 rounded-full bg-saffron" />
        {message}
      </div>
    </div>
  ) : null;
