// Bezpečnost OAuth popup stránky (P0 směna 18. 12. 2026).
// Dřív: postMessage s tokenem na '*', nevalidovaný returnUrl (open
// redirect + injekce do href) a neescapovaná chybová hláška v HTML.

// Jen lokální cesta: začíná jedním '/', žádné '//', zpětné lomítko,
// řídicí znaky ani schéma (javascript:, https://cizi...).
export function safeLocalReturnUrl(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string') return fallback;
  const v = value.trim();
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\')) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(v)) return fallback;
  return v;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// JSON do inline <script>: '<' musí pryč, jinak '</script>' v datech
// (např. ve jménu uživatele) script předčasně ukončí.
export function jsonForInlineScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
