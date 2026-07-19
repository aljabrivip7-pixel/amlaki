// Cookie-driven locale (no URL prefixes): Arabic is the default; the header
// switcher sets the cookie and persists the choice on the user record.

import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, type Locale } from '@/lib/enums';

export default getRequestConfig(async () => {
  const cookieLocale = cookies().get('locale')?.value;
  const locale: Locale = cookieLocale === 'en' ? 'en' : DEFAULT_LOCALE;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default
  };
});
