export type LeadSource = 'Companies House' | 'Apollo.io' | 'LinkedIn' | 'Manual' | 'CSV Import';

export type TargetIndustry = 
  | 'Facilities Services / Facilities Management'
  | 'Real Estate'
  | 'Construction'
  | 'Property Management'
  | 'Environmental Services'
  | 'Security Services'
  | 'Cleaning Services';

export type TargetJobTitle =
  | 'CEO / CXO / Managing Director'
  | 'Operations Director / Operations Manager'
  | 'Facilities Manager'
  | 'Helpdesk Manager'
  | 'Property Manager'
  | 'Contract Manager'
  | 'Maintenance Manager'
  | 'Service Desk Manager';

export type IPathServiceOffering =
  | 'PPM Administration'
  | 'Reactive Maintenance Coordination'
  | '24/7/365 Helpdesk Support'
  | 'Compliance Administration'
  | 'Contractor Coordination'
  | 'Procurement & Supply Chain Support'
  | 'Finance & Accounts Support'
  | 'Scheduling and Workforce Coordination'
  | 'Back-Office Administration';

export type ServiceVertical = 
  | 'Digitized FM' 
  | 'Property & Real Estate'
  | 'Healthcare & Clinical'
  | 'Industrial & Manufacturing'
  | 'IT Services' 
  | 'Offshore Work' 
  | 'Healthcare Recruitment'
  | 'Hospitality Recruitment';

export type ReviewStatus = 
  | 'pending_review' 
  | 'approved' 
  | 'rejected' 
  | 'dispatched';

// 19 Company Sales Stages from Section 8 of DigizieFM Specification
export type CompanySalesStage =
  | 'New Lead'
  | 'Research Pending'
  | 'Research Completed'
  | 'Email Drafted'
  | 'Awaiting Approval'
  | 'Initial Email Sent'
  | 'First Follow-up Sent'
  | 'Second Follow-up Sent'
  | 'Third Follow-up Sent'
  | 'Replied'
  | 'Interested'
  | 'Not Interested'
  | 'Discussion Ongoing'
  | 'Meeting Booked'
  | 'Qualified Opportunity'
  | 'Won'
  | 'Lost'
  | 'On Hold'
  | 'Do Not Contact';

export type PipelineStage = 
  | 'lead_ingested' 
  | 'researched' 
  | 'pending_review' 
  | 'step1_sent' 
  | 'followup1_sent' 
  | 'followup2_sent' 
  | 'followup3_sent' 
  | 'meeting_booked' 
  | 'lost'
  | 'won';

export type OutreachStatus = CompanySalesStage | string;
export type LeadStatus = OutreachStatus;

// 4 Required Tone Options from Section 6 of Specification
export type EmailTone = 
  | 'professional_consultative'  // Professional & Consultative
  | 'direct_business'            // Direct & Business-Focused
  | 'insight_opportunity'        // Insight-Led & Opportunity-Focused
  | 'friendly_relationship'      // Friendly & Relationship-Building
  | 'executive'                  // Legacy alias
  | 'consultative'               // Legacy alias
  | 'technical'                  // Legacy alias
  | 'roi'                        // Legacy alias
  | string;                      // Custom / string alias

export interface SalesRep {
  id: string;
  name: string;
  role: string;
  isHeadOfSales: boolean;
  assignedVerticals: ServiceVertical[];
  email: string;
  initials: string;
  avatarColor: string;
  assignedCount: number;
  approvedCount: number;
  meetingsBooked: number;
}

export type NoteCategory = 'General' | 'Call Summary' | 'Meeting' | 'Follow-up';

export interface CompanyNote {
  id: string;
  body: string;
  category: NoteCategory;
  createdAt: string;
  authorName: string;
  authorEmail: string;
  authorRole: UserRole;
}

export interface ConversationMessage {
  id: string;
  timestamp: string;
  sender: 'system' | 'sales_rep' | 'prospect';
  type: 'email_step1' | 'followup1' | 'followup2' | 'followup3' | 'reply_received' | 'internal_note' | 'stage_change';
  subject?: string;
  body: string;
  repName?: string;
  authorEmail?: string;
  authorRole?: UserRole;
  noteCategory?: NoteCategory;
}

export interface ResearchSourceItem {
  finding: string;
  supportingEvidence: string;
  sourceUrl: string;
  publicationDate?: string;
  whyThisMatters: string;
  solution: string;
  title?: string;
  publicationName?: string;
  snippet?: string;
}

// Full 13-Section Deep Research Report structure conforming to Section 5
export interface CompanyResearchReport {
  executiveSummary: string;
  companyBackground: string;
  businessActivities: string;
  recentDevelopments: string;
  potentialChallenges: string[];
  growthOpportunities: string[];
  recommendedServices: string[];
  offshoreSupportValue: string;
  digitalFmValue: string;
  suggestedConversation: string;
  sources: ResearchSourceItem[];
  researchDate: string;
  confidenceLevel: number;
  
  // Categorization
  verifiedFacts: string[];
  evidenceBasedOpportunities: string[];
  hypothesesToValidate: string[];
}

export interface ProspectStudyNotes {
  // 6 Required Deep Research Pillars
  companyOverview?: string;
  businessModelAndServices?: string;
  recentDevelopments?: string;
  keyDecisionMakers?: string;
  potentialOutsourcingOpportunities?: string[];
  confidenceLevel?: number;

  // Operational & outreach fields
  facilityChallenges: string[];
  equipmentFootprint: string;
  complianceRisks: string;
  digizieValueAngle: string;
  personalizedHook: string;
  regionalOpportunity?: string;
  growthSupportAngle?: string;
  confidenceScore: number;
  researchedVertical: ServiceVertical;
  
  // Conforming report object and web citations
  sources?: ResearchSourceItem[];
  report?: CompanyResearchReport;
}

export interface PersonalizedEmail {
  subject: string;
  body: string;
  previewText: string;
  tone: EmailTone;
  digizieBrochureAttached: boolean;
  generatedAt: string;
  serviceVertical: ServiceVertical;
}

export interface FollowUpStep {
  step: number; // 1, 2, 3
  dayDelay: number; // +3, +6, +9 (working days)
  dueDate?: string; // Calendar date when follow-up is scheduled
  subject: string;
  body: string;
  status: 'pending' | 'reviewed' | 'sent' | 'skipped' | 'paused';
  reviewed?: boolean;
  openStrategy?: string;
  sentDate?: string;
  triggerCondition: string;
  isRewriting?: boolean;
}

export interface ProspectEngagement {
  opened: boolean;
  clicks: number;
  replied: boolean;
  spamScore: number;
  openTimestamp?: string;
  replyTimestamp?: string;
  bounced?: boolean;
}

// UK GDPR / PECR Compliance Metadata (Section 18)
export interface UKComplianceRecord {
  lawfulBasis: string; // e.g. "Legitimate Interests - B2B Corporate Subscriber (PECR Reg 22)"
  isCorporateSubscriber: boolean; // Ltd, PLC, LLP
  suppressionStatus: 'active' | 'suppressed' | 'opted_out' | 'do_not_contact';
  outreachEligible: boolean;
  assessedAt: string;
  optOutReason?: string;
}

export interface PositionHolder {
  id: string;
  name: string;
  title: string;
  email: string;
  phone?: string;
  linkedinUrl?: string;
  isPrimary?: boolean;
  status?: OutreachStatus;
  lastContactedAt?: string;
  selectedForOutreach?: boolean;
  gdpr?: UKComplianceRecord;
  engagement?: ProspectEngagement;
}

export interface Prospect {
  id: string;
  /** Internal-only unique company reference (e.g. DFM-1001). Never included in outbound emails. */
  siteId?: string;
  companyName: string;
  contactName: string;
  contactTitle: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  companyNumber: string; // Companies House reg no.
  sicCode: string;
  location: string;
  headcount: number;
  annualRevenue: string;
  facilityType: string;
  estimatedSqFt: string;
  source: LeadSource;
  status: OutreachStatus;
  contacts?: PositionHolder[]; // Master company profile holds multiple contacts

  // Exact B2B Targeting Criteria
  targetIndustry?: TargetIndustry | string;
  targetJobTitle?: TargetJobTitle | string;
  country?: 'United Kingdom' | 'United States' | string;
  serviceOfferingsPitch?: IPathServiceOffering[];
  
  // Sales Team & Vertical Assignment
  assignedRepId: string;
  serviceVertical: ServiceVertical;
  reviewStatus: ReviewStatus;
  pipelineStage: PipelineStage;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;

  // CRM & Emailing
  zohoSynced: boolean;
  zohoLeadId?: string;
  zohoDealStage?: string;
  studyNotes?: ProspectStudyNotes;
  companyReport?: CompanyResearchReport;
  personalizedEmail?: PersonalizedEmail;
  followUps?: FollowUpStep[];
  engagement?: ProspectEngagement;
  conversations: ConversationMessage[];
  /** Audited internal team notes with author identity and exact timestamp. */
  notes?: CompanyNote[];
  createdAt: string;
  lastContactedAt?: string;
  nextFollowUpDate?: string;
  region?: string;
  isDeepResearching?: boolean;

  // Compliance
  gdpr?: UKComplianceRecord;
  estimatedDealValue?: number;
}

export interface SentEmailLog {
  id: string;
  companyId: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  subject: string;
  preview: string;
  body: string;
  sentAt: string;
  step: 'Initial' | 'Follow-up 1' | 'Follow-up 2' | 'Follow-up 3';
  status: 'Delivered' | 'Opened' | 'Replied' | 'Bounced';
  providerMessageId: string;
  threadId: string;
  serviceVertical?: ServiceVertical;
  sentByEmail?: string;
}

export interface SchedulerSettings {
  step1Days: number; // 3-4 working days
  step2Days: number; // 5-6 working days
  step3Days: number; // 8-10 working days
  excludeBankHolidays: boolean;
  timezone: string;
  dailySendingLimit: number;
  hourlySendingLimit?: number;
}

export const ALL_SERVICE_VERTICALS: ServiceVertical[] = [
  'Digitized FM',
  'Property & Real Estate',
  'Healthcare & Clinical',
  'Industrial & Manufacturing',
  'IT Services',
  'Offshore Work',
  'Healthcare Recruitment',
  'Hospitality Recruitment',
];

export type UserRole = 'admin' | 'member';

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  allowedSectors: ServiceVertical[];
  active: boolean;
  isPrimaryAdmin?: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface EmailRateLimitStatus {
  hourlyLimit: number;
  sentLastHour: number;
  remaining: number;
  blocked: boolean;
  nextSlotAt: string | null;
  windowMinutes: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface TimeRangeMetrics {
  leadsLoaded: number;
  emailsSent: number;
  followUpsPending: number;
  emailsPendingReview: number;
  meetingsBooked: number;
  replyRate: number;
  openRate: number;
}

export interface DailyCadenceStats {
  dailyTarget: number;
  sentToday: number;
  step1Sent: number;
  followUp1Sent: number;
  followUp2Sent: number;
  followUp3Sent: number;
  openRate: number;
  replyRate: number;
  bounces: number;
  deliverabilityScore: number;
  hourlySendingRate: number;
  zohoSyncedTotal: number;
}

export interface ApiConfig {
  companiesHouseApiKey: string;
  apolloApiKey: string;
  linkedinApiKey: string;
  zohoDomain: 'zoho.com' | 'zoho.eu' | 'zoho.in';
  zohoClientId: string;
  zohoClientSecret: string;
  zohoRefreshToken: string;
  senderEmail: string;
  senderName: string;
  testRecipientEmail: string;
  isCompaniesHouseConnected: boolean;
  isApolloConnected: boolean;
  isLinkedinConnected: boolean;
  isZohoConnected: boolean;
}
