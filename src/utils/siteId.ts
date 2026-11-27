import { Prospect, ServiceVertical } from '../types';

/**
 * Sector-based internal Unique Site ID prefixes.
 * Example IDs: DFM-1001, IT-1002, PRE-1003.
 * Strictly internal reference only — NEVER included in outbound emails or AI email prompts.
 */
export const SECTOR_SITE_PREFIXES: Record<ServiceVertical, string> = {
  'Digitized FM': 'DFM',
  'Property & Real Estate': 'PRE',
  'Healthcare & Clinical': 'HCL',
  'Industrial & Manufacturing': 'IND',
  'IT Services': 'IT',
  'Offshore Work': 'OFF',
  'Healthcare Recruitment': 'HCR',
  'Hospitality Recruitment': 'HSR',
};

export function getSiteIdPrefix(sector?: ServiceVertical | string): string {
  if (sector && sector in SECTOR_SITE_PREFIXES) {
    return SECTOR_SITE_PREFIXES[sector as ServiceVertical];
  }
  return 'DFM';
}

function extractNumericSuffix(siteId?: string): number {
  if (!siteId) return 0;
  const match = String(siteId).trim().match(/-(\d+)$/);
  if (!match) return 0;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Generates the next globally unique Site ID (e.g. DFM-1001, IT-1002)
 * using the sector's prefix and a strictly incrementing 4-digit sequence starting at 1001.
 */
export function generateUniqueSiteId(
  sector: ServiceVertical | string | undefined,
  existingProspects: Array<Pick<Prospect, 'siteId'>>
): string {
  const prefix = getSiteIdPrefix(sector);
  const usedIds = new Set<string>();
  let maxNumber = 1000;

  for (const item of existingProspects) {
    if (item.siteId) {
      const normalized = item.siteId.trim().toUpperCase();
      usedIds.add(normalized);
      const num = extractNumericSuffix(normalized);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  let candidateNum = maxNumber + 1;
  let candidate = `${prefix}-${candidateNum}`;
  while (usedIds.has(candidate)) {
    candidateNum += 1;
    candidate = `${prefix}-${candidateNum}`;
  }

  return candidate;
}

/**
 * Ensures every prospect in a list has a permanent, unique internal Site ID.
 * Existing valid Site IDs are preserved untouched.
 */
export function ensureAllProspectsHaveSiteIds(prospects: Prospect[]): Prospect[] {
  const seen = new Set<string>();
  let maxNumber = 1000;

  for (const p of prospects) {
    if (p.siteId && p.siteId.trim()) {
      const normalized = p.siteId.trim().toUpperCase();
      const num = extractNumericSuffix(normalized);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  return prospects.map((p) => {
    const existingClean = p.siteId ? p.siteId.trim().toUpperCase() : '';
    if (existingClean && !seen.has(existingClean)) {
      seen.add(existingClean);
      return existingClean === p.siteId ? p : { ...p, siteId: existingClean };
    }

    const prefix = getSiteIdPrefix(p.serviceVertical);
    let candidateNum = maxNumber + 1;
    let candidate = `${prefix}-${candidateNum}`;
    while (seen.has(candidate)) {
      candidateNum += 1;
      candidate = `${prefix}-${candidateNum}`;
    }
    maxNumber = candidateNum;
    seen.add(candidate);
    return { ...p, siteId: candidate };
  });
}

/**
 * Strips internal-only fields (siteId and internal team notes) before sending a prospect
 * object to AI email generation endpoints so internal references NEVER leak into outbound emails.
 */
export function stripInternalFieldsForEmail<T extends Prospect>(prospect: T): Omit<T, 'siteId' | 'notes'> {
  const { siteId: _omitSiteId, notes: _omitNotes, ...emailSafe } = prospect;
  return emailSafe;
}
