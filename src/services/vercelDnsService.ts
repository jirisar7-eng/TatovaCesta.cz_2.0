const VERCEL_API_URL = 'https://api.vercel.com/v2/domains';

export interface DnsRecordsResult {
  records: any[];
  /** Obecná hláška pro UI; interní detaily patří jen do serverového logu. */
  error: string | null;
  /** false = správa DNS není na serveru nastavená (chybí přístup poskytovatele). */
  configured: boolean;
}

export async function getDnsRecords(): Promise<DnsRecordsResult> {
  const token = process.env.VERCEL_API_TOKEN;
  const domain = process.env.VERCEL_DOMAIN || 'tatovacesta.cz';
  const teamId = process.env.VERCEL_TEAM_ID;

  if (!token) {
    console.warn('[Vercel DNS] Přístup k DNS poskytovateli není na serveru nastavený.');
    return { records: [], error: 'Správa DNS není na serveru nastavená.', configured: false };
  }

  let url = `${VERCEL_API_URL}/${domain}/records`;
  if (teamId) {
    url += `?teamId=${teamId}`;
  }

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error(`[Vercel DNS Error ${response.status}]:`, errorText);
      return {
        records: [],
        error: 'DNS záznamy se nepodařilo načíst od poskytovatele. Zkuste to prosím později.',
        configured: true,
      };
    }

    const data = (await response.json()) as any;
    const records = Array.isArray(data)
      ? data
      : Array.isArray(data?.records)
        ? data.records
        : [];
    return { records, error: null, configured: true };
  } catch (err: any) {
    console.error('[Vercel DNS] Načtení záznamů selhalo:', err?.message);
    return {
      records: [],
      error: 'DNS záznamy se nepodařilo načíst od poskytovatele. Zkuste to prosím později.',
      configured: true,
    };
  }
}

export async function addDnsRecord(domain: string, token: string, record: any) {
  const response = await fetch(`${VERCEL_API_URL}/${domain}/records`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(record),
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.error(`[Vercel DNS Add Error ${response.status}]:`, errorText);
    throw new Error('DNS záznam se nepodařilo přidat. Zkontrolujte hodnoty a zkuste to prosím znovu.');
  }
  return response.json();
}

export async function deleteDnsRecord(domain: string, token: string, recordId: string) {
  const response = await fetch(`${VERCEL_API_URL}/${domain}/records/${recordId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.error(`[Vercel DNS Delete Error ${response.status}]:`, errorText);
    throw new Error('DNS záznam se nepodařilo smazat. Zkuste to prosím znovu.');
  }
  return response.json();
}
