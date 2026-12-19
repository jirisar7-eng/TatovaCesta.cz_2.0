/**
 * STATE ADMINISTRATION API HUB - CENTRAL ORCHESTRATOR
 * Phase 5: State Administration API Hub Orchestrator Service
 */

import { CsuNkodConnector } from './CsuNkodConnector.js';
import { ELegislativaConnector } from './ELegislativaConnector.js';
import { JusticeOpenDataConnector } from './JusticeOpenDataConnector.js';
import { PublicRegistryConnector } from './PublicRegistryConnector.js';
import { StateAdminApiClient } from './StateAdminApiClient.js';
import { ConnectorResult, StateAdminAuditLog } from './types.js';

export class StateAdminHubService {
  /**
   * Health Check: Returns status and last audit for all 4 connectors.
   */
  public static async getHealthStatus(): Promise<{
    status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN';
    connectors: Record<
      string,
      {
        id: string;
        name: string;
        provider: string;
        priority: string;
        status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN';
        lastHttpStatus?: number;
        durationMs?: number;
        lastCheckedAt?: string;
        lastSuccessAt?: string;
        errorMessage?: string;
        recordsCount?: number;
        endpoint: string;
      }
    >;
    auditLogsCount: number;
    lastCheckedAt: string | null;
  }> {
    let audits = StateAdminApiClient.getAuditLogs();
    // Pravdivý stav: bez čerstvých dat (žádné volání nebo starší než hodina)
    // se provede živá kontrola, jinak by hub ukazoval zastaralé DEGRADED.
    const newest = audits[0]?.timestamp ? new Date(audits[0].timestamp).getTime() : 0;
    if (!audits.length || Date.now() - newest > 60 * 60 * 1000) {
      await Promise.allSettled([
        JusticeOpenDataConnector.getJudicialCases('').catch(() => null),
        CsuNkodConnector.searchNkodDatasets('rodina').catch(() => null),
        PublicRegistryConnector.getOvmEntities('SOUD').catch(() => null),
        ELegislativaConnector.getLegislativeBills('89/2012').catch(() => null),
      ]);
      audits = StateAdminApiClient.getAuditLogs();
    }

    const getConnectorAudits = (source: string) => {
      return audits.filter((a) => a.source === source);
    };

    const buildConnectorHealth = (
      id: string,
      name: string,
      provider: string,
      priority: string,
      endpoint: string
    ) => {
      const sourceAudits = getConnectorAudits(id);
      const lastAudit = sourceAudits[0];
      const lastSuccessAudit = sourceAudits.find((a) => a.success);

      let status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN' = 'UNKNOWN';

      if (!lastAudit) {
        status = 'UNKNOWN';
      } else if (lastAudit.success && lastAudit.httpStatus === 200) {
        status = 'HEALTHY';
      } else if (lastAudit.httpStatus === 501 || (lastAudit.httpStatus === 503 && id === 'P4_E_LEGISLATIVA')) {
        // 501 Not Implemented upstream or 503 Missing optional key
        status = 'DEGRADED';
      } else {
        status = 'UNAVAILABLE';
      }

      return {
        id,
        name,
        provider,
        priority,
        status,
        lastHttpStatus: lastAudit?.httpStatus,
        durationMs: lastAudit?.durationMs,
        lastCheckedAt: lastAudit?.timestamp ? new Date(lastAudit.timestamp).toISOString() : undefined,
        lastSuccessAt: lastSuccessAudit?.timestamp ? new Date(lastSuccessAudit.timestamp).toISOString() : undefined,
        errorMessage: lastAudit?.errorMessage,
        recordsCount: lastAudit?.recordsCount,
        endpoint,
      };
    };

    const connectors: Record<
      string,
      {
        id: string;
        name: string;
        provider: string;
        priority: string;
        status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN';
        lastHttpStatus?: number;
        durationMs?: number;
        lastCheckedAt?: string;
        lastSuccessAt?: string;
        errorMessage?: string;
        recordsCount?: number;
        endpoint: string;
      }
    > = {
      P1_JUSTICE: buildConnectorHealth(
        'P1_JUSTICE',
        'Otevřená data a judikatura MSp',
        'Ministerstvo spravedlnosti ČR',
        'P1',
        'https://rozhodnuti.justice.cz/api/opendata (MSp rozhodnutí)'
      ),
      P2_CSU_NKOD: buildConnectorHealth(
        'P2_CSU_NKOD',
        'Demografické statistiky ČSÚ',
        'Český statistický úřad (DataStat)',
        'P2',
        'https://data.csu.gov.cz/api/katalog/v1/sady (ČSÚ DataStat)'
      ),
      P3_PUBLIC_REGISTRY: buildConnectorHealth(
        'P3_PUBLIC_REGISTRY',
        'Registr subjektů (ARES)',
        'Soudy, OSPOD & ARES',
        'P3',
        'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest (ARES)'
      ),
      P4_E_LEGISLATIVA: buildConnectorHealth(
        'P4_E_LEGISLATIVA',
        'e-Sbírka & e-Legislativa API',
        'Ministerstvo vnitra ČR',
        'P4',
        'https://api.e-sbirka.gov.cz'
      ),
    };

    const statuses = Object.values(connectors).map((c) => c.status);
    let overallStatus: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN' = 'HEALTHY';

    if (statuses.every((s) => s === 'UNKNOWN')) {
      overallStatus = 'UNKNOWN';
    } else if (statuses.some((s) => s !== 'HEALTHY')) {
      // Any UNAVAILABLE / DEGRADED / never-queried connector means the hub
      // as a whole is not healthy; do not mask UNKNOWN behind HEALTHY.
      overallStatus = 'DEGRADED';
    } else {
      overallStatus = 'HEALTHY';
    }

    return {
      status: overallStatus,
      connectors,
      auditLogsCount: audits.length,
      // Truthful: time of the newest recorded check, null if never queried.
      lastCheckedAt: audits[0]?.timestamp ? new Date(audits[0].timestamp).toISOString() : null,
    };
  }

  /**
   * Run Live Diagnostic Health Check across all 4 connectors in parallel.
   */
  public static async performLiveHealthCheck(): Promise<{
    status: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'UNKNOWN';
    connectors: Record<string, any>;
    auditLogsCount: number;
    lastCheckedAt: string | null;
  }> {
    // Run all connector queries with isolated try/catch so one failure never blocks others
    await Promise.allSettled([
      JusticeOpenDataConnector.getJudicialCases('').catch(() => null),
      CsuNkodConnector.searchNkodDatasets('rodina').catch(() => null),
      PublicRegistryConnector.getOvmEntities('SOUD').catch(() => null),
      ELegislativaConnector.getLegislativeBills('89/2012').catch(() => null),
    ]);

    return this.getHealthStatus();
  }

  // P1: Justice / MSp
  public static async getJudicialStatistics(agenda: string = 'P'): Promise<ConnectorResult<any>> {
    const cacheKey = `msp_judicial_statistics_${agenda || 'P'}`;
    const result = await JusticeOpenDataConnector.getJudicialStatistics(agenda);

    if (result.success && result.data && result.data.length > 0) {
      StateAdminApiClient.setCache(cacheKey, 'P1_JUSTICE', result.data);
      return result;
    }

    // Fallback to verified server cache if upstream unavailable
    const cached = StateAdminApiClient.getCache(cacheKey);
    if (cached && cached.data.length > 0) {
      return {
        success: true,
        source: 'P1_JUSTICE',
        httpStatus: 200,
        data: cached.data,
        recordsCount: cached.recordsCount,
        durationMs: result.durationMs || 0,
        fetchedAt: cached.fetchedAt,
        lastSuccessAt: cached.lastSuccessAt,
        isCached: true,
        warning: 'Oficiální zdroj je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
      };
    }

    return result;
  }

  public static async getJudicialCases(courtType: string = 'Ústavní soud'): Promise<ConnectorResult<any>> {
    const cacheKey = `msp_judicial_cases_${courtType}`;
    const result = await JusticeOpenDataConnector.getJudicialCases(courtType);

    if (result.success && result.data && result.data.length > 0) {
      StateAdminApiClient.setCache(cacheKey, 'P1_JUSTICE', result.data);
      return result;
    }

    const cached = StateAdminApiClient.getCache(cacheKey);
    if (cached && cached.data.length > 0) {
      return {
        success: true,
        source: 'P1_JUSTICE',
        httpStatus: 200,
        data: cached.data,
        recordsCount: cached.recordsCount,
        durationMs: result.durationMs || 0,
        fetchedAt: cached.fetchedAt,
        lastSuccessAt: cached.lastSuccessAt,
        isCached: true,
        warning: 'Oficiální zdroj je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
      };
    }

    return result;
  }

  // P2: ČSÚ / NKOD
  public static async getDemographicStatistics(): Promise<ConnectorResult<any>> {
    const cacheKey = 'csu_demographic_statistics';
    const result = await CsuNkodConnector.getDemographicStatistics();

    if (result.success && result.data && result.data.length > 0) {
      StateAdminApiClient.setCache(cacheKey, 'P2_CSU_NKOD', result.data);
      return result;
    }

    const cached = StateAdminApiClient.getCache(cacheKey);
    if (cached && cached.data.length > 0) {
      return {
        success: true,
        source: 'P2_CSU_NKOD',
        httpStatus: 200,
        data: cached.data,
        recordsCount: cached.recordsCount,
        durationMs: result.durationMs || 0,
        fetchedAt: cached.fetchedAt,
        lastSuccessAt: cached.lastSuccessAt,
        isCached: true,
        warning: 'Oficiální zdroj je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
      };
    }

    return result;
  }

  public static async searchNkodDatasets(
    keyword: string = '',
    thematicGroup: any = 'ALL'
  ): Promise<ConnectorResult<any>> {
    const cacheKey = `nkod_search_${keyword || 'default'}_${thematicGroup || 'ALL'}`;
    const result = await CsuNkodConnector.searchNkodDatasets(keyword, thematicGroup);

    if (result.success && result.data && result.data.length > 0) {
      StateAdminApiClient.setCache(cacheKey, 'P2_CSU_NKOD', result.data);
      return result;
    }

    const cached = StateAdminApiClient.getCache(cacheKey);
    if (cached && cached.data.length > 0) {
      return {
        success: true,
        source: 'P2_CSU_NKOD',
        httpStatus: 200,
        data: cached.data,
        recordsCount: cached.recordsCount,
        durationMs: result.durationMs || 0,
        fetchedAt: cached.fetchedAt,
        lastSuccessAt: cached.lastSuccessAt,
        isCached: true,
        warning: 'Oficiální zdroj je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
      };
    }

    return result;
  }

  // P3: Public Registries
  public static async getOvmEntities(entityType: 'SOUD' | 'OSPOD' = 'SOUD'): Promise<ConnectorResult<any>> {
    const cacheKey = `ovm_entities_${entityType}`;
    const result = await PublicRegistryConnector.getOvmEntities(entityType);
    if (result.success && result.data && result.data.length > 0) {
      StateAdminApiClient.setCache(cacheKey, 'P3_PUBLIC_REGISTRY', result.data);
      return result;
    }
    const cached = StateAdminApiClient.getCache(cacheKey);
    if (cached && cached.data.length > 0) {
      return {
        success: true, source: 'P3_PUBLIC_REGISTRY', httpStatus: 200,
        data: cached.data, recordsCount: cached.recordsCount,
        durationMs: result.durationMs || 0, fetchedAt: cached.fetchedAt,
        lastSuccessAt: cached.lastSuccessAt, isCached: true,
        warning: 'Oficiální zdroj je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
      };
    }
    return result;
  }

  public static async verifyLegalProfessional(ico: string): Promise<ConnectorResult<any>> {
    return PublicRegistryConnector.verifyLegalProfessional(ico);
  }

  // P4: e-Legislativa
  public static async getLegislativeBills(actCodeAffected: string = '89/2012'): Promise<ConnectorResult<any>> {
    return ELegislativaConnector.getLegislativeBills(actCodeAffected);
  }

  // Audit Logs
  public static getAuditLogs(): StateAdminAuditLog[] {
    return StateAdminApiClient.getAuditLogs();
  }
}
