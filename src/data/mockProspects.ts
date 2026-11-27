import { Prospect, SalesRep, ServiceVertical, TargetIndustry, TargetJobTitle, IPathServiceOffering } from '../types';

export const TARGET_INDUSTRIES: TargetIndustry[] = [
  'Facilities Services / Facilities Management',
  'Real Estate',
  'Construction',
  'Property Management',
  'Environmental Services',
  'Security Services',
  'Cleaning Services',
];

export const TARGET_JOB_TITLES: TargetJobTitle[] = [
  'CEO / CXO / Managing Director',
  'Operations Director / Operations Manager',
  'Facilities Manager',
  'Helpdesk Manager',
  'Property Manager',
  'Contract Manager',
  'Maintenance Manager',
  'Service Desk Manager',
];

export const IPATH_CORE_SERVICES: { name: IPathServiceOffering; desc: string; icon: string }[] = [
  { name: 'PPM Administration', desc: 'SFG20 maintenance scheduling, statutory asset tracking & audit logs', icon: 'Calendar' },
  { name: 'Reactive Maintenance Coordination', desc: 'Emergency triage, engineer dispatch & live SLA tracking', icon: 'Flame' },
  { name: '24/7/365 Helpdesk Support', desc: 'Round-the-clock call handling, CAFM ticket logging & rapid response', icon: 'PhoneCall' },
  { name: 'Compliance Administration', desc: 'RAMS verification, gas/fire safety certificates & statutory audits', icon: 'ShieldCheck' },
  { name: 'Contractor Coordination', desc: 'Sub-contractor vetting, PO issuance, clock-in tracking & job sign-offs', icon: 'Users' },
  { name: 'Procurement & Supply Chain Support', desc: 'M&E parts sourcing, vendor pricing negotiation & delivery dispatch', icon: 'Truck' },
  { name: 'Finance & Accounts Support', desc: '3-way invoice matching, work order cost reconciliation & billing export', icon: 'Receipt' },
  { name: 'Scheduling and Workforce Coordination', desc: 'Roster planning, engineer routing, GPS tracking & shift cover', icon: 'Clock' },
  { name: 'Back-Office Administration', desc: 'CAFM/CMMS data hygiene, reporting dashboards & client portal updates', icon: 'FileText' },
];

export const SALES_TEAM: SalesRep[] = [
  {
    id: 'rep-alex',
    name: 'Alex Rivera',
    role: 'Head of Sales',
    isHeadOfSales: true,
    assignedVerticals: ['Digitized FM', 'IT Services', 'Offshore Work', 'Healthcare Recruitment'],
    email: 'alex.rivera@ipathinfotech.com',
    initials: 'AR',
    avatarColor: 'bg-blue-900 text-white',
    assignedCount: 0,
    approvedCount: 0,
    meetingsBooked: 0,
  },
  {
    id: 'rep-marcus',
    name: 'Marcus Thorne',
    role: 'Sales Person 1 (Healthcare & Recruitment)',
    isHeadOfSales: false,
    assignedVerticals: ['Healthcare Recruitment'],
    email: 'marcus.thorne@ipathinfotech.com',
    initials: 'MT',
    avatarColor: 'bg-rose-700 text-white',
    assignedCount: 0,
    approvedCount: 0,
    meetingsBooked: 0,
  },
  {
    id: 'rep-priya',
    name: 'Priya Patel',
    role: 'Sales Person 2 (IT Projects & Digitize FM)',
    isHeadOfSales: false,
    assignedVerticals: ['Digitized FM', 'IT Services'],
    email: 'priya.patel@ipathinfotech.com',
    initials: 'PP',
    avatarColor: 'bg-emerald-700 text-white',
    assignedCount: 0,
    approvedCount: 0,
    meetingsBooked: 0,
  },
];

export const IPATH_SERVICES = {
  company: 'iPath Infotech',
  website: 'https://ipathinfotech.com/',
  brandColors: {
    primaryNavy: '#0B2545',
    royalBlue: '#1E40AF',
    sapphire: '#2563EB',
    cleanWhite: '#FFFFFF',
    canvasGray: '#F8FAFC',
  },
  verticals: {
    'Digitized FM': {
      title: 'Digitized FM & Operational Pods (DigizieFM)',
      tagline: 'PPM Admin, 24/7/365 Helpdesk, SFG20 Compliance & Reactive Coordination',
      collateralName: 'iPath_Digitized_FM_Operations_Deck_2026.pdf',
      provenMetrics: [
        { metric: '32%', label: 'Reduction in reactive maintenance OPEX' },
        { metric: '99.8%', label: 'Statutory compliance & audit accuracy' },
        { metric: '24/7/365', label: 'Continuous helpdesk & engineer dispatch SLA' },
        { metric: '4.2x', label: 'Faster work order resolution turnaround' },
      ],
      coreCapabilities: [
        'PPM Administration & SFG20 Compliance Audits',
        '24/7/365 Reactive Maintenance & Helpdesk Support',
        'Contractor Coordination & RAMS Verification',
        'Finance 3-Way Invoice Matching & Back-Office Administration',
      ],
      targetRoles: ['Operations Director', 'Facilities Manager', 'Helpdesk Manager', 'Contract Manager'],
    },
    'IT Services': {
      title: 'Enterprise IT & Custom Software Engineering',
      tagline: 'Cloud Architecture, CAFM System Integration, Mobile Apps & ERP/CRM',
      collateralName: 'iPath_Enterprise_IT_Capabilities_Deck.pdf',
      provenMetrics: [
        { metric: '45%', label: 'Faster time-to-market on custom software' },
        { metric: '99.9%', label: 'Production uptime SLA across cloud infrastructure' },
        { metric: '15+ Yrs', label: 'Enterprise IT engineering experience' },
        { metric: '120+', label: 'Delivered web, mobile, and cloud migrations' },
      ],
      coreCapabilities: [
        'CAFM & Field Service Mobile App Development (.NET, React, Node)',
        'Cloud Infrastructure & Migration (AWS, Azure, GCP DevOps)',
        'Legacy Architecture Modernization & Database Optimization',
        'Enterprise ERP/CRM Customization & API Integrations',
      ],
      targetRoles: ['Chief Technology Officer', 'Operations Director', 'IT Director', 'Service Desk Manager'],
    },
    'Offshore Work': {
      title: 'Dedicated Offshore Operational Pods & BPO',
      tagline: 'Back-Office FM Admin, Contractor Scheduling & Procurement Support',
      collateralName: 'iPath_Offshore_Delivery_Model_Brief.pdf',
      provenMetrics: [
        { metric: '60%', label: 'Direct operational cost reduction on admin overhead' },
        { metric: '72 Hrs', label: 'Rapid onboarding for pre-vetted specialists' },
        { metric: '0%', label: 'HR & domestic payroll compliance overhead' },
        { metric: 'UK + US', label: 'Hybrid delivery: UK/US client success with India ops center' },
      ],
      coreCapabilities: [
        'Dedicated 24/7 Helpdesk & Ticket Dispatch Pods',
        'Sub-Contractor Work Order & Invoice Auditing',
        'PPM Scheduling & CAFM Data Maintenance',
        'Rigorous ISO 27001 Data Security & IP Protection Guarantee',
      ],
      targetRoles: ['Managing Director', 'Chief Operating Officer', 'Operations Manager', 'Facilities Manager'],
    },
    'Healthcare Recruitment': {
      title: 'Healthcare Staffing & Workforce Coordination',
      tagline: 'Specialized Clinical RPO, Care Home Staffing & CQC Compliance',
      collateralName: 'iPath_Healthcare_Recruitment_Credentials.pdf',
      provenMetrics: [
        { metric: '100%', label: 'CQC & NHS compliant background screening' },
        { metric: '40%', label: 'Lower agency markup vs traditional locum staffing' },
        { metric: '24/7', label: 'Rapid shift fulfillment for care estates & clinics' },
        { metric: '5,000+', label: 'Pre-screened nurses and clinical specialists' },
      ],
      coreCapabilities: [
        'Healthcare Workforce Coordination & Shift Roster Management',
        'Dedicated Care Home & Clinic Staffing Pods',
        'Strict NHS & CQC Enhanced DBS Clearing Compliance',
        'End-to-End Credentialing & Temporary Staffing Administration',
      ],
      targetRoles: ['Operations Director', 'Clinical Director', 'Care Home Operations Manager', 'Head of People'],
    },
    'Property & Real Estate': {
      title: 'Commercial Property & Real Estate Operations',
      tagline: 'Tenant Helpdesk, Common Area PPM, Estate Management & Service Charge Auditing',
      collateralName: 'iPath_Real_Estate_Estate_Operations_Deck.pdf',
      provenMetrics: [
        { metric: '99.4%', label: 'Tenant SLA satisfaction & issue resolution' },
        { metric: '28%', label: 'Reduction in common area reactive repair costs' },
        { metric: '24/7/365', label: 'Continuous tenant helpdesk & emergency dispatch' },
        { metric: '100%', label: 'Service charge invoice and contractor reconciliation' },
      ],
      coreCapabilities: [
        'Multi-Tenant Helpdesk & Portal Ticket Administration',
        'Common Area PPM & Statutory Safety Auditing',
        'Contractor Gate Access, RAMS Vetting & Work Order PO Matching',
        'Service Charge Cost Reconciliation & Billing Support',
      ],
      targetRoles: ['Property Director', 'Head of Property Management', 'Estates Manager', 'Asset Manager'],
    },
    'Healthcare & Clinical': {
      title: 'Healthcare & Clinical Facilities Operations',
      tagline: 'CQC Compliance, Cleanroom Asset Monitoring, 24/7 Clinical Helpdesk & Infection Control Support',
      collateralName: 'iPath_Healthcare_Facilities_Credentials.pdf',
      provenMetrics: [
        { metric: '100%', label: 'CQC statutory compliance and audit readiness' },
        { metric: '15 Min', label: 'Critical clinical plant and medical gas alert response' },
        { metric: '35%', label: 'Admin time saved on staff and contractor vetting' },
        { metric: 'Zero', label: 'Overdue statutory Legionella & fire safety certificates' },
      ],
      coreCapabilities: [
        'CQC Statutory Maintenance Logging & Audit Packs',
        '24/7 Rapid Emergency Triage for Medical & Clinical Plants',
        'Specialist Healthcare Contractor Screening & DBS Verification',
        'Cleanroom, Air Exchange & Medical Gas Compliance Tracking',
      ],
      targetRoles: ['Clinical Operations Director', 'Estates Director', 'Hospital Facilities Manager', 'Care Quality Lead'],
    },
    'Industrial & Manufacturing': {
      title: 'Industrial Estates & Factory Facilities Operations',
      tagline: 'Heavy Plant Maintenance Admin, Shift Engineer Scheduling & Machine Downtime Mitigation',
      collateralName: 'iPath_Industrial_Manufacturing_Facilities_Deck.pdf',
      provenMetrics: [
        { metric: '42%', label: 'Reduction in unexpected machinery downtime' },
        { metric: '99.9%', label: 'Statutory HSE workplace compliance' },
        { metric: '3.8x', label: 'Faster emergency replacement parts procurement' },
        { metric: '24/7', label: 'Continuous factory maintenance helpdesk and engineer dispatch' },
      ],
      coreCapabilities: [
        'Heavy Plant Preventive Maintenance (PPM) Administration',
        'Workforce Shift Roster & Machine Operator Coordination',
        'Critical Spare Parts Sourcing & Supply Chain Support',
        'Statutory PSSR, PUWER, LOLER & Fire Safety Administration',
      ],
      targetRoles: ['Plant Manager', 'Manufacturing Director', 'Maintenance Manager', 'Head of Engineering'],
    },
    'Hospitality Recruitment': {
      title: 'Hospitality & Event Workforce Solutions',
      tagline: 'Hotel, Resort, Restaurant & Event Venue Staffing, Front-of-House & Culinary Rostering',
      collateralName: 'iPath_Hospitality_Workforce_Solutions.pdf',
      provenMetrics: [
        { metric: '98.5%', label: 'Shift fulfillment rate across peak seasonal demands' },
        { metric: '30%', label: 'Lower staffing overhead vs traditional temp agencies' },
        { metric: '24/7', label: 'Emergency shift fill within 90 minutes' },
        { metric: '100%', label: 'Food hygiene, Right-to-Work & hospitality vetted' },
      ],
      coreCapabilities: [
        'Rapid Hotel & Venue Staffing (Front-of-House, F&B, Housekeeping)',
        'Event & Banquet Peak Workforce Coordination',
        'Multi-Site Shift Roster & Mobile Check-in Management',
        'Right-to-Work, Food Safety & Hospitality Compliance Auditing',
      ],
      targetRoles: ['General Manager', 'Hotel Operations Director', 'Food & Beverage Director', 'Talent Acquisition Manager'],
    },
  },
};

export const DFM_SERVICES_IPATH = {
  company: 'iPath Infotech',
  website: 'https://ipathinfotech.com/',
  provenMetrics: IPATH_SERVICES.verticals['Digitized FM'].provenMetrics,
  coreModules: [
    { name: 'PPM Administration', desc: 'SFG20 maintenance scheduling, statutory asset tracking & audit logs across all commercial estates.' },
    { name: 'Reactive Maintenance Coordination', desc: 'Real-time emergency triage, engineer SLA dispatch & mobile QR task updates.' },
    { name: '24/7/365 Helpdesk Support', desc: 'Round-the-clock telephone and CAFM ticket response with sub-15-minute emergency escalations.' },
    { name: 'Compliance Administration', desc: 'RAMS vetting, fire damper, Legionella, gas safe & statutory audit documentation management.' },
    { name: 'Contractor Coordination', desc: 'Sub-contractor portal, work order sign-offs, SLA adherence and mobile gate pass verification.' },
    { name: 'Finance & Accounts Reconciliation', desc: '3-way matching of subcontractor invoices against CAFM work orders and purchase orders.' },
  ],
};

// Initial prospects array (starts empty for clean live testing with real leads)
export const INITIAL_PROSPECTS: Prospect[] = [];

export function generateSampleCsv(): string {
  const headers = [
    'Company Name',
    'Contact Name',
    'Contact Title',
    'Work Email',
    'Phone',
    'Location',
    'Country',
    'Target Industry',
    'Headcount (1-200)',
    'Primary Service Offering Pitch',
    'Company Number',
  ];

  const sampleRows = [
    [
      'Pinnacle Facilities & Estates Ltd',
      'Robert Taylor',
      'Operations Director',
      'r.taylor@pinnacle-fm.co.uk',
      '+44 121 496 0199',
      'Birmingham, UK',
      'United Kingdom',
      'Facilities Services / Facilities Management',
      '95',
      'PPM Administration; 24/7/365 Helpdesk Support',
      '09812401',
    ],
    [
      'Horizon Commercial Property Partners',
      'Amanda Collins',
      'Property Manager',
      'a.collins@horizon-properties.com',
      '+1 (214) 830-1920',
      'Dallas, Texas, USA',
      'United States',
      'Property Management',
      '60',
      'Reactive Maintenance Coordination; Contractor Coordination',
      'TX-928104',
    ],
    [
      'Beacon Environmental & Hygiene Services',
      'Liam Vance',
      'Helpdesk Manager',
      'l.vance@beacon-hygiene.co.uk',
      '+44 161 496 0221',
      'Manchester, UK',
      'United Kingdom',
      'Cleaning Services',
      '130',
      'Scheduling and Workforce Coordination; Compliance Administration',
      '08920192',
    ],
  ];

  return [headers.join(','), ...sampleRows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');
}
