# Lokální ML fallback importu rozsudku

Když externí AI analýza rozsudku/dohody o péči selže nebo není nakonfigurovaná,
import dál funguje ve třech krocích:

1. **Deterministický parser** — dokument se nejdřív rozdělí na hlavičku, výrok,
   odůvodnění a poučení. Údaje (péče včetně společné, rozvrh sudý/lichý týden
   s intervaly i přes noc, předání, výživné, dlužné výživné, informační
   povinnost) se čtou **jen z výroku**; odůvodnění s návrhy rodičů, dočasnými
   dohodami a částkami pro jiné děti se pro údaje nepoužívá a neposílá se ani
   externí AI. Soud, značky, dítě a rodiče se čtou z hlavičky, datum rozsudku
   z podpisového bloku. Jeho ověřené hodnoty mají přednost.
2. **Lokální strojové učení** — multinomial Naive Bayes klasifikátor vět
   (`src/services/judgmentMlFallback.ts`) určí téma věty (péče, rozvrh,
   předání, výživné, dluh, prázdniny, Vánoce, Velikonoce, léto, informační
   povinnost, další povinnosti) a z věty se úzkým vzorem vytáhne hodnota.
3. **Kontrola uživatelem** — vše od ML je `NEEDS_REVIEW` se zdrojem
   `LOCAL_ML`, jistotou nejvýše 0,79 a citací zdrojové věty. ML nikdy
   nepřepisuje existující hodnotu a slabý/nerozhodný signál se nepoužije.

## Soukromí a učení

- Trénovací věty jsou výhradně syntetické formulace v
  `src/data/judgmentMlTraining.ts`. Žádný skutečný dokument ani osobní údaj.
- Model se při běhu **neučí z dokumentů uživatelů** a nic se kvůli fallbacku
  neposílá dalšímu poskytovateli. Běží na serveru portálu.
- Budoucí zlepšení modelu smí používat jen syntetická data, případně
  anonymizovaná data s výslovným souhlasem a odbornou revizí.

## Pravdivé hranice

- Je to malý klasifikátor vět, ne velký jazykový model. Rozumí tématu věty,
  ne právnímu významu celého rozhodnutí.
- Identitu dítěte ani rodičů ML nedoplňuje — tam by chyba byla nejhorší.
- Naskenovaný dokument bez textové vrstvy ML nepřečte; OCR dál potřebuje
  schválený AI model, jinak portál pravdivě požádá o ruční vložení textu.
- Doplněné údaje se před importem vždy kontrolují v modalu.
