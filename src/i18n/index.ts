import type { LanguageCode } from '../types';
import type { DictionaryMap, TranslationDict } from './types';
import { en } from './en';
import { te } from './te';
import { hi } from './hi';
import { ta } from './ta';
import { kn } from './kn';
import { ml } from './ml';

export const DICTIONARIES: DictionaryMap = {
  en,
  te,
  hi,
  ta,
  kn,
  ml,
};

export const LANGUAGE_LIST: { code: LanguageCode; nativeName: string; englishName: string; regionHint: string }[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', regionHint: 'All India' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', regionHint: 'AP & Telangana' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', regionHint: 'North & Central' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', regionHint: 'Tamil Nadu' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', regionHint: 'Karnataka' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', regionHint: 'Kerala' },
];

export function getDict(lang: LanguageCode): TranslationDict {
  return DICTIONARIES[lang] || DICTIONARIES.en;
}
