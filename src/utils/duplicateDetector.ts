import { Prospect, PositionHolder } from '../types';
import { generateUniqueSiteId } from './siteId';

// Generic public webmail domains that should NOT trigger company-wide domain matching
const GENERIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'hotmail.com',
  'hotmail.co.uk',
  'outlook.com',
  'live.com',
  'live.co.uk',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'aol.co.uk',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'mail.com',
  'gmx.com',
  'yandex.com',
]);

/**
 * Normalizes a company name for fuzzy comparison:
 * e.g. "Bellrock Property & Facilities Management Ltd" -> "bellrock"
 * "Bellrock Group PLC" -> "bellrock"
 * "UK Property Services Ltd" -> falls back to "ukpropertyservices" instead of ""
 */
export function normalizeCompanyName(name: string): string {
  if (!name) return '';
  const cleaned = name
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/['’]/g, '');

  // Primary normalization: strip legal suffixes + generic FM/corporate words
  const aggressive = cleaned
    .replace(/\b(ltd|limited|llp|inc|incorporated|corp|corporation|llc|plc|gmbh|sa|bv|co|company|group|holdings|uk|services|solutions|management|property|facilities|consulting)\b/gi, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();

  if (aggressive.length >= 3) {
    return aggressive;
  }

  // Fallback: strip only legal suffixes so generic-word company names stay distinct
  return cleaned
    .replace(/\b(ltd|limited|llp|inc|incorporated|corp|corporation|llc|plc|gmbh|sa|bv)\b/gi, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Extracts normalized corporate email domain, ignoring generic providers (gmail, yahoo, etc.)
 * e.g. "john.smith@bellrock.co.uk" -> "bellrock.co.uk"
 * "john.smith@gmail.com" -> null
 */
export function getCorporateDomain(email: string): string | null {
  if (!email || !email.includes('@')) return null;
  const parts = email.toLowerCase().trim().split('@');
  if (parts.length < 2) return null;
  const domain = parts[1].trim();

  if (GENERIC_EMAIL_DOMAINS.has(domain)) {
    return null;
  }
  return domain;
}

/**
 * Extracts the primary brand stem from a domain
 * e.g. "bellrock.co.uk" -> "bellrock"
 * "subdomain.bellrock.com" -> "bellrock"
 */
export function getDomainStem(domain: string): string {
  if (!domain) return '';
  const clean = domain
    .replace(/\.(co\.uk|org\.uk|gov\.uk|com\.au|com\.br|co\.nz)$/i, '')
    .replace(/\.(com|org|net|io|ai|co|uk|eu|biz|info|de|fr|nl|es|it)$/i, '');
  const parts = clean.split('.');
  return parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Extracts all email addresses associated with a prospect (primary + all position holders)
 */
export function getAllProspectEmails(prospect: Prospect): string[] {
  const emails = new Set<string>();
  if (prospect.email) emails.add(prospect.email.toLowerCase().trim());
  if (prospect.contacts && prospect.contacts.length > 0) {
    prospect.contacts.forEach((c) => {
      if (c.email) emails.add(c.email.toLowerCase().trim());
    });
  }
  return Array.from(emails);
}

/**
 * Ensures a prospect has a valid contacts array initialized
 */
export function ensureContacts(prospect: Prospect): PositionHolder[] {
  if (prospect.contacts && prospect.contacts.length > 0) {
    return [...prospect.contacts];
  }
  // Initialize with the primary contact
  return [
    {
      id: `pos-${prospect.id}-primary`,
      name: prospect.contactName || 'Primary Contact',
      title: prospect.contactTitle || 'Position Holder',
      email: prospect.email || '',
      phone: prospect.phone || '',
      linkedinUrl: prospect.linkedinUrl || '',
      isPrimary: true,
      status: prospect.status || 'New Lead',
      lastContactedAt: prospect.lastContactedAt,
      selectedForOutreach: true,
    },
  ];
}

const GENERIC_CONTACT_NAMES = new Set([
  'colleague',
  'primary contact',
  'operations director',
  'operations lead',
  'director of facilities',
  'facilities director',
  'position holder',
  'director',
  'manager',
]);

/**
 * Checks if incoming lead data matches an existing company profile.
 * Double-checks:
 * 1. Exact email match
 * 2. Similar corporate domain match (e.g. @bellrock.co.uk matches another @bellrock.co.uk)
 * 3. Normalized company name match (e.g. "Bellrock Ltd" matches "Bellrock Group")
 * 4. Corporate domain stem matches normalized company name (e.g. @bellrock.co.uk matches company "Bellrock")
 */
export function findMatchingProspect(
  incoming: { companyName?: string; email?: string },
  existingList: Prospect[]
): { match: Prospect; matchReason: string } | null {
  const incomingEmail = (incoming.email || '').toLowerCase().trim();
  const incomingDomain = getCorporateDomain(incomingEmail);
  const incomingDomainStem = incomingDomain ? getDomainStem(incomingDomain) : '';
  const incomingNormCompany = normalizeCompanyName(incoming.companyName || '');

  for (const existing of existingList) {
    const existingEmails = getAllProspectEmails(existing);
    const existingNormCompany = normalizeCompanyName(existing.companyName);

    // 1. Exact email address match
    if (incomingEmail && existingEmails.includes(incomingEmail)) {
      return {
        match: existing,
        matchReason: `Exact email address: ${incomingEmail}`,
      };
    }

    // 2. Similar corporate email ending with same domain (e.g. @bellrock.co.uk)
    if (incomingDomain) {
      for (const existingEmail of existingEmails) {
        const existingDomain = getCorporateDomain(existingEmail);
        if (existingDomain && existingDomain === incomingDomain) {
          return {
            match: existing,
            matchReason: `Matching company corporate email domain: @${incomingDomain}`,
          };
        }
      }
    }

    // 3. Company name match (both normalized names must be meaningful)
    if (incomingNormCompany.length >= 3 && existingNormCompany.length >= 3) {
      const exactMatch = incomingNormCompany === existingNormCompany;
      const safePrefixMatch =
        Math.min(incomingNormCompany.length, existingNormCompany.length) >= 5 &&
        (incomingNormCompany.startsWith(existingNormCompany) ||
          existingNormCompany.startsWith(incomingNormCompany));

      if (exactMatch || safePrefixMatch) {
        return {
          match: existing,
          matchReason: `Matching company name: "${existing.companyName}"`,
        };
      }
    }

    // 4. Domain stem matches company name (both must be >= 4 chars to avoid accidental substring matches)
    if (
      incomingDomainStem.length >= 4 &&
      existingNormCompany.length >= 4 &&
      (existingNormCompany === incomingDomainStem ||
        existingNormCompany.includes(incomingDomainStem) ||
        incomingDomainStem.includes(existingNormCompany))
    ) {
      return {
        match: existing,
        matchReason: `Email domain stem "@${incomingDomain}" matches company profile "${existing.companyName}"`,
      };
    }
  }

  return null;
}

/**
 * Merges one or more new position holders / contacts into an existing company profile.
 * Keeps company details under one unified profile and appends or enriches position holders.
 */
export function mergeLeadIntoCompanyProfile(
  existing: Prospect,
  incomingLead: Partial<Prospect>
): { merged: Prospect; addedNewContact: boolean; contactName: string } {
  const contacts = ensureContacts(existing);

  // Build candidate contacts from incomingLead (supporting both single-contact and multi-contact inputs)
  const incomingCandidates: Array<{
    name: string;
    title: string;
    email: string;
    phone: string;
    linkedinUrl?: string;
  }> =
    incomingLead.contacts && incomingLead.contacts.length > 0
      ? incomingLead.contacts.map((c) => ({
          name: (c.name || '').trim() || 'Colleague',
          title: (c.title || '').trim() || 'Position Holder',
          email: (c.email || '').toLowerCase().trim(),
          phone: (c.phone || '').trim(),
          linkedinUrl: c.linkedinUrl,
        }))
      : [
          {
            name: (incomingLead.contactName || '').trim() || 'Colleague',
            title: (incomingLead.contactTitle || '').trim() || 'Position Holder',
            email: (incomingLead.email || '').toLowerCase().trim(),
            phone: (incomingLead.phone || '').trim(),
            linkedinUrl: incomingLead.linkedinUrl,
          },
        ];

  let addedNewContact = false;
  const primaryIncomingName = incomingCandidates[0]?.name || 'Colleague';
  const primaryIncomingEmail = incomingCandidates[0]?.email || '';

  incomingCandidates.forEach((cand) => {
    const isGenericName = GENERIC_CONTACT_NAMES.has(cand.name.toLowerCase());

    const existingContactIndex = contacts.findIndex((c) => {
      const cEmail = (c.email || '').toLowerCase().trim();
      if (cand.email && cEmail) {
        return cEmail === cand.email;
      }
      if (!isGenericName && cand.name && c.name.toLowerCase().trim() === cand.name.toLowerCase().trim()) {
        return true;
      }
      return false;
    });

    if (existingContactIndex >= 0) {
      const current = contacts[existingContactIndex];
      const currentIsGeneric = GENERIC_CONTACT_NAMES.has((current.name || '').toLowerCase().trim());
      contacts[existingContactIndex] = {
        ...current,
        name: currentIsGeneric && !isGenericName ? cand.name : current.name,
        title: cand.title !== 'Position Holder' ? cand.title : current.title,
        email: cand.email || current.email,
        phone: cand.phone || current.phone,
        linkedinUrl: cand.linkedinUrl || current.linkedinUrl,
      };
    } else {
      addedNewContact = true;
      contacts.push({
        id: `pos-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: cand.name,
        title: cand.title,
        email: cand.email,
        phone: cand.phone,
        linkedinUrl: cand.linkedinUrl,
        isPrimary: false,
        status: 'New Lead',
        selectedForOutreach: true,
      });
    }
  });

  // Update primary contact fields if existing was generic or missing
  const existingIsGeneric =
    !existing.contactName || GENERIC_CONTACT_NAMES.has(existing.contactName.toLowerCase().trim());
  const updatedPrimaryName =
    existingIsGeneric && !GENERIC_CONTACT_NAMES.has(primaryIncomingName.toLowerCase())
      ? primaryIncomingName
      : existing.contactName;

  const updatedPrimaryEmail =
    !existing.email || existing.email.includes('info@') || existing.email.includes('contact@')
      ? primaryIncomingEmail || existing.email
      : existing.email;

  const merged: Prospect = {
    ...existing,
    contactName: updatedPrimaryName,
    email: updatedPrimaryEmail,
    contacts,
    // Enrich missing company metadata if incoming has better info
    location: existing.location === 'London, UK' && incomingLead.location ? incomingLead.location : existing.location,
    facilityType:
      (existing.facilityType || '').includes('Estate') && incomingLead.facilityType
        ? incomingLead.facilityType
        : existing.facilityType,
    targetIndustry: existing.targetIndustry || incomingLead.targetIndustry,
    headcount: existing.headcount === 85 && incomingLead.headcount ? incomingLead.headcount : existing.headcount,
    estimatedSqFt:
      existing.estimatedSqFt === '150,000 sq ft' && incomingLead.estimatedSqFt
        ? incomingLead.estimatedSqFt
        : existing.estimatedSqFt,
  };

  return {
    merged,
    addedNewContact,
    contactName: primaryIncomingName,
  };
}

/**
 * Ingests a batch of incoming leads, checking each one against existing prospects
 * and previously ingested leads in the same batch. Merges duplicates under one company
 * profile with multiple position holders.
 */
export function ingestAndMergeBatch(
  incomingLeads: Prospect[],
  existingProspects: Prospect[]
): {
  finalProspects: Prospect[];
  newCompaniesCount: number;
  mergedContactsCount: number;
  mergeLogs: Array<{ companyName: string; contactName: string; contactTitle: string; reason: string }>;
} {
  const currentProspects = [...existingProspects];
  let newCompaniesCount = 0;
  let mergedContactsCount = 0;
  const mergeLogs: Array<{ companyName: string; contactName: string; contactTitle: string; reason: string }> = [];

  incomingLeads.forEach((lead) => {
    const matchResult = findMatchingProspect(lead, currentProspects);

    if (matchResult) {
      // Find index in currentProspects
      const targetIndex = currentProspects.findIndex((p) => p.id === matchResult.match.id);
      if (targetIndex >= 0) {
        const { merged, addedNewContact, contactName } = mergeLeadIntoCompanyProfile(currentProspects[targetIndex], lead);
        currentProspects[targetIndex] = merged;
        if (addedNewContact) {
          mergedContactsCount++;
          mergeLogs.push({
            companyName: merged.companyName,
            contactName: contactName,
            contactTitle: lead.contactTitle || 'Position Holder',
            reason: matchResult.matchReason,
          });
        }
      }
    } else {
      // Brand new company profile — guarantee permanent internal-only Unique Site ID
      newCompaniesCount++;
      const assignedSiteId =
        lead.siteId &&
        lead.siteId.trim() &&
        !currentProspects.some(
          (p) => p.siteId?.toUpperCase() === lead.siteId?.trim().toUpperCase()
        )
          ? lead.siteId.trim().toUpperCase()
          : generateUniqueSiteId(lead.serviceVertical || 'Digitized FM', currentProspects);

      const initializedLead: Prospect = {
        ...lead,
        siteId: assignedSiteId,
        contacts: ensureContacts(lead),
      };
      currentProspects.unshift(initializedLead);
    }
  });

  return {
    finalProspects: currentProspects,
    newCompaniesCount,
    mergedContactsCount,
    mergeLogs,
  };
}
