// Čištění jména dítěte z importu rozsudku/dohody.
//
// Extraktory (AI i starší verze parseru) občas do pole jména uložily
// celou větu z výroku, např. „Jan Novák, Jan se svěřuje do společné
// péče rodičů tak…“. Takové jméno se pak zobrazovalo v kartě
// „Děti v prostoru“. Tady je jediné čištění pro import i zobrazení:
// jméno je úvodní řada slov s velkým písmenem (jméno, případně druhé
// jméno a příjmení), zbytek věty se do jména nikdy nedostane.
// Uložená data se tím nemaží — zobrazení je jen očistí a nový import
// záznam přepíše čistým jménem.

const NAME_TOKEN = /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:[-'][A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)?$/;
const NAME_PARTICLE = /^(de|del|della|van|von|der|den|ten|ter|la|le|di|da|dos|das)$/i;

// Začátky vedlejších vět a údajů, které do jména nepatří.
const TAIL_RE =
  /\s+(?:se\s+svěřuje|svěřuje\s+se|se\s+svěřují|nar\.?|narozen[áéíóúý]?|dne|bytem|zastoupen[áýé]?|v\s+péči|do\s+(?:společné|střídavé|výlučné|výhradní)\s+péče|do\s+péče|k\s+rukám|rodičům|rodičů).*/i;

export interface CleanChildName {
  firstName: string;
  lastName: string;
  fullName: string;
}

/** Očistí surové jméno dítěte na jméno + příjmení (jen jména, žádná věta). */
export function cleanChildName(raw: unknown): CleanChildName {
  const text = String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(TAIL_RE, '')
    .trim();
  // Za čárkou už pokračuje věta („Jan Novák, Jan se svěřuje…“).
  const beforeComma = text.split(',')[0].trim();
  const tokens = beforeComma
    .split(' ')
    .map((t) => t.replace(/^[("„]+|[)"“.]+$/g, ''))
    .filter(Boolean);

  const nameTokens: string[] = [];
  for (const token of tokens) {
    if (NAME_TOKEN.test(token) || (nameTokens.length > 0 && NAME_PARTICLE.test(token))) {
      nameTokens.push(token);
      // Jméno + druhé jméno + příjmení stačí; víc slov už je věta.
      if (nameTokens.length >= 4) break;
      continue;
    }
    break;
  }

  // Záloha pro jména psaná malými písmeny: první dvě slova bez věty.
  const picked = nameTokens.length > 0 ? nameTokens : tokens.slice(0, 2);
  const firstName = picked[0] || '';
  const lastName = picked.slice(1).join(' ');
  return { firstName, lastName, fullName: picked.join(' ') };
}

/**
 * Jméno dítěte pro zobrazení ze uložených polí. Ošetří i starší špatná
 * data, kde příjmení obsahuje větu z výroku — zobrazí jen jména.
 */
export function displayChildName(child: { firstName?: unknown; lastName?: unknown } | null | undefined): string {
  if (!child) return '';
  const combined = `${String(child.firstName ?? '')} ${String(child.lastName ?? '')}`.trim();
  return cleanChildName(combined).fullName || combined;
}

/** Projekce dítěte s očištěným jménem pro odpovědi API (data v DB se nemění). */
export function projectChildName<T extends { firstName?: unknown; lastName?: unknown }>(child: T): T {
  const clean = cleanChildName(`${String(child.firstName ?? '')} ${String(child.lastName ?? '')}`);
  if (!clean.fullName) return child;
  return { ...child, firstName: clean.firstName, lastName: clean.lastName };
}
