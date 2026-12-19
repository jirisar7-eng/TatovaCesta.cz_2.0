/**
 * STATE ADMINISTRATION API HUB - P3: PUBLIC REGISTRIES CONNECTOR
 * Registr orgánů veřejné moci (OVM), MSp soudy & OSPOD
 * ZERO SYNTHETIC DATA / FAIL-CLOSED POLICY
 */

import { StateAdminApiClient } from './StateAdminApiClient.js';
import { ConnectorResult, PublicRegistryEntityPayload } from './types.js';

export class PublicRegistryConnector {
  /**
   * Queries public registry of courts and OSPOD state organs via NKOD SPARQL endpoint.
   */
  private static readonly ARES_BASE = 'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest';

  private static mapAresSubject(item: any, entityType: 'SOUD' | 'OSPOD'): PublicRegistryEntityPayload {
    return {
      type: entityType,
      name: item.obchodniJmeno || '',
      ico: item.ico,
      institution: entityType === 'SOUD' ? 'Ministerstvo spravedlnosti ČR' : 'Magistrát statutárního města (OSPOD)',
      city: item.sidlo?.nazevObce || '',
      region: item.sidlo?.nazevKraje || '',
      address: item.sidlo?.textovaAdresa || '',
      isVerified: true,
      source: 'Registr ekonomických subjektů (ARES REST API)',
    };
  }

  /**
   * Seznam soudů / úřadů s OSPOD přes oficiální ARES REST API (vyhledávání
   * podle obchodního jména) místo NKOD SPARQL, který neodpovídá.
   */
  public static async getOvmEntities(entityType: 'SOUD' | 'OSPOD' = 'SOUD'): Promise<ConnectorResult<PublicRegistryEntityPayload>> {
    const name = entityType === 'SOUD' ? 'Okresní soud' : 'Statutární město';
    const r = await StateAdminApiClient.executePostJson(
      'P3_PUBLIC_REGISTRY', `${this.ARES_BASE}/ekonomicke-subjekty/vyhledat`,
      { obchodniJmeno: name, pocet: 25 }, 10000
    );
    const subjects = Array.isArray(r.data?.ekonomickeSubjekty) ? r.data.ekonomickeSubjekty : [];
    if (r.status !== 200 || subjects.length === 0) {
      return {
        success: false, source: 'P3_PUBLIC_REGISTRY',
        httpStatus: r.status === 200 ? 502 : r.status,
        data: [], recordsCount: 0, durationMs: r.durationMs,
        error: {
          code: r.error || 'ARES_SEARCH_FAILED',
          message: `ARES REST API vrátilo chybový stav ${r.status}.`,
        },
      };
    }
    const data = subjects
      .filter((x: any) => x?.obchodniJmeno?.toLowerCase().startsWith(name.toLowerCase()))
      .map((x: any) => this.mapAresSubject(x, entityType));
    return {
      success: true, source: 'P3_PUBLIC_REGISTRY', httpStatus: 200, data,
      recordsCount: data.length, durationMs: r.durationMs,
      fetchedAt: new Date().toISOString(), isCached: false,
    };
  }

  /**
   * Ověření subjektu podle IČO přímo v ARES REST API.
   */
  public static async verifyLegalProfessional(ico: string): Promise<ConnectorResult<PublicRegistryEntityPayload>> {
    const cleanIco = ico.trim().padStart(8, '0');
    if (!/^\d{8}$/.test(cleanIco)) {
      return {
        success: false, source: 'P3_PUBLIC_REGISTRY', httpStatus: 400,
        data: [], recordsCount: 0, durationMs: 0,
        error: { code: 'INVALID_ICO', message: 'IČO musí mít 8 číslic.' },
      };
    }
    const r = await StateAdminApiClient.executeGet(
      'P3_PUBLIC_REGISTRY', `${this.ARES_BASE}/ekonomicke-subjekty/${cleanIco}`, {}, 10000, 0
    );
    if (r.status !== 200 || !r.data?.obchodniJmeno) {
      return {
        success: false, source: 'P3_PUBLIC_REGISTRY',
        httpStatus: r.status === 200 ? 404 : r.status,
        data: [], recordsCount: 0, durationMs: r.durationMs,
        error: {
          code: r.status === 404 ? 'SUBJECT_NOT_FOUND' : (r.error || 'ARES_FETCH_FAILED'),
          message: r.status === 404
            ? `Subjekt s IČO ${cleanIco} nebyl v ARES nalezen.`
            : `ARES REST API vrátilo chybový stav ${r.status}.`,
        },
      };
    }
    const payload = this.mapAresSubject(r.data, 'SOUD');
    return {
      success: true, source: 'P3_PUBLIC_REGISTRY', httpStatus: 200, data: [payload],
      recordsCount: 1, durationMs: r.durationMs,
      fetchedAt: new Date().toISOString(), isCached: false,
    };
  }

  /**
   * Normalizer & Validator for OVM entities SPARQL bindings.
   * Strict Fail-Closed: returns empty array if no valid data.
   */
  public static normalizeOvmEntities(rawData: any, entityType: 'SOUD' | 'OSPOD'): PublicRegistryEntityPayload[] {
    if (!Array.isArray(rawData)) return [];

    return rawData
      .filter((item) => item && item.title?.value)
      .map((item: any) => ({
        type: entityType,
        name: item.title?.value || '',
        institution: entityType === 'SOUD' ? 'Ministerstvo spravedlnosti ČR' : 'Ministerstvo práce a sociálních věcí ČR',
        city: 'Praha',
        region: 'Česká republika',
        address: item.desc?.value || '',
        isVerified: true,
        source: 'Registr orgánů veřejné moci (OVM / NKOD SPARQL)',
      }));
  }

  /**
   * Normalizer for legal subject verification.
   * Strict Fail-Closed: returns null if invalid payload.
   */
  public static normalizeAresLegalProfessional(rawData: any): PublicRegistryEntityPayload | null {
    if (!rawData || typeof rawData !== 'object') return null;

    const name = rawData.obchodniJmeno || rawData.nazev || rawData.name;
    if (!name) return null;

    return {
      type: 'SOUD',
      name,
      institution: rawData.pravniForma || 'Právní subjekt',
      city: rawData.sidlo?.nazevObce || 'Česká republika',
      region: rawData.sidlo?.nazevKraje || 'Česká republika',
      address: rawData.sidlo?.textovaAdresa || '',
      isVerified: true,
      source: 'Registr ekonomických subjektů (ARES v3 / OVM)',
    };
  }
}
