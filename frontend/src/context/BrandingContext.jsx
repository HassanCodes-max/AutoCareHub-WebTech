import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { brandingApi, mediaUrl } from '../services/api';

const BrandingContext = createContext({ logoUrl: '', heroImageUrl: '', loaded: false, refresh: () => {}, apply: () => {} });
const DEFAULT_FAVICON = '/favicon.svg';

function setFavicon(href) {
  const link = document.querySelector('link[rel="icon"]');
  if (!link) return;
  link.href = href || DEFAULT_FAVICON;
  link.type = href ? '' : 'image/svg+xml';
}

/**
 * Single source of truth for the site logo and landing-page hero image, managed by admins in
 * Admin > Settings. Every logo in the app reads from here, so an upload updates them all.
 */
export function BrandingProvider({ children }) {
  const [branding, setBranding] = useState({ logoUrl: '', heroImageUrl: '' });
  const [loaded, setLoaded] = useState(false);

  const apply = useCallback((data) => {
    const next = { logoUrl: mediaUrl(data?.logoUrl), heroImageUrl: mediaUrl(data?.heroImageUrl) };
    setBranding(next);
    setFavicon(next.logoUrl);
  }, []);

  const refresh = useCallback(
    () =>
      brandingApi
        .get()
        .then((res) => apply(res.data))
        .catch(() => {
          // Branding is cosmetic: the built-in logo is used if it cannot be loaded.
        })
        .finally(() => setLoaded(true)),
    [apply]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...branding, loaded, refresh, apply }), [branding, loaded, refresh, apply]);
  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  return useContext(BrandingContext);
}
