'use client';

import React, { useEffect, useState, useCallback } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

type Company = {
  id: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  monthlyBudget: number;
  brandPrimary: string;
  brandVoice: string;
  guidelines?: string;
};

type Lead = {
  id: string;
  name: string;
  phone: string;
  location: string;
  source: string;
  stage: string;
  score: number;
  dealValue: number;
  notes?: string;
};

type Campaign = {
  id: string;
  name: string;
  objective: string;
  channel: string;
  audience: string;
  location: string;
  budget: number;
  spent: number;
  revenue: number;
  leadsGenerated: number;
  approvalStatus: string;
  status: string;
  creativeCopy: string;
};

type SocialPost = {
  id: string;
  platform: string;
  format: string;
  caption: string;
  hashtags?: string;
  language: string;
  scheduledFor: string;
  approvalStatus: string;
  status: string;
  reach: number;
};

type ContentAsset = {
  id: string;
  title: string;
  type: string;
  language: string;
  platform: string;
  body: string;
};

type AutomationFlow = {
  id: string;
  name: string;
  triggerType: string;
  stepsJson: string;
  active: boolean;
  runsCount: number;
};

type Competitor = {
  id: string;
  name: string;
  website?: string;
  positioning: string;
  pricingNote: string;
  opportunity: string;
};

type Integration = {
  id: string;
  provider: string;
  status: string;
  accountId?: string;
};

type SeoKeyword = {
  id: string;
  keyword: string;
  targetUrl: string;
  searchVolume: number;
  currentRank: number;
  difficulty: string;
  metaTitle?: string;
  metaDesc?: string;
};

type AuditLog = {
  id: string;
  actor: string;
  action: string;
  details: string;
  createdAt: string;
};

type QuotePreview = {
  quoteNumber: string;
  date: string;
  companyName: string;
  companyLocation: string;
  clientName: string;
  clientPhone: string;
  clientGstin: string;
  serviceTitle: string;
  baseAmount: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  gstAmount: number;
  totalAmount: number;
  upiLink: string;
};

const AI_AGENTS = [
  { name: 'Marketing Strategy Agent', role: 'Market research, positioning, budgets & quarterly growth plans', status: 'ACTIVE' },
  { name: 'Social Media Agent', role: 'Posts, captions, hashtags, Reels scripts & calendar scheduling', status: 'ACTIVE' },
  { name: 'Advertising Agent', role: 'Meta & Google Ads planning, ROAS optimization & spend guardrails', status: 'ACTIVE' },
  { name: 'SEO Agent', role: 'Keyword audits, meta tags, blog briefs & Search Console insights', status: 'ACTIVE' },
  { name: 'Lead Generation Agent', role: 'Lead capture, rule-based scoring, qualification & team assignment', status: 'ACTIVE' },
  { name: 'WhatsApp Agent', role: 'Approved templates, segmentation, opt-in broadcasts & replies', status: 'ACTIVE' },
  { name: 'Email Agent', role: 'Newsletters, drip sequences, abandoned inquiry follow-ups & analytics', status: 'ACTIVE' },
  { name: 'Creative Studio Agent', role: 'Brand-locked posters, festival banners, video scripts & aspect ratios', status: 'ACTIVE' },
  { name: 'Competitor Intelligence Agent', role: 'Public pricing, positioning, ad library & keyword gap tracking', status: 'ACTIVE' },
  { name: 'Marketing Analytics Agent', role: 'Multi-touch attribution, CAC/ROAS tracking & measured vs AI forecasts', status: 'ACTIVE' },
];

const PIPELINE_STAGES = ['NEW', 'CONTACTED', 'INTERESTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST'];

export default function BharatAIMarketingOS() {
  const [authUser, setAuthUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [loginEmail, setLoginEmail] = useState('admin@bharattechnologies.in');
  const [loginPass, setLoginPass] = useState('Bharat@2026');
  const [loginErr, setLoginErr] = useState('');

  const [tab, setTab] = useState<'dashboard' | 'command' | 'agents' | 'campaigns' | 'social' | 'leads' | 'studio' | 'automation' | 'competitors' | 'integrations' | 'seo' | 'quotes' | 'enterprise'>('dashboard');
  const [orgName, setOrgName] = useState('BNR Holdings Pvt. Ltd.');
  const [orgPlan, setOrgPlan] = useState('ENTERPRISE');
  const [aiCredits, setAiCredits] = useState(25000);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [leads, setLeads] = useState<Lead[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [contentAssets, setContentAssets] = useState<ContentAsset[]>([]);
  const [workflows, setWorkflows] = useState<AutomationFlow[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [seoKeywords, setSeoKeywords] = useState<SeoKeyword[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [online, setOnline] = useState(false);
  const [geminiLive, setGeminiLive] = useState(false);
  const [csvBox, setCsvBox] = useState(false);
  const [csvText, setCsvText] = useState('Suresh Rao, 9848099887, Guntur, 25000\nPadma Latha, 9100223344, Vijayawada, 18000');

  const [cmdPrompt, setCmdPrompt] = useState('');
  const [cmdLang, setCmdLang] = useState('English');
  const [cmdResponse, setCmdResponse] = useState('');
  const [cmdBusy, setCmdBusy] = useState(false);

  const [newCoModal, setNewCoModal] = useState(false);
  const [coForm, setCoForm] = useState({ name: '', industry: '', location: 'Guntur, AP', monthlyBudget: '25000' });
  const [leadForm, setLeadForm] = useState({ name: '', phone: '', location: 'Guntur', source: 'WHATSAPP', dealValue: '15000', notes: '' });
  const [socialForm, setSocialForm] = useState({ platform: 'INSTAGRAM', format: 'REEL', caption: '', hashtags: '#BharatOS #Guntur', language: 'Telugu', scheduledFor: 'Tomorrow 10:00 AM' });
  const [studioForm, setStudioForm] = useState({ title: '', type: 'AD_COPY', language: 'Telugu', platform: 'WhatsApp + Instagram', topic: '' });
  const [flowForm, setFlowForm] = useState({ name: '', triggerType: 'NEW_LEAD', stepsJson: 'New Lead -> Score > 70 -> Send Approved WhatsApp Template -> Notify Manager' });
  const [compForm, setCompForm] = useState({ name: '', website: '', positioning: '', pricingNote: '', opportunity: '' });
  const [seoForm, setSeoForm] = useState({ keyword: '', targetUrl: 'https://bharattechnologies.in' });
  const [auditUrl, setAuditUrl] = useState('https://bharattechnologies.in');
  const [auditResult, setAuditResult] = useState('');
  const [intgEdits, setIntgEdits] = useState<Record<string, string>>({});

  // GST Quote Generator state
  const [quoteForm, setQuoteForm] = useState({
    clientName: '',
    clientPhone: '',
    clientGstin: '',
    serviceTitle: 'Custom Website + WhatsApp Automation Setup',
    baseAmount: '25000',
    gstRate: '18',
    upiId: 'bharattechnologies@upi',
  });
  const [generatedQuote, setGeneratedQuote] = useState<QuotePreview | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('bharatos_user');
    if (saved) setAuthUser(JSON.parse(saved));
  }, []);

  const refresh = useCallback(async (targetCompanyId?: string) => {
    try {
      const q = targetCompanyId ? `?companyId=${targetCompanyId}` : '';
      const res = await fetch(`${API_URL}/workspace${q}`);
      if (!res.ok) throw new Error('offline');
      const data = await res.json();
      setOnline(true);
      setGeminiLive(Boolean(data.geminiConnected));
      if (data.org) {
        setOrgName(data.org.name);
        setOrgPlan(data.org.plan);
        setAiCredits(data.org.aiCredits);
        setCompanies(data.org.companies || []);
        setAuditLogs(data.org.auditLogs || []);
      }
      setActiveCompany(data.activeCompany);
      setKpis(data.kpis || {});
      setLeads(data.leads || []);
      setCampaigns(data.campaigns || []);
      setSocialPosts(data.socialPosts || []);
      setContentAssets(data.contentAssets || []);
      setWorkflows(data.workflows || []);
      setCompetitors(data.competitors || []);
      setIntegrations(data.integrations || []);
      setSeoKeywords(data.seoKeywords || []);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    if (authUser) refresh();
  }, [authUser, refresh]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr('');
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      if (!res.ok) {
        setLoginErr('Invalid credentials. Check email or password.');
        return;
      }
      const data = await res.json();
      localStorage.setItem('bharatos_user', JSON.stringify(data.user));
      setAuthUser(data.user);
    } catch {
      setLoginErr('Cannot reach Bharat OS backend server on port 3001.');
    }
  }

  async function runCommand(e: React.FormEvent) {
    e.preventDefault();
    if (!cmdPrompt.trim() || !activeCompany) return;
    setCmdBusy(true);
    const res = await fetch(`${API_URL}/ai/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: cmdPrompt, companyId: activeCompany.id, language: cmdLang }),
    });
    const data = await res.json();
    setCmdResponse(data.summary);
    setCmdPrompt('');
    setCmdBusy(false);
    refresh(activeCompany.id);
  }

  async function handleApproval(type: 'campaigns' | 'social', id: string, decision: 'APPROVED' | 'REJECTED') {
    await fetch(`${API_URL}/${type}/${id}/approve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    refresh(activeCompany?.id);
  }

  async function triggerWhatsappLead(lead: Lead) {
    const msg = `Namaste ${lead.name}! Thank you for your inquiry with ${activeCompany?.name}. How can we assist you today?`;
    const res = await fetch(`${API_URL}/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: lead.phone, message: msg, companyId: activeCompany?.id }),
    });
    const data = await res.json();
    if (data.waUrl) {
      window.open(data.waUrl, '_blank');
    } else {
      alert(`WhatsApp Cloud API message sent to ${lead.name}!`);
    }
  }

  if (!authUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-8 space-y-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center font-black text-slate-950 text-lg">
              B
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">BHARAT AI MARKETING OS</h1>
              <p className="text-xs text-orange-400">Dedicated Client Command Center</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Admin / Staff Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Password</label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            {loginErr && <p className="text-xs text-rose-400">{loginErr}</p>}
            <button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold py-2.5 rounded-lg text-sm">
              Sign In to Command Center
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      <aside className="w-64 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between shrink-0 print:hidden">
        <div className="space-y-5">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center font-black text-slate-950">
              B
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight">BHARAT AI MARKETING OS</div>
              <div className="text-[10px] text-orange-400 font-medium">One Platform. Every Channel.</div>
            </div>
          </div>

          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/70 space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
              <span>Active Brand / Company</span>
              <div className="flex gap-2">
                <button onClick={async () => { await fetch(`${API_URL}/companies/seed-bnr-brands`, { method: 'POST' }); refresh(); }} className="text-emerald-400 hover:underline font-semibold">All 8</button>
                <button onClick={() => setNewCoModal(true)} className="text-orange-400 hover:underline font-semibold">+ Add</button>
              </div>
            </div>
            <select
              value={activeCompany?.id || ''}
              onChange={(e) => refresh(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 truncate">{activeCompany?.location}</p>
          </div>

          <nav className="space-y-1 text-xs">
            {[
              { id: 'dashboard', label: '1. Master Dashboard' },
              { id: 'command', label: '2. AI Command Center' },
              { id: 'agents', label: '3. 10 AI Marketing Agents' },
              { id: 'campaigns', label: `4. Campaigns & Approvals (${kpis.pendingApprovals || 0})` },
              { id: 'social', label: '5. Social Media Calendar' },
              { id: 'leads', label: '6. 7-Stage Lead Pipeline' },
              { id: 'studio', label: '7. AI Content & Design Studio' },
              { id: 'automation', label: '8. Visual Workflow Builder' },
              { id: 'competitors', label: '9. Competitor Intelligence' },
              { id: 'integrations', label: '10. API Integrations & QR' },
              { id: 'seo', label: '11. SEO & Local Search Engine' },
              { id: 'quotes', label: '12. GST Quotes & UPI Invoices' },
              { id: 'enterprise', label: '13. Plan, Billing & Audit Logs' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`w-full text-left px-3 py-2 rounded-lg font-medium transition ${
                  tab === item.id
                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-1.5">
          <div className="flex justify-between">
            <span>Holding Org:</span>
            <span className="text-slate-200 font-medium">{orgName}</span>
          </div>
          <div className="flex justify-between">
            <span>AI Credits:</span>
            <span className="text-emerald-400 font-semibold">{aiCredits.toLocaleString()}</span>
          </div>
          <button
            onClick={() => { localStorage.removeItem('bharatos_user'); setAuthUser(null); }}
            className="w-full mt-2 py-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-[11px] font-semibold"
          >
            Sign Out ({authUser.name})
          </button>
        </div>
      </aside>

      <main className="flex-1 p-7 overflow-y-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800 print:hidden">
          <div>
            <h1 className="text-xl font-bold text-white">{activeCompany?.name || 'Bharat OS'} — Marketing Command</h1>
            <p className="text-xs text-slate-400">
              {activeCompany?.industry} • Brand Voice: <span className="text-slate-300">{activeCompany?.brandVoice}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${geminiLive ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30' : 'bg-slate-800 text-slate-400'}`}>
              {geminiLive ? 'Gemini 2.5 AI Live' : 'AI Template Mode'}
            </span>
            <span className="px-3 py-1 rounded-full text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Pending Approvals: <strong>{kpis.pendingApprovals || 0}</strong>
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${online ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
              {online ? 'MySQL + NestJS Live' : 'Backend Offline'}
            </span>
          </div>
        </header>

        {/* 1. MASTER DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Total Marketing Spend', val: `₹${(kpis.totalSpend || 0).toLocaleString()}`, sub: `Budget: ₹${(activeCompany?.monthlyBudget || 0).toLocaleString()}`, color: 'text-white' },
                { label: 'Revenue Generated', val: `₹${(kpis.totalRevenue || 0).toLocaleString()}`, sub: `ROI: ${kpis.roiPercent || 0}% (Measured)`, color: 'text-emerald-400' },
                { label: 'ROAS Multiplier', val: `${kpis.roas || 0}x`, sub: 'Attributed Return', color: 'text-orange-400' },
                { label: 'Total / Qualified Leads', val: `${kpis.leadsCount || 0} / ${kpis.qualifiedLeads || 0}`, sub: `CPL: ₹${kpis.cpl || 0}`, color: 'text-sky-400' },
                { label: 'Customers / CAC', val: `${kpis.customersAcquired || 0} (${kpis.conversionRate || 0}%)`, sub: `CAC: ₹${kpis.cac || 0}`, color: 'text-purple-400' },
              ].map((m, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <p className="text-[11px] text-slate-400 uppercase">{m.label}</p>
                  <p className={`text-2xl font-bold mt-1.5 ${m.color}`}>{m.val}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{m.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">Campaign Performance & Approval Gate</h2>
                {campaigns.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-800/60 rounded-lg flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-sm">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.channel} • Budget: ₹{c.budget.toLocaleString()} • Leads: {c.leadsGenerated}</p>
                    </div>
                    <span className={`text-[11px] px-2.5 py-1 rounded font-semibold ${
                      c.approvalStatus === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {c.approvalStatus}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="font-semibold text-sm">High-Score Qualified Leads</h2>
                {leads.slice(0, 5).map((l) => (
                  <div key={l.id} className="p-3 bg-slate-800/60 rounded-lg flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{l.name} <span className="text-xs text-slate-400">({l.phone})</span></p>
                      <p className="text-xs text-slate-400">{l.location} • {l.source} • Deal: ₹{l.dealValue.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-orange-400">Score {l.score}</span>
                      <p className="text-[11px] text-slate-300">{l.stage}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. AI MARKETING COMMAND CENTER */}
        {tab === 'command' && (
          <div className="max-w-3xl space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold">Natural-Language AI Marketing Command Center</h2>
              <p className="text-xs text-slate-400">
                Give any marketing directive. AI generates strategy, budget, and copy—and holds execution in the <strong>Approval Queue</strong> until you approve spend or publishing.
              </p>
              <form onSubmit={runCommand} className="space-y-3">
                <textarea
                  rows={3}
                  value={cmdPrompt}
                  onChange={(e) => setCmdPrompt(e.target.value)}
                  placeholder="e.g. Create a festival marketing campaign for Guntur SMEs with WhatsApp and Instagram ads..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3.5 text-sm"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={cmdLang}
                    onChange={(e) => setCmdLang(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                  >
                    {['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam'].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <button disabled={cmdBusy} type="submit" className="bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold px-5 py-2 rounded-lg text-xs">
                    {cmdBusy ? 'Generating AI Plan...' : 'Execute AI Strategy & Draft'}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-2 pt-2">
                {[
                  'Find potential customers in Guntur',
                  'Prepare Sankranti festival marketing campaign',
                  'Generate 30 days of social media content',
                  'Generate WhatsApp promotional messages',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCmdPrompt(preset)}
                    className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-full"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {cmdResponse && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 whitespace-pre-line leading-relaxed">
                  {cmdResponse}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. 10 COORDINATED AI MARKETING AGENTS */}
        {tab === 'agents' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {AI_AGENTS.map((ag) => (
              <div key={ag.name} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">{ag.status}</span>
                    <span className="text-[10px] text-slate-500">Approval-Gated</span>
                  </div>
                  <h3 className="font-bold text-sm text-white">{ag.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{ag.role}</p>
                </div>
                <button
                  onClick={() => {
                    setCmdPrompt(`Run ${ag.name} for ${activeCompany?.name}`);
                    setTab('command');
                  }}
                  className="w-full py-2 rounded-lg bg-slate-800 hover:bg-orange-500 hover:text-slate-950 text-xs font-semibold transition"
                >
                  Task Agent →
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 4. CAMPAIGNS & MANDATORY APPROVAL QUEUE */}
        {tab === 'campaigns' && (
          <div className="space-y-4">
            <h2 className="font-bold text-base">Campaign Workflow: Idea → Strategy → Content → Approval → Publishing</h2>
            {campaigns.map((c) => (
              <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold mr-2">{c.channel}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">{c.objective}</span>
                    <h3 className="font-bold text-base mt-1">{c.name}</h3>
                    <p className="text-xs text-slate-400">Audience: {c.audience} • Location: {c.location} • Budget: ₹{c.budget.toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.approvalStatus === 'PENDING_APPROVAL' ? (
                      <>
                        <button onClick={() => handleApproval('campaigns', c.id, 'APPROVED')} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">
                          Approve & Launch
                        </button>
                        <button onClick={() => handleApproval('campaigns', c.id, 'REJECTED')} className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-semibold">
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                        {c.approvalStatus} ({c.status})
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs bg-slate-800/70 p-3 rounded-lg text-slate-300 whitespace-pre-line">{c.creativeCopy}</p>
              </div>
            ))}
          </div>
        )}

        {/* 5. SOCIAL MEDIA CALENDAR */}
        {tab === 'social' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch(`${API_URL}/social`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...socialForm, companyId: activeCompany?.id }),
                });
                setSocialForm({ ...socialForm, caption: '' });
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <select value={socialForm.platform} onChange={(e) => setSocialForm({ ...socialForm, platform: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['INSTAGRAM', 'FACEBOOK', 'YOUTUBE', 'LINKEDIN', 'X', 'PINTEREST'].map((p) => <option key={p}>{p}</option>)}
              </select>
              <select value={socialForm.format} onChange={(e) => setSocialForm({ ...socialForm, format: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['POST', 'REEL', 'STORY', 'CAROUSEL', 'SHORT'].map((f) => <option key={f}>{f}</option>)}
              </select>
              <input placeholder="Post Caption / Hook..." value={socialForm.caption} onChange={(e) => setSocialForm({ ...socialForm, caption: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs md:col-span-2" required />
              <button type="submit" className="bg-orange-500 text-slate-950 font-bold rounded-lg px-4 py-2 text-xs">+ Schedule Post</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {socialPosts.map((p) => (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-400">{p.platform} • {p.format} ({p.language})</span>
                    <span className="text-[11px] text-slate-400">{p.scheduledFor}</span>
                  </div>
                  <p className="text-sm text-slate-200">{p.caption}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-sky-400">{p.hashtags}</span>
                    {p.approvalStatus === 'PENDING_APPROVAL' ? (
                      <button onClick={() => handleApproval('social', p.id, 'APPROVED')} className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 text-[11px] font-bold">
                        Approve Post
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 font-semibold">{p.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. 7-STAGE LEAD GENERATION PIPELINE */}
        {tab === 'leads' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch(`${API_URL}/leads`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...leadForm, companyId: activeCompany?.id }),
                });
                setLeadForm({ name: '', phone: '', location: 'Guntur', source: 'WHATSAPP', dealValue: '15000', notes: '' });
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3"
            >
              <input placeholder="Lead Name *" value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Phone *" value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Location" value={leadForm.location} onChange={(e) => setLeadForm({ ...leadForm, location: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <select value={leadForm.source} onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['WHATSAPP', 'META_ADS', 'GOOGLE_ADS', 'WEBSITE', 'EXHIBITION', 'AI_CALL', 'MANUAL'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <input placeholder="Deal Value (₹)" value={leadForm.dealValue} onChange={(e) => setLeadForm({ ...leadForm, dealValue: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <div className="flex gap-1.5">
                <button type="submit" className="flex-1 bg-orange-500 text-slate-950 font-bold rounded-lg px-3 py-2 text-xs">+ Lead</button>
                <button type="button" onClick={() => setCsvBox(!csvBox)} className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-2 text-xs">CSV</button>
              </div>
            </form>

            {csvBox && (
              <div className="bg-slate-900 border border-orange-500/40 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-orange-300">Bulk CSV Lead Import (Format: Name, Phone, Location, DealValue — duplicates auto-skipped)</p>
                <textarea rows={3} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs font-mono" />
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch(`${API_URL}/leads/bulk-csv`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ csvText, companyId: activeCompany?.id }),
                    });
                    const d = await r.json();
                    alert(`Imported ${d.imported} leads (${d.duplicates} duplicates skipped)`);
                    setCsvBox(false);
                    refresh(activeCompany?.id);
                  }}
                  className="bg-emerald-500 text-slate-950 font-bold px-4 py-1.5 rounded-lg text-xs"
                >
                  Import CSV Now
                </button>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-800 text-slate-400 uppercase">
                  <tr>
                    <th className="p-3.5">Lead</th>
                    <th className="p-3.5">Location</th>
                    <th className="p-3.5">Source</th>
                    <th className="p-3.5">AI Score</th>
                    <th className="p-3.5">Deal Value</th>
                    <th className="p-3.5">Pipeline Stage</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {leads.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 font-semibold">{l.name} <span className="text-slate-400 font-normal">({l.phone})</span></td>
                      <td className="p-3.5 text-slate-300">{l.location}</td>
                      <td className="p-3.5 text-slate-400">{l.source}</td>
                      <td className="p-3.5 font-bold text-orange-400">{l.score}/100</td>
                      <td className="p-3.5 text-emerald-400">₹{l.dealValue.toLocaleString()}</td>
                      <td className="p-3.5">
                        <select
                          value={l.stage}
                          onChange={async (e) => {
                            await fetch(`${API_URL}/leads/${l.id}/stage`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ stage: e.target.value }),
                            });
                            refresh(activeCompany?.id);
                          }}
                          className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                      <td className="p-3.5 flex gap-1.5">
                        <button
                          onClick={() => triggerWhatsappLead(l)}
                          className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-semibold text-[11px] transition"
                        >
                          WhatsApp
                        </button>
                        <button
                          onClick={() => {
                            setQuoteForm({
                              ...quoteForm,
                              clientName: l.name,
                              clientPhone: l.phone,
                              baseAmount: String(l.dealValue || 15000),
                            });
                            setTab('quotes');
                          }}
                          className="px-2.5 py-1 rounded bg-orange-500/20 hover:bg-orange-500 text-orange-300 hover:text-slate-950 font-semibold text-[11px] transition"
                        >
                          GST Quote
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. AI CONTENT & CREATIVE STUDIO */}
        {tab === 'studio' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch(`${API_URL}/content`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...studioForm, companyId: activeCompany?.id }),
                });
                setStudioForm({ ...studioForm, title: '', topic: '' });
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <select value={studioForm.type} onChange={(e) => setStudioForm({ ...studioForm, type: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['AD_COPY', 'REEL_SCRIPT', 'WHATSAPP_TEMPLATE', 'EMAIL_NEWSLETTER', 'SEO_BLOG', 'TELECALL_SCRIPT'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={studioForm.language} onChange={(e) => setStudioForm({ ...studioForm, language: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam'].map((l) => <option key={l}>{l}</option>)}
              </select>
              <input placeholder="Product / Offer Topic *" value={studioForm.topic} onChange={(e) => setStudioForm({ ...studioForm, topic: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs md:col-span-2" required />
              <button type="submit" className="bg-orange-500 text-slate-950 font-bold rounded-lg px-4 py-2 text-xs">Generate & Save Asset</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contentAssets.map((a) => (
                <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-orange-400">{a.type} • {a.language}</span>
                    <span className="text-[11px] text-slate-500">{a.platform}</span>
                  </div>
                  <h4 className="font-semibold text-sm">{a.title}</h4>
                  <p className="text-xs text-slate-300 whitespace-pre-line bg-slate-800/70 p-3 rounded-lg">{a.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. VISUAL AUTOMATION WORKFLOW BUILDER */}
        {tab === 'automation' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch(`${API_URL}/workflows`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...flowForm, companyId: activeCompany?.id }),
                });
                setFlowForm({ ...flowForm, name: '' });
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input placeholder="Workflow Name *" value={flowForm.name} onChange={(e) => setFlowForm({ ...flowForm, name: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <select value={flowForm.triggerType} onChange={(e) => setFlowForm({ ...flowForm, triggerType: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                {['NEW_LEAD', 'WHATSAPP_REPLY', 'FORM_SUBMIT', 'FESTIVAL_DATE'].map((tr) => <option key={tr}>{tr}</option>)}
              </select>
              <input placeholder="Trigger -> Condition -> Action Blocks" value={flowForm.stepsJson} onChange={(e) => setFlowForm({ ...flowForm, stepsJson: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <button type="submit" className="bg-emerald-500 text-slate-950 font-bold rounded-lg px-4 py-2 text-xs">+ Create Automation</button>
            </form>

            <div className="space-y-3">
              {workflows.map((w) => (
                <div key={w.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">{w.triggerType}</span>
                      <h4 className="font-bold text-sm">{w.name}</h4>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 font-mono">{w.stepsJson}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await fetch(`${API_URL}/workflows/${w.id}/toggle`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ active: !w.active }),
                      });
                      refresh(activeCompany?.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${w.active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}
                  >
                    {w.active ? `ACTIVE (${w.runsCount} runs)` : 'PAUSED'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 9. COMPETITOR INTELLIGENCE */}
        {tab === 'competitors' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch(`${API_URL}/competitors`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...compForm, companyId: activeCompany?.id }),
                });
                setCompForm({ name: '', website: '', positioning: '', pricingNote: '', opportunity: '' });
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <input placeholder="Competitor Name *" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Public Positioning *" value={compForm.positioning} onChange={(e) => setCompForm({ ...compForm, positioning: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Public Pricing Tier *" value={compForm.pricingNote} onChange={(e) => setCompForm({ ...compForm, pricingNote: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Market Gap / Opportunity *" value={compForm.opportunity} onChange={(e) => setCompForm({ ...compForm, opportunity: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <button type="submit" className="bg-orange-500 text-slate-950 font-bold rounded-lg px-4 py-2 text-xs">+ Add Competitor</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {competitors.map((comp) => (
                <div key={comp.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
                  <h4 className="font-bold text-base text-white">{comp.name}</h4>
                  <p className="text-xs text-slate-400"><strong>Positioning:</strong> {comp.positioning}</p>
                  <p className="text-xs text-amber-300"><strong>Pricing:</strong> {comp.pricingNote}</p>
                  <p className="text-xs text-emerald-400 bg-emerald-500/10 p-2.5 rounded-lg"><strong>Winning Strategy:</strong> {comp.opportunity}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. INTEGRATIONS HEALTH & DYNAMIC QR ENDPOINT */}
        {tab === 'integrations' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-orange-500/30 rounded-xl p-5 space-y-2">
              <h3 className="font-bold text-sm text-orange-400">Dynamic QR & Website Lead Capture Webhook</h3>
              <p className="text-xs text-slate-400">
                Point your flex banner QR codes, exhibition forms, or website contact forms to this POST endpoint to capture leads automatically into <strong>{activeCompany?.name}</strong>:
              </p>
              <code className="block bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-emerald-400 select-all">
                POST {API_URL}/public/lead/{activeCompany?.slug}
              </code>
              <p className="text-[11px] text-slate-500">
                Meta WhatsApp Cloud Webhook URL: <span className="text-slate-300 font-mono">{API_URL}/webhooks/whatsapp</span>
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {integrations.map((intg) => (
                <div key={intg.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm">{intg.provider.replace('_', ' ')}</h4>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      intg.status === 'CONNECTED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {intg.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      placeholder="Enter Account / Pixel / WABA ID"
                      value={intgEdits[intg.id] ?? intg.accountId ?? ''}
                      onChange={(e) => setIntgEdits({ ...intgEdits, [intg.id]: e.target.value })}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                    />
                    <button
                      onClick={async () => {
                        const newStatus = intg.status === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
                        await fetch(`${API_URL}/integrations/${intg.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ status: newStatus, accountId: intgEdits[intg.id] ?? intg.accountId }),
                        });
                        refresh(activeCompany?.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-orange-500 text-slate-950 font-bold text-xs"
                    >
                      {intg.status === 'CONNECTED' ? 'Disconnect' : 'Save & Connect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 11. SEO & LOCAL SEARCH ENGINE */}
        {tab === 'seo' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await fetch(`${API_URL}/seo/keywords`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...seoForm, companyId: activeCompany?.id }),
                  });
                  setSeoForm({ ...seoForm, keyword: '' });
                  refresh(activeCompany?.id);
                }}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
              >
                <h3 className="font-bold text-sm">Track Keyword & Generate AI Meta Tags</h3>
                <input placeholder="Target Local Keyword (e.g. Best Software Company in Guntur)" value={seoForm.keyword} onChange={(e) => setSeoForm({ ...seoForm, keyword: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
                <input placeholder="Target Page URL" value={seoForm.targetUrl} onChange={(e) => setSeoForm({ ...seoForm, targetUrl: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
                <button type="submit" className="bg-orange-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs">+ Track & Generate Meta</button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch(`${API_URL}/seo/audit`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: auditUrl, companyId: activeCompany?.id }),
                  });
                  const d = await r.json();
                  setAuditResult(d.report);
                }}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
              >
                <h3 className="font-bold text-sm">Instant AI Local SEO Audit</h3>
                <input placeholder="Website URL to Audit" value={auditUrl} onChange={(e) => setAuditUrl(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
                <button type="submit" className="bg-emerald-500 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs">Run AI SEO Audit</button>
                {auditResult && <p className="text-xs text-slate-300 bg-slate-800/70 p-3 rounded-lg whitespace-pre-line">{auditResult}</p>}
              </form>
            </div>

            <div className="space-y-3">
              {seoKeywords.map((kw) => (
                <div key={kw.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-orange-400">{kw.keyword}</span>
                    <span className="text-xs text-slate-400">Rank #{kw.currentRank} • Vol {kw.searchVolume}/mo</span>
                  </div>
                  <p className="text-xs text-emerald-400 font-semibold">{kw.metaTitle}</p>
                  <p className="text-xs text-slate-400">{kw.metaDesc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. GST QUOTATION & UPI INVOICE GENERATOR */}
        {tab === 'quotes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`${API_URL}/quotes/generate`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...quoteForm, companyId: activeCompany?.id }),
                });
                const data = await res.json();
                setGeneratedQuote(data);
                refresh(activeCompany?.id);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3 print:hidden"
            >
              <h2 className="font-bold text-base text-orange-400">1-Click GST Quotation & UPI Link Builder</h2>
              <p className="text-xs text-slate-400">Generate a formal GST quotation for any prospect and share it on WhatsApp or print as PDF.</p>
              <input placeholder="Client / Business Name *" value={quoteForm.clientName} onChange={(e) => setQuoteForm({ ...quoteForm, clientName: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Client WhatsApp Phone *" value={quoteForm.clientPhone} onChange={(e) => setQuoteForm({ ...quoteForm, clientPhone: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
                <input placeholder="Client GSTIN (Optional)" value={quoteForm.clientGstin} onChange={(e) => setQuoteForm({ ...quoteForm, clientGstin: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              </div>
              <input placeholder="Service / Package Description *" value={quoteForm.serviceTitle} onChange={(e) => setQuoteForm({ ...quoteForm, serviceTitle: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" placeholder="Base Amount (₹)" value={quoteForm.baseAmount} onChange={(e) => setQuoteForm({ ...quoteForm, baseAmount: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
                <select value={quoteForm.gstRate} onChange={(e) => setQuoteForm({ ...quoteForm, gstRate: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                  <option value="18">18% GST</option>
                  <option value="12">12% GST</option>
                  <option value="5">5% GST</option>
                  <option value="0">0% Exempt</option>
                </select>
                <input placeholder="Your UPI ID" value={quoteForm.upiId} onChange={(e) => setQuoteForm({ ...quoteForm, upiId: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold py-2.5 rounded-lg text-xs">
                Generate Branded GST Quotation
              </button>
            </form>

            {generatedQuote && (
              <div className="bg-white text-slate-900 rounded-xl p-6 space-y-4 shadow-xl">
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    <h3 className="font-black text-lg text-slate-900">{generatedQuote.companyName}</h3>
                    <p className="text-xs text-slate-600">{generatedQuote.companyLocation}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded bg-orange-100 text-orange-700 font-bold text-xs">TAX QUOTATION</span>
                    <p className="text-xs font-mono mt-1">{generatedQuote.quoteNumber}</p>
                    <p className="text-[11px] text-slate-500">Date: {generatedQuote.date}</p>
                  </div>
                </div>

                <div className="text-xs space-y-1">
                  <p><strong>Billed To:</strong> {generatedQuote.clientName}</p>
                  <p><strong>Phone:</strong> {generatedQuote.clientPhone} • <strong>GSTIN:</strong> {generatedQuote.clientGstin}</p>
                </div>

                <table className="w-full text-xs border border-slate-200">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2 text-left">Description</th>
                      <th className="p-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="p-2">{generatedQuote.serviceTitle}</td>
                      <td className="p-2 text-right">₹{generatedQuote.baseAmount.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-slate-600">CGST ({generatedQuote.gstRate / 2}%) + SGST ({generatedQuote.gstRate / 2}%)</td>
                      <td className="p-2 text-right">₹{generatedQuote.gstAmount.toLocaleString()}</td>
                    </tr>
                    <tr className="font-bold bg-slate-50 text-sm">
                      <td className="p-2">Grand Total (INR)</td>
                      <td className="p-2 text-right text-emerald-700">₹{generatedQuote.totalAmount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>

                {generatedQuote.upiLink && (
                  <p className="text-[11px] bg-slate-100 p-2 rounded font-mono break-all text-slate-700">
                    UPI Payment URI: {generatedQuote.upiLink}
                  </p>
                )}

                <div className="flex gap-3 pt-2 print:hidden">
                  <button
                    onClick={() => window.print()}
                    className="flex-1 bg-slate-900 text-white font-bold py-2 rounded-lg text-xs"
                  >
                    Print / Save as PDF
                  </button>
                  <a
                    href={`https://wa.me/${generatedQuote.clientPhone.replace(/\D/g, '').length === 10 ? '91' + generatedQuote.clientPhone.replace(/\D/g, '') : generatedQuote.clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Namaste ${generatedQuote.clientName}! Here is Quotation ${generatedQuote.quoteNumber} from ${generatedQuote.companyName} for ${generatedQuote.serviceTitle}. Total Payable (incl. GST): ₹${generatedQuote.totalAmount.toLocaleString()}.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-emerald-600 text-white font-bold py-2 rounded-lg text-xs text-center"
                  >
                    Send on WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 13. SAAS COMMERCIALIZATION & AUDIT LOGS */}
        {tab === 'enterprise' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { plan: 'STARTER', price: '₹2,999/mo', desc: '1 Company • 2,000 AI Credits • WhatsApp + CRM' },
                { plan: 'PROFESSIONAL', price: '₹7,999/mo', desc: '3 Companies • 10,000 AI Credits • All 10 AI Agents' },
                { plan: 'BUSINESS', price: '₹19,999/mo', desc: '10 Companies • 35,000 AI Credits • Visual Flows + SEO' },
                { plan: 'ENTERPRISE', price: 'Custom / Active', desc: 'Unlimited Brands • Dedicated Voice AI + White-Label' },
              ].map((tier) => (
                <div key={tier.plan} className={`rounded-xl p-4 border ${orgPlan === tier.plan ? 'bg-orange-500/10 border-orange-500' : 'bg-slate-900 border-slate-800'}`}>
                  <p className="text-xs font-bold text-orange-400">{tier.plan}</p>
                  <p className="text-lg font-bold mt-1">{tier.price}</p>
                  <p className="text-xs text-slate-400 mt-1">{tier.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="font-bold text-sm mb-3">Security & Governance Audit Trail</h3>
              {auditLogs.map((log) => (
                <div key={log.id} className="text-xs flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                  <span><strong className="text-orange-400">[{log.action}]</strong> {log.details}</span>
                  <span className="text-slate-500">{log.actor}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {newCoModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base">Add Brand / Company to {orgName}</h3>
              <button onClick={() => setNewCoModal(false)} className="text-slate-400">✕</button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`${API_URL}/companies`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(coForm),
                });
                const created = await res.json();
                setNewCoModal(false);
                setCoForm({ name: '', industry: '', location: 'Guntur, AP', monthlyBudget: '25000' });
                refresh(created.id);
              }}
              className="space-y-3"
            >
              <input placeholder="Brand / Company Name *" value={coForm.name} onChange={(e) => setCoForm({ ...coForm, name: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Industry *" value={coForm.industry} onChange={(e) => setCoForm({ ...coForm, industry: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" required />
              <input placeholder="Location" value={coForm.location} onChange={(e) => setCoForm({ ...coForm, location: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Monthly Marketing Budget (₹)" value={coForm.monthlyBudget} onChange={(e) => setCoForm({ ...coForm, monthlyBudget: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" />
              <button type="submit" className="w-full bg-orange-500 text-slate-950 font-bold py-2 rounded-lg text-xs">Create Isolated Brand Workspace</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}