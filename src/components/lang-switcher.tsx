import { getLocale } from 'next-intl/server';
import { setLocaleAction } from '@/server/actions/settings-actions';
import { IconGlobe } from './icons';

const VARIANTS = {
  /** For the dark sidebar */
  dark: 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm font-medium text-ink-300 transition-colors duration-150 hover:bg-white/5 hover:text-white',
  /** For light headers / public pages */
  light:
    'flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-ink-600 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900'
} as const;

/** Toggles ar/en; persists to cookie + user record (server action). */
export async function LangSwitcher({ variant = 'light' }: { variant?: keyof typeof VARIANTS }) {
  const locale = await getLocale();
  const other = locale === 'ar' ? 'en' : 'ar';
  const label = other === 'ar' ? 'العربية' : 'English';
  return (
    <form action={setLocaleAction} className={variant === 'dark' ? 'w-full' : ''}>
      <input type="hidden" name="locale" value={other} />
      <button type="submit" className={VARIANTS[variant]} lang={other} dir={other === 'ar' ? 'rtl' : 'ltr'}>
        <IconGlobe className={variant === 'dark' ? 'h-5 w-5 text-ink-400' : 'h-5 w-5'} />
        {label}
      </button>
    </form>
  );
}
