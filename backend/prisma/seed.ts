import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';

async function main() {
  const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
  const prisma = new PrismaClient({ adapter });

  const existing = await prisma.organization.findFirst();
  if (existing) {
    console.log('BNR Holdings Enterprise Organization already seeded.');
    await prisma.$disconnect();
    return;
  }

  const password = await bcrypt.hash('Bharat@2026', 10);
  const org = await prisma.organization.create({
    data: {
      name: 'BNR Holdings Pvt. Ltd.',
      plan: 'ENTERPRISE',
      aiCredits: 25000,
      users: {
        create: {
          name: 'Nagaraju Bakka',
          email: 'admin@bharattechnologies.in',
          password,
          role: 'SUPER_ADMIN',
        },
      },
      auditLogs: {
        create: [
          { actor: 'Nagaraju Bakka', action: 'ORG_INITIALIZED', details: 'Initialized BNR Holdings multi-company marketing OS.' },
        ],
      },
    },
  });

  // Brand 1: Bharat Technologies
  await prisma.company.create({
    data: {
      name: 'Bharat Technologies',
      slug: 'bharat-technologies',
      industry: 'AI Software, Mobile Apps & Digital Marketing',
      location: 'Lakshmipuram Main Road, Guntur - 522006',
      monthlyBudget: 100000,
      spentBudget: 34500,
      revenueGen: 185000,
      brandPrimary: '#F97316',
      brandVoice: 'Innovative, ROI-driven, Enterprise-ready',
      guidelines: 'Never include QR codes on quotations or event posters. Highlight local Guntur & AP SME support.',
      orgId: org.id,
      leads: {
        create: [
          { name: 'Ramesh Babu (Guntur Granites)', phone: '9848012345', location: 'Guntur', source: 'WHATSAPP', stage: 'PROPOSAL', score: 92, dealValue: 45000, notes: 'Needs custom CRM + bulk WhatsApp automation' },
          { name: 'Dr. Sravani Devi (LifeCare Clinic)', phone: '9100901468', location: 'Vijayawada', source: 'AI_CALL', stage: 'CONVERTED', score: 100, dealValue: 60000, notes: 'Signed annual AI voice reminder package' },
          { name: 'Kiran Kumar (Amaravati Builders)', phone: '9989123456', location: 'Guntur', source: 'EXHIBITION', stage: 'QUALIFIED', score: 86, dealValue: 80000, notes: 'Met at Gunta Ground Trade Fair' },
        ],
      },
      campaigns: {
        create: [
          { name: 'Guntur SME AI & WhatsApp Suite', objective: 'LEAD_GENERATION', channel: 'MULTI_CHANNEL', audience: 'Business Owners 25-55', location: 'Guntur & Vijayawada', budget: 25000, spent: 18500, revenue: 125000, leadsGenerated: 64, approvalStatus: 'APPROVED', status: 'ACTIVE', creativeCopy: 'Automate your sales follow-ups with Bharat OS AI Agents.' },
          { name: 'Sankranti Festival Digital Blast', objective: 'FESTIVAL_OFFER', channel: 'WHATSAPP', audience: 'Retail & Real Estate SMEs', location: 'Andhra Pradesh', budget: 15000, spent: 0, revenue: 0, leadsGenerated: 0, approvalStatus: 'PENDING_APPROVAL', status: 'DRAFT', creativeCopy: 'Sankranti Special: Get 1 Year AI Marketing Automation for your business!' },
        ],
      },
      socialPosts: {
        create: [
          { platform: 'INSTAGRAM', format: 'REEL', caption: 'How Guntur businesses are saving 4 hours daily with Bharat OS AI Agents!', hashtags: '#BharatTechnologies #Guntur #AIMarketing', language: 'Telugu', scheduledFor: 'Tomorrow 11:00 AM', approvalStatus: 'APPROVED', status: 'SCHEDULED', likes: 340, reach: 4800 },
          { platform: 'LINKEDIN', format: 'CAROUSEL', caption: '5 Ways Multi-Branch Enterprises Scale Lead Conversion with AI.', hashtags: '#SaaS #B2B #BharatOS', language: 'English', scheduledFor: 'Dec 15, 2026 09:30 AM', approvalStatus: 'PENDING_APPROVAL', status: 'DRAFT', likes: 0, reach: 0 },
        ],
      },
      contentAssets: {
        create: [
          { title: 'Telugu SME WhatsApp Promo', type: 'WHATSAPP_TEMPLATE', language: 'Telugu', platform: 'WhatsApp Cloud API', body: 'నమస్కారం {{name}}! మీ వ్యాపార సేల్స్ మరియు కస్టమర్ ఫాలో-అప్స్ ఆటోమేట్ చేయడానికి Bharat OS ని ఉపయోగించండి.' },
          { title: 'AI Telecalling Qualification Script', type: 'TELECALL_SCRIPT', language: 'English', platform: 'AI Voice Agent', body: 'Hello {{name}}, this is Priya calling from Bharat Technologies Guntur. Are you currently looking to automate your customer inquiries on WhatsApp?' },
        ],
      },
      workflows: {
        create: [
          { name: 'Instant WhatsApp Lead Qualification', triggerType: 'NEW_LEAD', stepsJson: 'New Lead -> Identify Interest -> Send Approved WhatsApp Template -> Wait 2h -> Assign Salesperson if Replied', active: true, runsCount: 142 },
          { name: 'Exhibition Stall Follow-up Sequence', triggerType: 'FORM_SUBMIT', stepsJson: 'Stall Scan -> Tag Exhibition -> Send Brochure PDF -> Schedule AI Call Next Day 10 AM', active: true, runsCount: 89 },
        ],
      },
      competitors: {
        create: [
          { name: 'Local Regional Agencies (Guntur)', website: 'N/A', positioning: 'Manual social posting without CRM or AI automation', pricingNote: '15,000–25,000/mo manual retainers', opportunity: 'Offer full-stack AI CRM + WhatsApp + Voice Agents under one roof at transparent SaaS pricing.' },
        ],
      },
      integrations: {
        create: [
          { provider: 'WHATSAPP_CLOUD', status: 'CONNECTED', accountId: 'WABA-GNT-910090' },
          { provider: 'META_ADS', status: 'CONNECTED', accountId: 'ACT-8841209' },
          { provider: 'GOOGLE_ADS', status: 'DISCONNECTED' },
          { provider: 'GOOGLE_ANALYTICS', status: 'CONNECTED', accountId: 'GA4-BHARAT-01' },
        ],
      },
    },
  });

  // Brand 2: Fruits Fuel
  await prisma.company.create({
    data: {
      name: 'Fruits Fuel',
      slug: 'fruits-fuel',
      industry: 'Fresh Fruit Salad Boxes & Cold-Pressed Juices',
      location: 'Gujjanagundla, Guntur',
      monthlyBudget: 30000,
      spentBudget: 8200,
      revenueGen: 42000,
      brandPrimary: '#10B981',
      brandVoice: 'Fresh, Energetic, Health-First',
      guidelines: 'Emphasize zero-preservative daily morning delivery in Guntur.',
      orgId: org.id,
      leads: {
        create: [
          { name: 'Anitha Reddy', phone: '9440112233', location: 'Gujjanagundla', source: 'INSTAGRAM', stage: 'CONVERTED', score: 100, dealValue: 3600, notes: 'Monthly morning fruit box subscription' },
          { name: 'Vamsi Krishna', phone: '9866554433', location: 'Lakshmipuram', source: 'WHATSAPP', stage: 'INTERESTED', score: 78, dealValue: 2400, notes: 'Asked for corporate office juice combo' },
        ],
      },
      campaigns: {
        create: [
          { name: 'Morning Fitness Subscription Offer', objective: 'LOCAL_PROMOTION', channel: 'INSTAGRAM', audience: 'Health & Gym Enthusiasts 20-45', location: 'Guntur City (5km radius)', budget: 10000, spent: 8200, revenue: 42000, leadsGenerated: 52, approvalStatus: 'APPROVED', status: 'ACTIVE', creativeCopy: 'Start your morning with farm-fresh cut fruit bowls delivered by 7:30 AM!' },
        ],
      },
      integrations: {
        create: [
          { provider: 'WHATSAPP_CLOUD', status: 'CONNECTED', accountId: 'WABA-FF-2026' },
          { provider: 'META_ADS', status: 'CONNECTED', accountId: 'ACT-FF-9921' },
        ],
      },
    },
  });

  console.log('Seeded BNR Holdings Multi-Company Enterprise Marketing OS successfully.');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});