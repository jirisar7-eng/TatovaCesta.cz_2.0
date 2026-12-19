import express from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { AiService } from '../services/AiService';

import { ControlPlaneAuthorization, AGENT_ORION_IDENTITY } from '../services/controlPlaneAuthorization';
import { aiPolicyEngine } from '../services/ai/aiPolicyEngine';


const router = express.Router();

const enforceOrionAuth = (req: AuthenticatedRequest, res: express.Response, capabilityId: 'ai.chat' | 'ai.generate'): boolean => {
  try {
    const authRes = ControlPlaneAuthorization.authorizeAgentRequest({
      agentId: 'agent-orion-qa-v1',
      capabilityId,
      user: req.user,
      scope: 'ai-engine'
    });
    if (authRes.decision !== 'ALLOW') {
      res.status(403).json({ error: authRes.reason });
      return false;
    }
    return true;
  } catch (err: any) {
    res.status(403).json({ error: err.message || 'Přístup zamítnut kontrolní rovinou Sofie.' });
    return false;
  }
};


// Strict rate limiter for public AI endpoints (10 requests per hour per IP)
const aiRateLimiter = process.env.NODE_ENV === 'test' ? ((req, res, next) => next()) : rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: { error: 'Překročen limit dotazů na umělou inteligenci. Zkuste to prosím znovu za hodinu.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware to prevent oversized payloads on public AI endpoints
const aiPayloadLimiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const bodyString = JSON.stringify(req.body || {});
  // Max ~30,000 characters total per request to prevent token exhaustion
  if (bodyString.length > 30000) {
    return res.status(413).json({ error: 'Požadavek je příliš velký. Zkraťte prosím text a zkuste to znovu.' });
  }
  next();
};

/**
 * Pravdivé chyby AI pro klienta: chybějící klíč, zákaz registrem/politikou,
 * kvóta a timeout se nesmí slévat do obecné „chyby komunikace s AI“.
 */
const sendAiError = (res: express.Response, err: any, fallbackMessage: string) => {
  const msg = String(err?.message || '');
  if (msg.includes('AI_AUTH_ERROR')) {
    return res.status(503).json({
      error: 'AI není na serveru nakonfigurovaná (chybí API klíč poskytovatele). Funkce je dočasně nedostupná, zkuste to prosím později.',
      code: 'AI_AUTH_ERROR',
    });
  }
  if (msg.includes('AI_PROVIDER_UNAVAILABLE') || msg.includes('PROVIDER_UNAVAILABLE')) {
    return res.status(503).json({
      error: 'AI model není v registru povolený pro tento typ dat (citlivá/právní data smí zpracovat jen schválený model). Funkce je dočasně nedostupná.',
      code: 'AI_PROVIDER_UNAVAILABLE',
    });
  }
  if (msg.includes('AI_RATE_LIMIT') || msg.includes('429')) {
    return res.status(429).json({
      error: 'Překročen limit dotazů na AI. Zkuste to prosím znovu za chvíli.',
      code: 'AI_RATE_LIMIT',
    });
  }
  if (msg.includes('AI_TIMEOUT')) {
    return res.status(504).json({
      error: 'AI nestihla odpovědět v časovém limitu. Zkuste to prosím znovu.',
      code: 'AI_TIMEOUT',
    });
  }
  if (msg.includes('AI_PROVIDER_ERROR') || msg.includes('503')) {
    return res.status(503).json({
      error: 'AI služba je dočasně nedostupná (poskytovatelé neodpověděli). Zkuste to prosím znovu.',
      code: 'AI_PROVIDER_ERROR',
    });
  }
  return res.status(500).json({ error: fallbackMessage });
};

router.post('/generate-page', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.generate')) return;
  try {
    const { rawText, title } = req.body;
    if (!rawText) return res.status(400).json({ error: 'Chybí vstupní text.' });

    const prompt = `Jsi odborný redaktor portálu 'Táta má právo'. Z daného textu vytvoř strukturovanou stránku. Výstup MUSÍ být pouze čistý JSON kompatibilní s Puck editorem v této struktuře:
    {
      "root": { "props": { "title": "${title || 'Nový článek'}" } },
      "content": [
        { "type": "HeroBlock", "props": { "title": "...", "subtitle": "..." } },
        { "type": "TextBlock", "props": { "content": "...", "align": "left" } },
        { "type": "CallToAction", "props": { "title": "...", "buttonText": "..." } }
      ]
    }
    Text podklad: ${rawText}`;

    const responseText = await AiService.generateContent(prompt, { sensitiveData: true });

    // Extract JSON from potential markdown code blocks
    const jsonString = responseText.replace(/```json\n?|\n?```/g, '').trim();
    const parsedData = JSON.parse(jsonString);

    res.json(parsedData);
  } catch (err: any) {
    console.error('AI Page Generation Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při generování stránky pomocí AI.');
  }
});


const SERVER_SCENARIOS: Record<string, { title: string, counterpartName: string }> = {
  'predani-ditete': { title: 'Předávání dítěte u domu matky', counterpartName: 'Matka / Příbuzný' },
  'vyslech-u-soudu': { title: 'Výslech u opatrovnického soudu', counterpartName: 'Soudce / Advokát matky' },
  'jednani-ospod': { title: 'Jednání na OSPODu', counterpartName: 'Pracovnice OSPOD' }
};
// Chat endpoint for AiAssistantView, AiSimulatorView, AiFormsView
router.post('/chat', requireAuth as any, aiRateLimiter, aiPayloadLimiter, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.chat')) return;
  try {
    const { messages, mode, scenarioId } = req.body;

    // Output length / input limits
    if (messages && messages.length > 50) return res.status(400).json({ error: 'Příliš dlouhá historie konverzace.' });
    if (JSON.stringify(messages).length > 50000) return res.status(400).json({ error: 'Překročena maximální velikost zprávy.' });

    // Server-side system instruction resolution (Security Hardening: Never trust client systemPrompt!)
    let systemInstruction = 'Jsi AI asistent portálu (nejsi Sofie/Muse), centrální AI opatrovnický asistent portálu Táta má právo. Poskytuj věcné, právně podložené a konstruktivní rady v češtině se zaměřením na zájem dítěte a judikaturu Ústavního soudu.';

    if (mode === 'simulator' || scenarioId) {
      const scenarioConfig = scenarioId ? SERVER_SCENARIOS[scenarioId as string] : null;
      const cName = scenarioConfig ? scenarioConfig.counterpartName : 'protistrana';
      const sTitle = scenarioConfig ? scenarioConfig.title : 'opatrovnická komunikace';
      systemInstruction = `Simuluješ hraní rolí (roleplay) pro opatrovnický trénink otců. Tvoje role je "${cName}" ve scénáři "${sTitle}". Reaguj realisticky, provokuj mírně emočně nebo věcně tak, jak se to stává v reálné opatrovnické praxi v ČR. Odpovídaj v češtině v 2-4 větách.`;
    } else if (mode === 'forms_refine' || mode === 'forms') {
      systemInstruction = 'Jsi vysoce kvalifikovaný právní asistent pro české opatrovnické právo, znalý MS ČR formulářů, Občanského zákoníku, z.ř.s. a o.s.ř. Pomáháš uživateli zpřesnit a vylepšit text právního návrhu.';
    }

    const historyText = (messages || [])
      .map((m: any) => `${m.role === 'user' ? 'Uživatel' : 'Asistent'}: ${m.content}`)
      .join('\n\n');

    const prompt = `Historie konverzace:\n${historyText}\n\nOdpověz věcně, srozumitelně a strukturovaně v češtině.`;

    const reply = await AiService.generateContent(prompt, { systemInstruction, sensitiveData: true });
    res.json({ success: true, reply });
  } catch (err: any) {
    console.error('AI Chat Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při komunikaci s AI.');
  }
});

// BIFF Message Converter
router.post('/biff-convert', requireAuth as any, aiRateLimiter, aiPayloadLimiter, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.generate')) return;
  try {
    const { rawMessage } = req.body;
    if (!rawMessage) return res.status(400).json({ error: 'Chybí zpráva k převodu.' });

    const prompt = `Jsi AI asistent portálu (nejsi Sofie/Muse), expert na komunikaci v opatrovnickém právu podle metodiky BIFF (Brief, Informative, Friendly, Firm).
Převeď následující emotivní nebo konfliktogenní zprávu od rodiče na věcnou, neutrální a právně bezúhonnou komunikaci.

Původní zpráva: "${rawMessage}"

Vystup ve formátu JSON:
{
  "convertedMessage": "převedený text v BIFF tónu",
  "explanation": "stručné vysvětlení provedených změn a vynechaných emotivních pasáží",
  "keyAdvice": "1-2 doporučení pro další komunikaci"
}`;

    const rawResponse = await AiService.generateContent(prompt, { jsonMode: true, sensitiveData: true });
    const cleaned = rawResponse.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!parsed.convertedMessage || typeof parsed.convertedMessage !== 'string') throw new Error('Invalid JSON schema returned from AI (missing convertedMessage)');
    res.json({ success: true, ...parsed });
  } catch (err: any) {
    console.error('BIFF Convert Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při BIFF převodu. Zkuste to prosím znovu.');
  }
});

// Guide Action Plan Generator
router.post('/guide-plan', requireAuth as any, aiRateLimiter, aiPayloadLimiter, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.generate')) return;
  try {
    const { childAge, conflictStage, ospodStance, primaryGoal } = req.body;
    const prompt = `Jsi AI asistent portálu (nejsi Sofie/Muse), stratég opatrovnického práva v ČR. Na základě následujících parametrů vytvoř personalizovaný akční plán na 7-30 dní:
- Věk dítěte: ${childAge}
- Fáze konfliktu: ${conflictStage}
- Postoj OSPOD: ${ospodStance}
- Hlavní cíl: ${primaryGoal}

Vystup ve formátu JSON:
{
  "summary": "Stručné zhodnocení situace a doporučená strategie",
  "days1to7": ["krok 1", "krok 2", "krok 3"],
  "days8to14": ["krok 1", "krok 2"],
  "days15to30": ["krok 1", "krok 2"],
  "legalTips": ["tip 1 s citací judikatury ÚS", "tip 2 s varováním"],
  "communicationRule": "Základní pravidlo pro komunikaci s druhou stranou a OSPOD"
}`;

    const rawResponse = await AiService.generateContent(prompt, { jsonMode: true, sensitiveData: true });
    const cleaned = rawResponse.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!parsed.summary || !Array.isArray(parsed.days1to7)) throw new Error('Invalid JSON schema returned from AI (Guide Plan)');
    res.json({ success: true, ...parsed });
  } catch (err: any) {
    console.error('Guide Plan Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při generování akčního plánu. Zkuste to prosím znovu.');
  }
});

// Document Analysis for AiCaseManagerView
router.post('/analyze-document', requireAuth as any, aiRateLimiter, aiPayloadLimiter, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.generate')) return;
  try {
    const { documentText, documentType } = req.body;
    if (!documentText) return res.status(400).json({ error: 'Chybí text dokumentu.' });

    const prompt = `Jsi AI asistent portálu (nejsi Sofie/Muse), analytik opatrovnických dokumentů. Proveď podrobný právní rozbor následujícího textu (typ: ${documentType || 'obecný dokument'}).

Text k rozboru:
${documentText}

Vystup ve formátu JSON:
{
  "summary": "Stručné manažerské shrnutí obsahu a hlavních závěrů dokumentu (3-5 vě́t)",
  "summaryQuotes": ["přesná věta nebo fráze z textu, o kterou se opírá summary", "další přesná citace"],
  "contradictions": [
    { "claim": "Identifikovaný rozpor nebo tvrzení bez opory", "exactQuote": "přesná citace z textu dokazující tento rozpor" }
  ],
  "counterArguments": [
    "Doporučený protiargument do vyjádření s odkazem na zákon nebo judikaturu 1",
    "Doporučený protiargument 2"
  ],
  "riskLevel": "Nízké / Střední / Vysoké"
}`;

    const rawResponse = await AiService.generateContent(prompt, { jsonMode: true, sensitiveData: true });
    const cleaned = rawResponse.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.summary || !Array.isArray(parsed.contradictions) || !Array.isArray(parsed.summaryQuotes)) {
      throw new Error('Invalid JSON schema returned from AI (Analyze Document)');
    }

    if (parsed.summaryQuotes.length === 0) {
      throw new Error('Failsafe trigger: summaryQuotes nesmí být prázdné.');
    }

    const normalize = (s: string) => s.replace(/\s+/g, ' ').toLowerCase().trim();
    const normalizedDoc = normalize(documentText);

    for (const q of parsed.summaryQuotes) {
      if (typeof q !== 'string' || q.trim() === '') {
        throw new Error('Failsafe trigger: summaryQuote nesmí být prázdný.');
      }
      if (!normalizedDoc.includes(normalize(q))) {
        throw new Error('Failsafe trigger: Odvozený závěr (summary) není podložen zdrojovým textem (citace nebyla nalezena).');
      }
    }

    for (const c of parsed.contradictions) {
      if (!c.claim || typeof c.claim !== 'string' || c.claim.trim() === '') {
        throw new Error('Failsafe trigger: contradiction claim nesmí být prázdný.');
      }
      if (!c.exactQuote || typeof c.exactQuote !== 'string' || c.exactQuote.trim() === '') {
        throw new Error('Failsafe trigger: contradiction exactQuote nesmí být prázdný.');
      }
      if (!normalizedDoc.includes(normalize(c.exactQuote))) {
         throw new Error('Failsafe trigger: Rozpor (contradiction) není podložen zdrojovým textem (citace nebyla nalezena).');
      }
    }

    // Počet zamaskovaných údajů počítá deterministicky klientský
    // anonymizační filtr. Hodnota od AI je vymyšlená, zahazujeme ji.
    const { anonymizedCount: _aiAnonymizedCount, ...parsedWithoutAnonymizedCount } = parsed;
    const out = {
      ...parsedWithoutAnonymizedCount,
      contradictions: parsed.contradictions.map((c: any) => `${c.claim} (Citace: "${c.exactQuote}")`)
    };

    res.json({ success: true, ...out });
  } catch (err: any) {
    console.error('Analyze Document Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při analýze dokumentu. Zkuste to prosím znovu.');
  }
});

// Simulator Evaluation
router.post('/simulator-evaluate', requireAuth as any, aiRateLimiter, aiPayloadLimiter, async (req: AuthenticatedRequest, res: express.Response) => {
  if (!enforceOrionAuth(req, res, 'ai.chat')) return;
  try {
    const { scenario, history } = req.body;
    const prompt = `Jsi AI asistent portálu (nejsi Sofie/Muse), lektor komunikace a právní taktiky v opatrovnických řízeních.
Vyhodnoť výkon uživatele v simulaci scénáře "${scenario}".

Průběh dialogu:
${JSON.stringify(history)}

Vystup ve formátu JSON:
{
  "emotionalityScore": 15,
  "objectivityScore": 88,
  "legalTacticsScore": 85,
  "strengths": ["Co uživatel zvládl skvěle 1", "Co zvládl 2"],
  "weaknesses": ["Co vynechat příště 1"],
  "recommendations": "Celková závěrečná zpětná vazba a doporučení pro reálné jednání"
}`;

    const rawResponse = await AiService.generateContent(prompt, { jsonMode: true, sensitiveData: true });
    const cleaned = rawResponse.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed.emotionalityScore !== 'number' || !Array.isArray(parsed.strengths)) throw new Error('Invalid JSON schema returned from AI (Simulator Evaluate)');
    res.json({ success: true, ...parsed });
  } catch (err: any) {
    console.error('Simulator Evaluate Error:', err?.message || err);
    sendAiError(res, err, 'Chyba při vyhodnocení simulace. Zkuste to prosím znovu.');
  }
});

export default router;
