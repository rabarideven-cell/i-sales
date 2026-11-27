import { CompanySalesStage, FollowUpStep, PipelineStage, Prospect } from '../types';

export const CANONICAL_SALES_STAGES: CompanySalesStage[] = [
  'New Lead',
  'Research Pending',
  'Research Completed',
  'Email Drafted',
  'Awaiting Approval',
  'Initial Email Sent',
  'First Follow-up Sent',
  'Second Follow-up Sent',
  'Third Follow-up Sent',
  'Replied',
  'Interested',
  'Discussion Ongoing',
  'Meeting Booked',
  'Qualified Opportunity',
  'Won',
  'Lost',
  'Not Interested',
  'On Hold',
  'Do Not Contact',
];

const LEGACY_STATUS_MAP: Record<string, CompanySalesStage> = {
  'new': 'New Lead',
  'new lead': 'New Lead',
  'researching': 'Research Pending',
  'research pending': 'Research Pending',
  'studied': 'Research Completed',
  'ai studied': 'Research Completed',
  'research completed': 'Research Completed',
  'email drafted': 'Email Drafted',
  'pending review': 'Awaiting Approval',
  'awaiting approval': 'Awaiting Approval',
  'email queued': 'Awaiting Approval',
  'first email sent': 'Initial Email Sent',
  'initial email sent': 'Initial Email Sent',
  'sent - step 1': 'Initial Email Sent',
  'follow-up 1': 'First Follow-up Sent',
  'follow-up 1 sent': 'First Follow-up Sent',
  'first follow-up sent': 'First Follow-up Sent',
  'follow-up 2': 'Second Follow-up Sent',
  'follow-up 2 sent': 'Second Follow-up Sent',
  'second follow-up sent': 'Second Follow-up Sent',
  'follow-up 3': 'Third Follow-up Sent',
  'follow-up 3 sent': 'Third Follow-up Sent',
  'third follow-up sent': 'Third Follow-up Sent',
  'replied': 'Replied',
  'received reply': 'Replied',
  'replied / interested': 'Replied',
  'interested': 'Interested',
  'discussion ongoing': 'Discussion Ongoing',
  'meeting booked': 'Meeting Booked',
  'qualified opportunity': 'Qualified Opportunity',
  'qualified': 'Qualified Opportunity',
  'won': 'Won',
  'lost': 'Lost',
  'not interested': 'Not Interested',
  'on hold': 'On Hold',
  'do not contact': 'Do Not Contact',
  'unsubscribed': 'Do Not Contact',
};

/**
 * Normalizes any legacy or current status string into one of the 19 canonical CompanySalesStage values.
 */
export function normalizeSalesStage(rawStatus?: string): CompanySalesStage {
  if (!rawStatus || typeof rawStatus !== 'string') return 'New Lead';
  const trimmed = rawStatus.trim();
  if ((CANONICAL_SALES_STAGES as string[]).includes(trimmed)) {
    return trimmed as CompanySalesStage;
  }
  const mapped = LEGACY_STATUS_MAP[trimmed.toLowerCase()];
  return mapped || 'New Lead';
}

export const PAUSE_FOLLOWUP_STAGES = new Set<CompanySalesStage>([
  'Replied',
  'Interested',
  'Discussion Ongoing',
  'Meeting Booked',
  'Qualified Opportunity',
  'Won',
  'Lost',
  'Not Interested',
  'On Hold',
  'Do Not Contact',
]);

export const REPLIED_OR_ENGAGED_STAGES = new Set<CompanySalesStage>([
  'Replied',
  'Interested',
  'Discussion Ongoing',
  'Meeting Booked',
  'Qualified Opportunity',
  'Won',
]);

export const OUTREACH_SENT_STAGES = new Set<CompanySalesStage>([
  'Initial Email Sent',
  'First Follow-up Sent',
  'Second Follow-up Sent',
  'Third Follow-up Sent',
  'Replied',
  'Interested',
  'Discussion Ongoing',
  'Meeting Booked',
  'Qualified Opportunity',
  'Won',
]);

/**
 * Returns true if automated follow-ups for the entire company must be paused
 * (due to reply, meeting, qualification, win/loss, opt-out, or DNC).
 */
export function shouldPauseFollowUps(
  prospect: Pick<Prospect, 'status' | 'pipelineStage' | 'engagement' | 'gdpr'>
): boolean {
  const stage = normalizeSalesStage(prospect.status);
  if (PAUSE_FOLLOWUP_STAGES.has(stage)) return true;
  if (prospect.engagement?.replied) return true;
  if (
    prospect.gdpr?.suppressionStatus === 'do_not_contact' ||
    prospect.gdpr?.suppressionStatus === 'opted_out' ||
    prospect.gdpr?.suppressionStatus === 'suppressed'
  ) {
    return true;
  }
  if (
    prospect.pipelineStage === 'meeting_booked' ||
    prospect.pipelineStage === 'won' ||
    prospect.pipelineStage === 'lost'
  ) {
    return true;
  }
  return false;
}

/**
 * Returns true if the company has already had its initial cold email dispatched.
 */
export function hasInitialOutreachSent(
  prospect: Pick<Prospect, 'status' | 'pipelineStage' | 'lastContactedAt'>
): boolean {
  if (prospect.lastContactedAt) return true;
  const stage = normalizeSalesStage(prospect.status);
  if (OUTREACH_SENT_STAGES.has(stage)) return true;
  if (
    prospect.pipelineStage === 'step1_sent' ||
    prospect.pipelineStage === 'followup1_sent' ||
    prospect.pipelineStage === 'followup2_sent' ||
    prospect.pipelineStage === 'followup3_sent' ||
    prospect.pipelineStage === 'meeting_booked' ||
    prospect.pipelineStage === 'won'
  ) {
    return true;
  }
  return false;
}

export function isRepliedOrEngaged(
  prospect: Pick<Prospect, 'status' | 'pipelineStage' | 'engagement'>
): boolean {
  const stage = normalizeSalesStage(prospect.status);
  return (
    REPLIED_OR_ENGAGED_STAGES.has(stage) ||
    Boolean(prospect.engagement?.replied) ||
    prospect.pipelineStage === 'meeting_booked' ||
    prospect.pipelineStage === 'won'
  );
}

/**
 * Maps a canonical CompanySalesStage to its corresponding PipelineStage.
 */
export function stageToPipelineStage(stage: CompanySalesStage): PipelineStage {
  switch (stage) {
    case 'New Lead':
    case 'Research Pending':
      return 'lead_ingested';
    case 'Research Completed':
    case 'Email Drafted':
      return 'researched';
    case 'Awaiting Approval':
      return 'pending_review';
    case 'Initial Email Sent':
      return 'step1_sent';
    case 'First Follow-up Sent':
      return 'followup1_sent';
    case 'Second Follow-up Sent':
      return 'followup2_sent';
    case 'Third Follow-up Sent':
      return 'followup3_sent';
    case 'Meeting Booked':
      return 'meeting_booked';
    case 'Won':
      return 'won';
    case 'Lost':
    case 'Not Interested':
    case 'Do Not Contact':
      return 'lost';
    case 'Replied':
    case 'Interested':
    case 'Discussion Ongoing':
    case 'Qualified Opportunity':
      return 'step1_sent';
    case 'On Hold':
    default:
      return 'pending_review';
  }
}

/**
 * Automatically pauses unsent follow-up steps when a company enters a reply/closed/DNC stage,
 * and unpauses them if moved back to an active outreach stage.
 */
export function applyStatusPauseToFollowUps(
  followUps: FollowUpStep[] | undefined,
  newStatus: CompanySalesStage
): FollowUpStep[] | undefined {
  if (!followUps || followUps.length === 0) return followUps;
  const shouldPause = PAUSE_FOLLOWUP_STAGES.has(newStatus);

  return followUps.map((step) => {
    if (step.status === 'sent' || step.status === 'skipped') return step;
    if (shouldPause) {
      return { ...step, status: 'paused' };
    }
    if (step.status === 'paused') {
      return { ...step, status: step.reviewed ? 'reviewed' : 'pending' };
    }
    return step;
  });
}

/**
 * Returns consistent Tailwind color classes for any canonical sales stage.
 */
export function getStageBadgeClass(rawStatus?: string): string {
  const stage = normalizeSalesStage(rawStatus);
  switch (stage) {
    case 'Won':
    case 'Meeting Booked':
    case 'Qualified Opportunity':
    case 'Interested':
      return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    case 'Replied':
    case 'Discussion Ongoing':
      return 'bg-teal-50 text-teal-800 border-teal-300';
    case 'First Follow-up Sent':
    case 'Second Follow-up Sent':
    case 'Third Follow-up Sent':
      return 'bg-sky-50 text-sky-800 border-sky-300';
    case 'Initial Email Sent':
      return 'bg-blue-50 text-blue-800 border-blue-300';
    case 'Awaiting Approval':
    case 'Email Drafted':
      return 'bg-amber-50 text-amber-800 border-amber-300';
    case 'Research Completed':
      return 'bg-indigo-50 text-indigo-800 border-indigo-300';
    case 'Lost':
    case 'Not Interested':
    case 'Do Not Contact':
      return 'bg-rose-50 text-rose-800 border-rose-300';
    case 'On Hold':
    case 'Research Pending':
    case 'New Lead':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
