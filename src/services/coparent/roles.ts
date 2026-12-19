// Práva rolí členů CoParent prostoru (19. 12. 2026).
// Rodič/Otec/Matka = plná rodičovská práva. Mediátor a advokát/právní
// zástupce mají jen čtení a komunikaci (zprávy, strukturované žádosti) —
// nesmí spravovat členy ani pozvánky, přidávat děti/dohody/obsah,
// rozhodovat o žádostech a výdajích ani měnit nastavení prostoru.
// Vymáhá se na backendu (CoParentService.assertParent), ne jen v UI.
// Neznámá role = omezená (fail-closed).

export const COPARENT_PARENT_ROLES = ['PARENT', 'FATHER', 'MOTHER'] as const;
export const COPARENT_RESTRICTED_ROLES = ['MEDIATOR', 'LAWYER'] as const;

export function isParentRole(role: unknown): boolean {
  return (COPARENT_PARENT_ROLES as readonly string[]).includes(String(role || ''));
}

/** Pravdivý popis práv role pro UI a manuál — musí odpovídat backendu. */
export function coparentRoleRightsText(role: unknown): string {
  return isParentRole(role)
    ? 'Plná rodičovská práva: čtení, komunikace, děti, kalendář, výdaje, dohody, pozvánky i správa členů.'
    : 'Jen čtení a komunikace (zprávy a žádosti). Bez správy členů a pozvánek, bez přidávání a mazání dětí a dohod a bez rozhodování o žádostech a výdajích.';
}
