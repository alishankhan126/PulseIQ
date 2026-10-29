import { en } from './en';

export type TranslationKeys = typeof en;

let currentLocale: TranslationKeys = en;

export const t = (path: string, params?: Record<string, string | number>): string => {
  const keys = path.split('.');
  let value: any = currentLocale;
  for (const key of keys) {
    value = value?.[key];
  }
  if (typeof value !== 'string') return path;
  if (!params) return value;
  return Object.entries(params).reduce(
    (acc, [key, val]) => acc.replace(new RegExp(`\\{${key}\\}`, 'g'), String(val)),
    value,
  );
};

export const setLocale = (locale: TranslationKeys) => {
  currentLocale = locale;
};
