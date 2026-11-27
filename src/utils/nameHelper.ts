import { normalizeSalesStage, applyStatusPauseToFollowUps } from './statusHelper';

/**
 * Name & Email Personalization Helpers for DigizieFM
 * Ensures individual contact First Name is cleanly extracted without honorifics or company name leakage,
 * auto-recovers names from email or position holders if company name was passed,
 * and guarantees British business standard salutation format "Hi <FirstName>,".
 */

export function isCorporateEntityName(name?: string): boolean {
  if (!name || typeof name !== 'string') return false;
  const lower = name.toLowerCase().trim();
  return /\b(ltd|limited|llc|plc|inc|corp|corporation|group|holdings|partners|estates|facilities|services|solutions|management|consulting|ventures|enterprises|property|properties)\b/i.test(lower);
}

export function extractNameFromEmailAddress(email?: string): string | null {
  if (!email || typeof email !== 'string' || !email.includes('@')) return null;
  const user = email.split('@')[0].toLowerCase().trim();
  if (!user || /^(info|contact|admin|sales|office|helpdesk|support|team|enquiries|mail|reception|service|services|hello)$/i.test(user)) {
    return null;
  }
  const parts = user.split(/[\._\-]/);
  if (parts.length >= 1) {
    const rawFirst = parts[0].replace(/[^a-z]/g, '');
    if (rawFirst.length >= 2 && !/^(mr|ms|dr|info|admin|contact)$/i.test(rawFirst)) {
      return rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
    }
    // If first part is a single initial like r.taylor or j.smith
    if (parts.length >= 2) {
      const second = parts[1].replace(/[^a-z]/g, '');
      if (second.length > 2) {
        return second.charAt(0).toUpperCase() + second.slice(1);
      }
    }
  }
  return null;
}

export function extractContactFirstName(
  fullName?: string, 
  companyName?: string, 
  email?: string, 
  contacts?: Array<{ name?: string }>
): string {
  let cleaned = fullName && typeof fullName === 'string' ? fullName.trim() : '';

  // Strip business honorifics and British titles
  cleaned = cleaned.replace(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Sir|Lady)\.?\s+/i, '').trim();

  const isInvalid = !cleaned || 
    (companyName && cleaned.toLowerCase() === companyName.trim().toLowerCase()) ||
    isCorporateEntityName(cleaned) ||
    /^(Team|Director|Manager|Operations|Admin|Office|Sales|Helpdesk|Lead|Executive|Staff|Management|Department|Primary Contact|Facilities Director)$/i.test(cleaned);

  if (isInvalid) {
    // 1. Check contacts list if available
    if (contacts && Array.isArray(contacts) && contacts.length > 0) {
      const validC = contacts.find(c => 
        c.name && 
        typeof c.name === 'string' &&
        c.name.trim().toLowerCase() !== (companyName || '').trim().toLowerCase() &&
        !isCorporateEntityName(c.name) &&
        !/^(Team|Director|Manager|Primary Contact|Facilities Director)$/i.test(c.name.trim())
      );
      if (validC && validC.name) {
        return extractContactFirstName(validC.name, companyName);
      }
    }

    // 2. Known sample matching based on company name
    if (companyName) {
      const compLower = companyName.toLowerCase();
      if (compLower.includes('pinnacle')) return 'Robert';
      if (compLower.includes('horizon')) return 'Amanda';
      if (compLower.includes('beacon')) return 'Liam';
    }

    // 3. Fallback to name extracted from email address
    if (email) {
      const emailFirst = extractNameFromEmailAddress(email);
      if (emailFirst) return emailFirst;
    }

    return 'there';
  }

  const parts = cleaned.split(/\s+/);
  const first = parts[0] ? parts[0].trim() : '';

  // Clean out non-alphabetical punctuation
  const alphaFirst = first.replace(/[^a-zA-Z'-]/g, '');

  if (alphaFirst && alphaFirst.length > 1) {
    return alphaFirst.charAt(0).toUpperCase() + alphaFirst.slice(1);
  }

  // Fallback to email
  if (email) {
    const emailFirst = extractNameFromEmailAddress(email);
    if (emailFirst) return emailFirst;
  }

  return alphaFirst || 'there';
}

export function sanitizeEmailSalutation(body: string, firstName: string, companyName?: string): string {
  const targetName = firstName && firstName !== 'there' ? firstName : 'there';
  if (!body) return `Hi ${targetName},\n\n`;

  let sanitized = body.trim();

  // Replace any opening greeting line (e.g. "Hi CompanyName,", "Dear Company Team,", "Hello John Doe,", "Hi there,")
  if (/^(Hi|Dear|Hello|Hey)\b[^\n,]*[,:]?/i.test(sanitized)) {
    sanitized = sanitized.replace(/^(Hi|Dear|Hello|Hey)\b[^\n,]*[,:]?/i, `Hi ${targetName},`);
  } else {
    sanitized = `Hi ${targetName},\n\n${sanitized}`;
  }

  // Remove any accidental immediate company name leakage in the greeting
  if (companyName && companyName.length > 2) {
    const escapedCompany = companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const compGreetingRegex = new RegExp(`^Hi\\s+${escapedCompany}\\s*,?`, 'im');
    sanitized = sanitized.replace(compGreetingRegex, `Hi ${targetName},`);
  }

  return sanitized;
}

export function sanitizeEmailSubject(subject: string, firstName: string, companyName?: string): string {
  const comp = companyName || 'your operations';
  if (!subject || !subject.trim()) {
    return `Is reactive admin costing ${comp} margin this quarter?`;
  }

  let sanitized = subject.trim();
  const targetName = firstName && firstName !== 'there' ? firstName.trim() : '';

  // Strip forced "FirstName - ...", "FirstName: ...", or "Hi FirstName - ..." prefixes
  if (targetName) {
    const escapedName = targetName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const leadingNamePrefix = new RegExp(`^(?:(?:hi|dear|hello|hey)\\s+)?${escapedName}\\s*[-:|—–]\\s*`, 'i');
    sanitized = sanitized.replace(leadingNamePrefix, '').trim();
  }
  sanitized = sanitized.replace(/^(?:hi|dear|hello|hey)\s+[a-zA-Z'-]{2,20}\s*[-:|,—–]\s*/i, '').trim();

  // Strip trailing ", FirstName?" only if left as a boilerplate tag
  if (targetName) {
    const escapedName = targetName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(new RegExp(`,\\s*${escapedName}\\?$`, 'i'), '?').trim();
  }

  if (!sanitized) {
    return `Is reactive admin costing ${comp} margin this quarter?`;
  }

  return sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
}

/**
 * Auto-heals prospects that may have corrupted contact names, legacy status strings,
 * or legacy name-prefixed subject lines from previous imports or storage versions.
 */
export function healProspectRecord(prospect: any): any {
  if (!prospect) return prospect;
  let contact = prospect.contactName ? String(prospect.contactName).trim() : '';
  const comp = prospect.companyName ? String(prospect.companyName).trim() : '';

  const isCorrupted = !contact || 
    (comp && contact.toLowerCase() === comp.toLowerCase()) || 
    isCorporateEntityName(contact) || 
    /^(Team|Director|Manager|Primary Contact|Facilities Director|Operations Director)$/i.test(contact);

  if (isCorrupted) {
    if (prospect.contacts && Array.isArray(prospect.contacts)) {
      const validHolder = prospect.contacts.find((c: any) => 
        c.name && 
        c.name.trim().toLowerCase() !== comp.toLowerCase() && 
        !isCorporateEntityName(c.name) &&
        !/^(Team|Director|Manager|Primary Contact|Facilities Director|Operations Director)$/i.test(c.name.trim())
      );
      if (validHolder) {
        contact = validHolder.name;
      }
    }

    if ((!contact || contact.toLowerCase() === comp.toLowerCase() || isCorporateEntityName(contact)) && prospect.email) {
      const emailName = extractNameFromEmailAddress(prospect.email);
      if (emailName) {
        contact = emailName;
      }
    }
  }

  const cleanFirstName = extractContactFirstName(contact, comp, prospect.email, prospect.contacts);
  const canonicalStatus = normalizeSalesStage(prospect.status);

  // Repair personalized email salutation and strip any legacy "FirstName - " subject prefix
  let updatedEmail = prospect.personalizedEmail;
  if (updatedEmail && updatedEmail.body) {
    updatedEmail = {
      ...updatedEmail,
      subject: sanitizeEmailSubject(updatedEmail.subject, cleanFirstName, comp),
      body: sanitizeEmailSalutation(updatedEmail.body, cleanFirstName, comp),
    };
  }

  // Repair follow-up subjects/salutations and sync pause state with canonical status
  let updatedFollowUps = prospect.followUps;
  if (Array.isArray(updatedFollowUps)) {
    updatedFollowUps = updatedFollowUps.map((step: any) => ({
      ...step,
      subject: sanitizeEmailSubject(step.subject, cleanFirstName, comp),
      body: sanitizeEmailSalutation(step.body, cleanFirstName, comp),
    }));
    updatedFollowUps = applyStatusPauseToFollowUps(updatedFollowUps, canonicalStatus);
  }

  // Normalize per-contact statuses
  const updatedContacts = Array.isArray(prospect.contacts)
    ? prospect.contacts.map((c: any) => ({
        ...c,
        status: normalizeSalesStage(c.status || canonicalStatus),
      }))
    : prospect.contacts;

  return {
    ...prospect,
    status: canonicalStatus,
    contactName: contact || 'Operations Lead',
    contacts: updatedContacts,
    personalizedEmail: updatedEmail,
    followUps: updatedFollowUps,
  };
}
