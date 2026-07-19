import { getLocale } from 'next-intl/server';
import { setLocaleAction } from '@/server/actions/settings-actions';

/** Toggles ar/en; persists to cookie + user record (server action). */
export async function LangSwitcher() {
  const locale = await getLocale();
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <form action={setLocaleAction}>
      <input type="hidden" name="locale" value={other} />
      <button
        type="submit"
        className="min-h-11 rounded-lg px-3 text-sm font-semibold text-navy-100 hover:bg-navy-800 hover:text-white"
      >
        {other === 'ar' ? 'العربية' : 'English'}
      </button>
    </form>
  );
}
