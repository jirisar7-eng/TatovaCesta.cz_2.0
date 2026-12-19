import { EntityType } from '@prisma/client';
import { Subjekt, Review } from '../../types';
import { prisma, isPrismaAvailable, getPrismaClient, markPrismaUnavailable } from '../../db/prisma';
import { AresApiClient, AresVerifyResult } from '../ares';
import { dbStore } from '../dbStore';
import { cleanSubjekt, cleanSubjekty, compareSubjektyByRating } from '../../utils/registrSubjektu';

export class SubjektServiceCore {
  async recalculateRating(subjektId: string): Promise<any> { throw new Error("recalculateRating is implemented in a subclass part"); }
  /**
   * Najde soud podle jména (s podporou překlepů, diakritiky, velkých/malých písmen).
   * Slouží pro AiFormsView jako Single Source of Truth přes Registr.
   */
  async findCourtByFuzzyName(courtName: string) {
    if (!courtName || courtName.trim() === '') return null;

    // Fallback if DB is not available
    if (!isPrismaAvailable()) {
      const { findCourtByName } = await import('../../data/soudyDataset');
      return findCourtByName(courtName);
    }

    const prismaClient = getPrismaClient();
    if (!prismaClient) return null;

    const normalizeString = (str: string) => {
      if (!str) return '';
      return str.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, ' ')
        .replace(/ - /g, '-')
        .trim();
    };

    const normalizedSearch = normalizeString(courtName);
    const searchTrimmed = courtName.toLowerCase().trim();

    // Načteme všechny soudy do paměti (je jich cca 108, bezpečné pro full-table scan a fuzzy match v JS)
    const allCourts = await prismaClient.subjekt.findMany({
      where: { type: 'SOUD', status: 'VERIFIED' }
    });

    let found = allCourts.find(s => s.name.toLowerCase().trim() === searchTrimmed);

    if (!found) {
      found = allCourts.find(s => normalizeString(s.name) === normalizedSearch);
    }

    if (!found && normalizedSearch.length > 4) {
      found = allCourts.find(s => normalizeString(s.name).includes(normalizedSearch) || normalizedSearch.includes(normalizeString(s.name)));
    }

    if (found) {
      return {
        id: found.id,
        name: found.name,
        address: found.address || '',
        city: found.city || '',
        region: found.region || ''
      };
    }
    return null;
  }

  // Hledání bez diakritiky: „usti nad labem“ najde Ústí nad Labem,
  // „ospod prelouč“ i „ospod prelouč“ bez háčků. Každé slovo dotazu
  // musí sedět v některém z prohledávaných polí.
  static normalizeSearch(value: string): string {
    return (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  static matchesSearch(item: any, search: string): boolean {
    const haystack = SubjektServiceCore.normalizeSearch(
      [item.name, item.city, item.region, item.institution, item.position, item.address]
        .filter(Boolean)
        .join(' '),
    );
    return SubjektServiceCore.normalizeSearch(search)
      .split(' ')
      .filter(Boolean)
      .every((word) => haystack.includes(word));
  }

  // Počty ověřených subjektů podle kategorie pro záložky registru.
  // Počítá se ze stejného deduplikovaného seznamu, jaký vrací
  // getSubjekty pro veřejnost (registr i mapa), takže přehled,
  // registr, mapa i API ukazují shodná čísla včetně subjektů
  // bez souřadnic. Dřív přehled počítal surové řádky DB a registr
  // duplicity slučoval (408 vs 405).
  async getSubjektCounts(): Promise<{ total: number; byType: Record<string, number> }> {
    const byType: Record<string, number> = {};
    let verified: any[];
    if (!isPrismaAvailable()) {
      verified = dbStore.subjekty.filter((item) => item.status === 'VERIFIED');
    } else {
      try {
        const prismaClient = getPrismaClient();
        verified = await prismaClient.subjekt.findMany({
          where: { status: 'VERIFIED' },
          select: { type: true, name: true, city: true, email: true, phone: true, address: true, website: true, lat: true, lng: true, reviewCount: true, avgRating: true },
        });
      } catch (error) {
        markPrismaUnavailable(error);
        return this.getSubjektCounts();
      }
    }
    for (const item of cleanSubjekty(verified)) {
      byType[item.type] = (byType[item.type] || 0) + 1;
    }
    return { total: Object.values(byType).reduce((a, b) => a + b, 0), byType };
  }

  /**
   * Get filtered subjekty with optional type, region, or search term
   */
  async getSubjekty(params?: { type?: string; region?: string; kraj?: string; city?: string; search?: string; minRating?: number; status?: string; createdById?: string }) {
    if (!isPrismaAvailable()) {
      let list = [...dbStore.subjekty];

      if (params?.status && params.status !== 'ALL') {
        list = list.filter(item => item.status === params.status);
      } else if (!params?.createdById && params?.status !== 'ALL') {
        list = list.filter(item => item.status === 'VERIFIED');
      }

      if (params?.createdById) {
        list = list.filter(item => (item as any).createdById === params.createdById);
      }

      if (params?.type && params.type !== 'ALL') {
        list = list.filter(item => item.type === params.type);
      }

      const targetRegion = params?.region || params?.kraj;
      if (targetRegion && targetRegion !== 'Všechny kraje' && targetRegion !== 'ALL') {
        const trTrim = targetRegion.trim().toLowerCase();
        list = list.filter(item => item.region?.toLowerCase().includes(trTrim));
      }

      if (params?.city) {
        const cityLower = params.city.toLowerCase();
        list = list.filter(item => item.city?.toLowerCase().includes(cityLower));
      }

      if (params?.minRating) {
        list = list.filter(item => (item.avgRating || 0) >= Number(params.minRating));
      }

      if (params?.search) {
        list = list.filter(item => SubjektServiceCore.matchesSearch(item, params.search!));
      }

      list = list.map(item => {
        const memProfile = dbStore.subjectVerifiedProfiles.find(p => p.subjektId === item.id) || null;
        const pendingCount = dbStore.subjectInformationSources.filter(s => s.subjektId === item.id && s.status === 'PENDING_REVIEW').length;
        return {
          ...item,
          verifiedProfile: memProfile,
          pendingSourcesCount: pendingCount,
        };
      });

      const isPublicList = !params?.createdById && (!params?.status || params.status === 'VERIFIED');
      const cleaned = isPublicList ? cleanSubjekty(list) : list.map((item) => cleanSubjekt(item));
      cleaned.sort(compareSubjektyByRating);
      return cleaned;
    }

    const whereClause: any = {};
    if (params?.status && params.status !== 'ALL') {
      whereClause.status = params.status;
    } else if (!params?.createdById && params?.status !== 'ALL') {
      whereClause.status = 'VERIFIED';
    }
    if (params?.createdById) {
      whereClause.createdById = params.createdById;
    }

    if (params?.type && params.type !== 'ALL') {
      whereClause.type = params.type as EntityType;
    }
    const targetRegion = params?.region || params?.kraj;
    if (targetRegion && targetRegion !== 'Všechny kraje' && targetRegion !== 'ALL') {
      whereClause.region = { contains: targetRegion.trim(), mode: 'insensitive' };
    }
    if (params?.city) {
      whereClause.city = { contains: params.city, mode: 'insensitive' };
    }
    if (params?.minRating) {
      whereClause.avgRating = { gte: Number(params.minRating) };
    }
    // Hledání se filtruje až v JS bez diakritiky (viz matchesSearch);
    // registr má po průchodu 19. 12. 2026 tisíce záznamů, ne statisíce.

    try {
      const subjekty = await prisma.subjekt.findMany({
        where: whereClause,
        include: {
          reviews: {
            where: { status: 'APPROVED', pracovnikId: null },
            orderBy: { createdAt: 'desc' },
          },
          pracovnici: {
            where: { status: 'APPROVED' },
            include: {
              reviews: {
                where: { status: 'APPROVED' },
                orderBy: { createdAt: 'desc' },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          verifiedProfile: true,
          informationSources: {
            where: { status: 'PENDING_REVIEW' },
            select: { id: true },
          },
        },
        orderBy: [{ avgRating: 'desc' }, { reviewCount: 'desc' }, { name: 'asc' }],
      });

      const searched = params?.search
        ? subjekty.filter((item: any) => SubjektServiceCore.matchesSearch(item, params.search!))
        : subjekty;
      const mapped = searched.map((item: any) => {
        const pendingCount = item.informationSources ? item.informationSources.length : 0;
        const { informationSources: _src, ...rest } = item;
        return {
          ...rest,
          pendingSourcesCount: pendingCount,
        };
      });
      const isPublicList = !params?.createdById && (!params?.status || params.status === 'VERIFIED');
      const cleaned = isPublicList ? cleanSubjekty(mapped) : mapped.map((item: any) => cleanSubjekt(item));
      cleaned.sort(compareSubjektyByRating);
      return cleaned;
    } catch (error) {
      markPrismaUnavailable(error);
      return this.getSubjekty(params);
    }
  }

  /**
   * Get single Subjekt detail
   */
  async getSubjektById(id: string) {
    if (!isPrismaAvailable()) {
      const found = dbStore.subjekty.find(item => item.id === id);
      if (!found) return null;
      const memProfile = dbStore.subjectVerifiedProfiles.find(p => p.subjektId === id);
      return cleanSubjekt({
        ...found,
        verifiedProfile: memProfile || null,
      });
    }

    try {
      const item = await prisma.subjekt.findUnique({
        where: { id },
        include: {
          reviews: {
            where: { status: 'APPROVED', pracovnikId: null },
            orderBy: { createdAt: 'desc' },
          },
          pracovnici: {
            where: { status: 'APPROVED' },
            include: {
              reviews: {
                where: { status: 'APPROVED' },
                orderBy: { createdAt: 'desc' },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          verifiedProfile: true,
        },
      });
      return item ? cleanSubjekt(item) : item;
    } catch (error) {
      markPrismaUnavailable(error);
      return this.getSubjektById(id);
    }
  }

}
