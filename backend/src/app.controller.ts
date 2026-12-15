import { Body, Controller, Get, HttpException, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from './prisma/prisma.service';
import { generateBrandAI } from './ai.helper';

function signToken(payload: Record<string, unknown>): string {
  const secret = process.env.JWT_SECRET || 'bharat_os_dev_secret_change_in_prod';
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

@Controller('api')
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      module: 'BHARAT AI MARKETING OS',
      geminiConnected: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'PASTE_YOUR_GEMINI_KEY_HERE'),
      timestamp: new Date().toISOString(),
    };
  }

  // --- AUTHENTICATION (SIGNED HMAC TOKEN) ---
  @Post('auth/login')
  async login(@Body() body: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: body.email?.trim().toLowerCase() },
      include: { org: true },
    });
    if (!user) throw new HttpException('Invalid email or password', HttpStatus.UNAUTHORIZED);

    const valid = await bcrypt.compare(body.password, user.password);
    if (!valid) throw new HttpException('Invalid email or password', HttpStatus.UNAUTHORIZED);

    await this.prisma.auditLog.create({
      data: { actor: user.name, action: 'USER_LOGIN', details: `${user.email} signed in (${user.role})`, orgId: user.orgId },
    });

    return {
      token: signToken({ sub: user.id, role: user.role, orgId: user.orgId }),
      user: { id: user.id, name: user.name, email: user.email, role: user.role, orgName: user.org.name },
    };
  }

  @Get('workspace')
  async getWorkspace(@Query('companyId') companyId?: string) {
    const org = await this.prisma.organization.findFirst({
      include: { companies: true, auditLogs: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
    if (!org || org.companies.length === 0) return { org: null, activeCompany: null };

    const activeCompany = companyId
      ? org.companies.find((c) => c.id === companyId) || org.companies[0]
      : org.companies[0];

    const [leads, campaigns, socialPosts, contentAssets, workflows, competitors, integrations, seoKeywords] = await Promise.all([
      this.prisma.lead.findMany({ where: { companyId: activeCompany.id }, orderBy: { score: 'desc' } }),
      this.prisma.campaign.findMany({ where: { companyId: activeCompany.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.socialPost.findMany({ where: { companyId: activeCompany.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.contentAsset.findMany({ where: { companyId: activeCompany.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.automationFlow.findMany({ where: { companyId: activeCompany.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.competitor.findMany({ where: { companyId: activeCompany.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.integration.findMany({ where: { companyId: activeCompany.id } }),
      this.prisma.seoKeyword.findMany({ where: { companyId: activeCompany.id }, orderBy: { currentRank: 'asc' } }),
    ]);

    const totalSpend = campaigns.reduce((s, c) => s + c.spent, 0) || activeCompany.spentBudget;
    const totalRevenue = campaigns.reduce((s, c) => s + c.revenue, 0) || activeCompany.revenueGen;
    const qualifiedLeads = leads.filter((l) => ['QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED'].includes(l.stage)).length;
    const customersAcquired = leads.filter((l) => l.stage === 'CONVERTED').length;
    const pendingApprovals =
      campaigns.filter((c) => c.approvalStatus === 'PENDING_APPROVAL').length +
      socialPosts.filter((p) => p.approvalStatus === 'PENDING_APPROVAL').length;

    const roas = totalSpend > 0 ? Number((totalRevenue / totalSpend).toFixed(2)) : 0;
    const cac = customersAcquired > 0 ? Math.round(totalSpend / customersAcquired) : 0;
    const cpl = leads.length > 0 ? Math.round(totalSpend / leads.length) : 0;
    const conversionRate = leads.length > 0 ? Number(((customersAcquired / leads.length) * 100).toFixed(1)) : 0;

    return {
      org,
      activeCompany,
      geminiConnected: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'PASTE_YOUR_GEMINI_KEY_HERE'),
      kpis: {
        totalSpend,
        totalRevenue,
        leadsCount: leads.length,
        qualifiedLeads,
        customersAcquired,
        conversionRate,
        cac,
        cpl,
        roas,
        roiPercent: totalSpend > 0 ? Math.round(((totalRevenue - totalSpend) / totalSpend) * 100) : 0,
        pendingApprovals,
        projectedNextMonthRevenue: Math.round(totalRevenue * 1.24),
        projectedNextMonthLeads: Math.max(leads.length + 12, Math.round(leads.length * 1.3)),
      },
      leads,
      campaigns,
      socialPosts,
      contentAssets,
      workflows,
      competitors,
      integrations,
      seoKeywords,
    };
  }

  // --- GST QUOTATION & UPI INVOICE GENERATOR ---
  @Post('quotes/generate')
  async generateGstQuote(
    @Body()
    body: {
      companyId: string;
      clientName: string;
      clientPhone: string;
      clientGstin?: string;
      serviceTitle: string;
      baseAmount: number;
      gstRate: number;
      upiId?: string;
    },
  ) {
    const company = await this.prisma.company.findUnique({ where: { id: body.companyId } });
    if (!company) throw new HttpException('Company not found', HttpStatus.NOT_FOUND);

    const base = Number(body.baseAmount) || 0;
    const rate = Number(body.gstRate) || 18;
    const gstAmount = Math.round((base * rate) / 100);
    const totalAmount = base + gstAmount;
    const quoteNumber = `QT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const upiLink = body.upiId
      ? `upi://pay?pa=${encodeURIComponent(body.upiId)}&pn=${encodeURIComponent(company.name)}&am=${totalAmount}&cu=INR&tn=${encodeURIComponent(quoteNumber)}`
      : '';

    const summaryText = [
      `QUOTATION #${quoteNumber} | ${company.name}`,
      `Client: ${body.clientName} (${body.clientPhone})${body.clientGstin ? ` | GSTIN: ${body.clientGstin}` : ''}`,
      `Service: ${body.serviceTitle}`,
      `Base Amount: INR ${base.toLocaleString()} | GST (${rate}%): INR ${gstAmount.toLocaleString()} | Total: INR ${totalAmount.toLocaleString()}`,
      upiLink ? `UPI Pay Link: ${upiLink}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    await this.prisma.contentAsset.create({
      data: {
        title: `GST Quote ${quoteNumber} - ${body.clientName}`,
        type: 'WHATSAPP_TEMPLATE',
        language: 'English',
        platform: 'GST Quotation',
        body: summaryText,
        companyId: company.id,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actor: 'Sales Desk',
        action: 'QUOTE_GENERATED',
        details: `Generated ${quoteNumber} for ${body.clientName} (INR ${totalAmount.toLocaleString()})`,
        orgId: company.orgId,
      },
    });

    return {
      quoteNumber,
      date: new Date().toLocaleDateString('en-IN'),
      companyName: company.name,
      companyLocation: company.location,
      clientName: body.clientName,
      clientPhone: body.clientPhone,
      clientGstin: body.clientGstin || 'Unregistered / B2C',
      serviceTitle: body.serviceTitle,
      baseAmount: base,
      gstRate: rate,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      gstAmount,
      totalAmount,
      upiLink,
    };
  }

  // --- PUBLIC LEAD CAPTURE (DYNAMIC QR / WEBSITE FORMS) ---
  @Post('public/lead/:slug')
  async capturePublicLead(
    @Param('slug') slug: string,
    @Body() body: { name: string; phone: string; location?: string; source?: string; notes?: string },
  ) {
    const company = await this.prisma.company.findUnique({ where: { slug } });
    if (!company) throw new HttpException('Brand workspace not found', HttpStatus.NOT_FOUND);

    const lead = await this.prisma.lead.create({
      data: {
        name: body.name,
        phone: body.phone,
        location: body.location || company.location,
        source: body.source || 'EXHIBITION',
        stage: 'NEW',
        score: 80,
        notes: body.notes || 'Captured via Public QR / Web Form',
        companyId: company.id,
      },
    });

    await this.prisma.automationFlow.updateMany({
      where: { companyId: company.id, active: true },
      data: { runsCount: { increment: 1 } },
    });

    return { status: 'CAPTURED', leadId: lead.id, company: company.name };
  }

  // --- WHATSAPP CLOUD API WEBHOOK & DIRECT SEND ---
  @Get('webhooks/whatsapp')
  verifyWhatsappWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'bharat_os_verify_2026';
    if (mode === 'subscribe' && token === verifyToken) return challenge;
    throw new HttpException('Webhook verification failed', HttpStatus.FORBIDDEN);
  }

  @Post('webhooks/whatsapp')
  async incomingWhatsapp(@Body() payload: any) {
    const entry = payload?.entry?.[0]?.changes?.[0]?.value;
    const msg = entry?.messages?.[0];
    const contact = entry?.contacts?.[0];
    if (!msg || !msg.from) return { status: 'ignored' };

    const company = await this.prisma.company.findFirst();
    if (!company) return { status: 'no_company' };

    const senderName = contact?.profile?.name || `WhatsApp User (${msg.from.slice(-4)})`;
    const incomingText = msg.text?.body || 'New WhatsApp Inquiry';

    await this.prisma.lead.create({
      data: {
        name: senderName,
        phone: msg.from,
        location: company.location,
        source: 'WHATSAPP',
        stage: 'NEW',
        score: 85,
        notes: `WhatsApp Msg: "${incomingText}"`,
        companyId: company.id,
      },
    });

    if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      const replyText =
        (await generateBrandAI(
          company,
          `Write a warm, concise 2-sentence WhatsApp auto-reply to customer "${senderName}" who just asked: "${incomingText}".`,
          'English',
        )) || `Namaste ${senderName}! Thank you for contacting ${company.name}. Our team will assist you right away.`;

      await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: msg.from,
          type: 'text',
          text: { body: replyText },
        }),
      }).catch((e) => console.error('WhatsApp send error:', e));
    }

    return { status: 'processed' };
  }

  @Post('whatsapp/send')
  async sendWhatsappMessage(@Body() body: { phone: string; message: string; companyId: string }) {
    const cleanPhone = body.phone.replace(/\D/g, '');
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      const resp = await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: { body: body.message },
        }),
      });
      const data = await resp.json();
      return { mode: 'CLOUD_API', apiResponse: data };
    }

    return {
      mode: 'WA_LINK_FALLBACK',
      waUrl: `https://wa.me/${formattedPhone}?text=${encodeURIComponent(body.message)}`,
    };
  }

  @Patch('integrations/:id')
  async updateIntegration(@Param('id') id: string, @Body() body: { status: string; accountId?: string }) {
    return this.prisma.integration.update({
      where: { id },
      data: { status: body.status, accountId: body.accountId || null },
    });
  }

  @Post('companies')
  async createCompany(@Body() body: { name: string; industry: string; location: string; monthlyBudget: number; brandPrimary?: string }) {
    const org = await this.prisma.organization.findFirst();
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
    const company = await this.prisma.company.create({
      data: {
        name: body.name,
        slug,
        industry: body.industry || 'General Business',
        location: body.location || 'Guntur, AP',
        monthlyBudget: Number(body.monthlyBudget) || 25000,
        brandPrimary: body.brandPrimary || '#F97316',
        orgId: org!.id,
        integrations: {
          create: [
            { provider: 'WHATSAPP_CLOUD', status: 'DISCONNECTED' },
            { provider: 'META_ADS', status: 'DISCONNECTED' },
            { provider: 'GOOGLE_ADS', status: 'DISCONNECTED' },
            { provider: 'GOOGLE_ANALYTICS', status: 'DISCONNECTED' },
          ],
        },
      },
    });
    await this.prisma.auditLog.create({
      data: { actor: 'Nagaraju Bakka', action: 'COMPANY_CREATED', details: `Added brand workspace: ${company.name}`, orgId: org!.id },
    });
    return company;
  }

  @Post('companies/seed-bnr-brands')
  async seedAllBnrBrands() {
    const org = await this.prisma.organization.findFirst({ include: { companies: true } });
    const existingNames = new Set(org!.companies.map((c) => c.name.toLowerCase()));

    const portfolio = [
      { name: 'Bharat Home Care', industry: 'Household & Automotive Care Cleaning Products', location: 'Guntur, Andhra Pradesh', monthlyBudget: 40000, brandPrimary: '#0EA5E9', brandVoice: 'Reliable, High-Performance, Dealer-Friendly', guidelines: 'Highlight matte-black automotive care line and Guntur district dealership opportunities. Exclude QR codes.' },
      { name: 'Bharat Academy', industry: '5-Day Intensive AI & Digital Marketing Bootcamps', location: 'Lakshmipuram, Guntur', monthlyBudget: 35000, brandPrimary: '#8B5CF6', brandVoice: 'Practical, Career-Focused, Empowering', guidelines: 'Highlight 5-day hands-on bootcamp + 1-year access to 100+ AI tools for students.' },
      { name: 'Glow Nest', industry: 'One-Gram Gold & Fashion Jewelry', location: 'Guntur & Vijayawada', monthlyBudget: 30000, brandPrimary: '#EAB308', brandVoice: 'Elegant, Festive, Affordable Luxury', guidelines: 'Focus on wedding/festival collections and showroom walk-ins.' },
      { name: 'Vedika', industry: 'Digital Local Event & Wedding Coverage', location: 'Guntur & Amaravati', monthlyBudget: 25000, brandPrimary: '#EC4899', brandVoice: 'Celebratory, Cinematic, Memorable', guidelines: 'Showcase same-day Reels, drone coverage, and digital event albums.' },
      { name: 'Aqua Nest & Pavitra Water', industry: 'Packaged Drinking Water Supply', location: 'Guntur District', monthlyBudget: 25000, brandPrimary: '#06B6D4', brandVoice: 'Pure, Refreshing, Dependable', guidelines: 'Target corporate offices, events, and bulk residential jar subscriptions.' },
      { name: 'Bharat Car Travels', industry: 'Self-Drive & Chauffeur Car Rentals', location: 'Guntur & Vijayawada', monthlyBudget: 25000, brandPrimary: '#F59E0B', brandVoice: 'Safe, Punctual, Comfortable', guidelines: 'Highlight airport transfers, outstation packages, and sanitized fleet.' },
      { name: 'Navyandhra Developers', industry: 'Open Plots & Residential Real Estate', location: 'Guntur, Amaravati & Vinukonda', monthlyBudget: 75000, brandPrimary: '#10B981', brandVoice: 'Trustworthy, High-Appreciation, Transparent', guidelines: 'Highlight clear-title plots and weekend site visits.' },
    ];

    let added = 0;
    for (const b of portfolio) {
      if (existingNames.has(b.name.toLowerCase())) continue;
      await this.prisma.company.create({
        data: {
          name: b.name,
          slug: b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4),
          industry: b.industry,
          location: b.location,
          monthlyBudget: b.monthlyBudget,
          brandPrimary: b.brandPrimary,
          brandVoice: b.brandVoice,
          guidelines: b.guidelines,
          orgId: org!.id,
          integrations: {
            create: [
              { provider: 'WHATSAPP_CLOUD', status: 'DISCONNECTED' },
              { provider: 'META_ADS', status: 'DISCONNECTED' },
            ],
          },
        },
      });
      added++;
    }

    await this.prisma.auditLog.create({
      data: { actor: 'Nagaraju Bakka', action: 'PORTFOLIO_SYNCED', details: `Onboarded ${added} BNR Holdings brand workspaces.`, orgId: org!.id },
    });

    return { added };
  }

  @Post('ai/command')
  async runAiCommand(@Body() body: { prompt: string; companyId: string; language?: string }) {
    const company = await this.prisma.company.findUnique({ where: { id: body.companyId } });
    const p = body.prompt.trim();
    const lang = body.language || 'English';

    const aiStrategy = await generateBrandAI(
      company!,
      `Create a complete actionable marketing plan for: "${p}". Include:
1. Target Audience & Local Geo Strategy
2. Recommended INR Budget Split & Expected CPL/ROAS
3. Ready-to-send WhatsApp / Social Ad Copy in ${lang}
4. 3 Immediate Execution Steps`,
      lang,
    );

    const strategyText =
      aiStrategy ||
      `1. Audience: High-intent buyers in ${company?.location}\n2. Budget: 5,000 test budget\n3. Copy (${lang}): Special offer from ${company?.name} (${company?.location}). Contact us today!`;

    const draftCampaign = await this.prisma.campaign.create({
      data: {
        name: `AI Plan: ${p.slice(0, 42)}${p.length > 42 ? '...' : ''}`,
        objective: p.toLowerCase().includes('festival') ? 'FESTIVAL_OFFER' : 'LEAD_GENERATION',
        channel: p.toLowerCase().includes('whatsapp') ? 'WHATSAPP' : 'MULTI_CHANNEL',
        audience: `${company?.industry || 'Local SME'} prospects in ${company?.location || 'Guntur'}`,
        location: company?.location || 'Guntur, Andhra Pradesh',
        budget: 5000,
        approvalStatus: 'PENDING_APPROVAL',
        status: 'DRAFT',
        creativeCopy: strategyText.slice(0, 1200),
        companyId: company!.id,
      },
    });

    await this.prisma.contentAsset.create({
      data: {
        title: `AI Strategy: ${p.slice(0, 40)}`,
        type: 'AD_COPY',
        language: lang,
        platform: 'Multi-Channel AI Plan',
        body: strategyText,
        companyId: company!.id,
      },
    });

    await this.prisma.organization.update({
      where: { id: company!.orgId },
      data: { aiCredits: { decrement: 25 } },
    });

    await this.prisma.auditLog.create({
      data: {
        actor: aiStrategy ? 'Gemini AI Command Center' : 'AI Command Center',
        action: 'AI_DRAFT_CREATED',
        details: `Generated draft campaign "${draftCampaign.name}" awaiting approval.`,
        orgId: company!.orgId,
      },
    });

    return {
      status: 'AWAITING_APPROVAL',
      poweredByGemini: Boolean(aiStrategy),
      summary: strategyText,
      draftCampaign,
    };
  }

  @Patch('campaigns/:id/approve')
  async approveCampaign(@Param('id') id: string, @Body() body: { decision: 'APPROVED' | 'REJECTED' }) {
    const updated = await this.prisma.campaign.update({
      where: { id },
      data: { approvalStatus: body.decision, status: body.decision === 'APPROVED' ? 'ACTIVE' : 'DRAFT' },
      include: { company: true },
    });
    await this.prisma.auditLog.create({
      data: {
        actor: 'Nagaraju Bakka',
        action: `CAMPAIGN_${body.decision}`,
        details: `${body.decision} campaign "${updated.name}" (Budget: ${updated.budget})`,
        orgId: updated.company.orgId,
      },
    });
    return updated;
  }

  @Patch('social/:id/approve')
  async approveSocial(@Param('id') id: string, @Body() body: { decision: 'APPROVED' | 'REJECTED' }) {
    return this.prisma.socialPost.update({
      where: { id },
      data: { approvalStatus: body.decision, status: body.decision === 'APPROVED' ? 'SCHEDULED' : 'DRAFT' },
    });
  }

  @Post('leads')
  async createLead(@Body() body: { name: string; phone: string; email?: string; location?: string; source?: string; dealValue?: number; notes?: string; companyId: string }) {
    const score = body.source === 'WHATSAPP' || body.source === 'AI_CALL' ? 82 : 65;
    return this.prisma.lead.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email || null,
        location: body.location || 'Guntur',
        source: body.source || 'MANUAL',
        stage: 'NEW',
        score,
        dealValue: Number(body.dealValue) || 0,
        notes: body.notes || null,
        companyId: body.companyId,
      },
    });
  }

  @Post('leads/bulk-csv')
  async bulkImportLeads(@Body() body: { csvText: string; companyId: string; source?: string }) {
    const existing = await this.prisma.lead.findMany({ where: { companyId: body.companyId }, select: { phone: true } });
    const knownPhones = new Set(existing.map((e) => e.phone.replace(/\D/g, '')));

    const lines = body.csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let imported = 0;
    let duplicates = 0;

    for (const line of lines) {
      if (line.toLowerCase().startsWith('name,')) continue;
      const [rawName, rawPhone, rawLoc, rawDeal] = line.split(',').map((s) => s?.trim());
      if (!rawName || !rawPhone) continue;
      const cleanPhone = rawPhone.replace(/\D/g, '');
      if (knownPhones.has(cleanPhone)) {
        duplicates++;
        continue;
      }
      knownPhones.add(cleanPhone);
      await this.prisma.lead.create({
        data: {
          name: rawName,
          phone: rawPhone,
          location: rawLoc || 'Guntur',
          source: body.source || 'EXHIBITION',
          stage: 'NEW',
          score: 70,
          dealValue: Number(rawDeal) || 10000,
          companyId: body.companyId,
        },
      });
      imported++;
    }

    return { imported, duplicates };
  }

  @Patch('leads/:id/stage')
  async updateLeadStage(@Param('id') id: string, @Body() body: { stage: string }) {
    const scoreMap: Record<string, number> = {
      NEW: 50, CONTACTED: 65, INTERESTED: 75, QUALIFIED: 85, PROPOSAL: 90, NEGOTIATION: 95, CONVERTED: 100, LOST: 10,
    };
    return this.prisma.lead.update({
      where: { id },
      data: { stage: body.stage, score: scoreMap[body.stage] ?? 60 },
    });
  }

  @Post('social')
  async createSocialPost(@Body() body: { platform: string; format: string; caption: string; hashtags?: string; language?: string; scheduledFor?: string; companyId: string }) {
    return this.prisma.socialPost.create({
      data: {
        platform: body.platform,
        format: body.format || 'POST',
        caption: body.caption,
        hashtags: body.hashtags || '#BharatOS #GunturBusiness',
        language: body.language || 'English',
        scheduledFor: body.scheduledFor || 'Tomorrow 10:00 AM',
        approvalStatus: 'PENDING_APPROVAL',
        status: 'DRAFT',
        companyId: body.companyId,
      },
    });
  }

  @Post('content')
  async generateContentAsset(@Body() body: { title: string; type: string; language: string; platform: string; topic: string; companyId: string }) {
    const company = await this.prisma.company.findUnique({ where: { id: body.companyId } });
    const aiCopy = await generateBrandAI(
      company!,
      `Write a high-converting ${body.type} for ${body.platform} in ${body.language} about: "${body.topic}". Include a strong hook and call-to-action.`,
      body.language,
    );

    const generated =
      aiCopy ||
      `[${body.language} Copy for ${company?.name}] ${body.topic} - Contact ${company?.name} (${company?.location}) today!`;

    return this.prisma.contentAsset.create({
      data: {
        title: body.title || `${body.type} (${body.language})`,
        type: body.type,
        language: body.language,
        platform: body.platform,
        body: generated,
        companyId: body.companyId,
      },
    });
  }

  @Post('seo/keywords')
  async addSeoKeyword(@Body() body: { keyword: string; targetUrl: string; searchVolume?: number; currentRank?: number; difficulty?: string; companyId: string }) {
    const company = await this.prisma.company.findUnique({ where: { id: body.companyId } });
    const aiMeta = await generateBrandAI(
      company!,
      `Generate an SEO Meta Title (under 60 chars) and Meta Description (under 155 chars) for keyword "${body.keyword}" targeting ${company?.location}. Format as:
TITLE: ...
DESC: ...`,
      'English',
    );

    let metaTitle = `${body.keyword} | ${company?.name} - ${company?.location}`;
    let metaDesc = `Looking for ${body.keyword}? ${company?.name} in ${company?.location} offers trusted solutions. Contact us today!`;

    if (aiMeta) {
      const tMatch = aiMeta.match(/TITLE:\s*(.+)/i);
      const dMatch = aiMeta.match(/DESC:\s*(.+)/i);
      if (tMatch) metaTitle = tMatch[1].trim();
      if (dMatch) metaDesc = dMatch[1].trim();
    }

    return this.prisma.seoKeyword.create({
      data: {
        keyword: body.keyword,
        targetUrl: body.targetUrl || 'https://bharattechnologies.in',
        searchVolume: Number(body.searchVolume) || 1500,
        currentRank: Number(body.currentRank) || 12,
        difficulty: body.difficulty || 'MEDIUM',
        metaTitle,
        metaDesc,
        companyId: body.companyId,
      },
    });
  }

  @Post('seo/audit')
  async runSeoAudit(@Body() body: { url: string; companyId: string }) {
    const company = await this.prisma.company.findUnique({ where: { id: body.companyId } });
    const auditReport = await generateBrandAI(
      company!,
      `Perform a concise, actionable Technical & Local On-Page SEO Audit for URL "${body.url}" for ${company?.name} (${company?.industry}) in ${company?.location}. Include:
1. Title Tag & H1 Optimization
2. Local Google Business Profile & Schema Recommendations
3. 3 High-Intent Local Keywords to Target Immediately
4. Content & Page Speed Quick Wins`,
      'English',
    );

    return {
      url: body.url,
      report:
        auditReport ||
        `1. Add "${company?.location}" to H1 and meta title.\n2. Link Google Business Profile and add LocalBusiness JSON-LD schema.\n3. Compress hero images to WebP for <2s mobile load.`,
    };
  }

  @Post('workflows')
  async createWorkflow(@Body() body: { name: string; triggerType: string; stepsJson: string; companyId: string }) {
    return this.prisma.automationFlow.create({
      data: { name: body.name, triggerType: body.triggerType, stepsJson: body.stepsJson, active: true, companyId: body.companyId },
    });
  }

  @Patch('workflows/:id/toggle')
  async toggleWorkflow(@Param('id') id: string, @Body() body: { active: boolean }) {
    return this.prisma.automationFlow.update({ where: { id }, data: { active: body.active } });
  }

  @Post('competitors')
  async addCompetitor(@Body() body: { name: string; website?: string; positioning: string; pricingNote: string; opportunity: string; companyId: string }) {
    return this.prisma.competitor.create({
      data: {
        name: body.name,
        website: body.website || null,
        positioning: body.positioning,
        pricingNote: body.pricingNote,
        opportunity: body.opportunity,
        companyId: body.companyId,
      },
    });
  }
}