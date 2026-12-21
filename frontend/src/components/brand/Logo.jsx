import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBranding } from '../../context/BrandingContext';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#22C55E" />
      <path
        d="M14 38l4-11a5 5 0 0 1 4.7-3.3h18.6A5 5 0 0 1 46 27l4 11v8a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-2H21v2a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"
        fill="#101D32"
      />
      <circle cx="22" cy="38" r="3" fill="#22C55E" />
      <circle cx="42" cy="38" r="3" fill="#22C55E" />
    </svg>
  );
}

/** The uploaded logo when an admin has set one, otherwise the built-in mark. */
export function BrandMark({ className = 'h-9 w-9' }) {
  const { logoUrl } = useBranding();
  const [failedUrl, setFailedUrl] = useState('');
  if (logoUrl && failedUrl !== logoUrl) {
    return <img src={logoUrl} alt="" className={`${className} rounded-lg object-contain`} onError={() => setFailedUrl(logoUrl)} />;
  }
  return <LogoMark className={className} />;
}

export default function Logo({ to = '/', light = false, compact = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="AutoCare Hub home">
      <BrandMark />
      {!compact && (
        <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-heading'}`}>
          AutoCare<span className="text-brand-500"> Hub</span>
        </span>
      )}
    </Link>
  );
}
