import React from 'react';
import { Loader2 } from 'lucide-react';

interface Props {
  label?: string;
  loading?: boolean;
  onClick: () => void;
  className?: string;
}

export const GoogleButton: React.FC<Props> = ({
  label = 'Continuer avec Google',
  loading = false,
  onClick,
  className = '',
}) => (
  <button
    type="button"
    disabled={loading}
    onClick={onClick}
    className={`w-full inline-flex items-center justify-center gap-3 rounded-full bg-white hover:bg-[#F4F4F2] text-[#1E1F21] border border-[#DCDCD6] hover:border-[#232426] px-5 py-3 text-sm sm:text-base font-semibold transition-all shadow-2xs disabled:opacity-60 ${className}`}
  >
    {loading ? (
      <Loader2 className="w-5 h-5 animate-spin text-[#B5945B]" />
    ) : (
      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.29a12 12 0 0 0 0 10.78l3.99-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
        />
      </svg>
    )}
    <span>{loading ? 'Connexion Google…' : label}</span>
  </button>
);

