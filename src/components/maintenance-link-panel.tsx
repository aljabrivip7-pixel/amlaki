'use client';

// Owner dashboard panel: the tenant-facing maintenance request URL with a copy
// button and a printable QR code (generated client-side via `qrcode` — no
// external API). Tenants scan the QR from a sign in the building lobby.

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { IconExternal, IconWrench } from '@/components/icons';

export function MaintenanceLinkPanel({ url }: { url: string }) {
  const t = useTranslations('maintenance.linkPanel');
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 320, margin: 1, color: { dark: '#151A1C', light: '#ffffff' } })
      .then((data) => {
        if (active) setQr(data);
      })
      .catch(() => setQr(null));
    return () => {
      active = false;
    };
  }, [url]);

  return (
    <section className="card">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-bronze-50 text-bronze-500">
          <IconWrench className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-semibold text-ink-900">{t('title')}</h2>
          <p className="text-xs text-muted">{t('subtitle')}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qr}
            alt={t('qrAlt')}
            width={120}
            height={120}
            className="h-28 w-28 shrink-0 rounded-lg border border-line bg-white p-1"
          />
        ) : (
          <div className="h-28 w-28 shrink-0 animate-pulse rounded-lg bg-ink-100" />
        )}
        <div className="min-w-0 flex-1">
          <label className="label">{t('urlLabel')}</label>
          <div className="flex flex-wrap gap-2">
            <input readOnly value={url} dir="ltr" className="input flex-1 font-mono text-xs" />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                void navigator.clipboard.writeText(url).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? t('copied') : t('copy')}
            </button>
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              <IconExternal className="h-4 w-4" />
              {t('open')}
            </a>
          </div>
          <p className="form-hint">{t('hint')}</p>
        </div>
      </div>
    </section>
  );
}
