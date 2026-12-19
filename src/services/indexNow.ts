// IndexNow: okamžité oznámení nových/změněných URL vyhledávačům
// (Seznam.cz, Bing, Yandex a další účastníci protokolu IndexNow).
// Klíč je veřejný ověřovací soubor na kořeni webu, není to tajemství.
export const INDEXNOW_KEY = '7129ae41704b4c85885cb101cdcc4425';
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`;
export const INDEXNOW_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://search.seznam.cz/indexnow',
] as const;

export function indexNowPayload(host: string, urlList: string[]) {
  return { host, key: INDEXNOW_KEY, keyLocation: `https://${host}${INDEXNOW_KEY_PATH}`, urlList };
}
