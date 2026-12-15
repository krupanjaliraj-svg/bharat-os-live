import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';

async function main() {
  const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
  const prisma = new PrismaClient({ adapter });

  const clientOrgName = process.env.CLIENT_ORG_NAME || 'Client Enterprise Pvt. Ltd.';
  const clientBrandName = process.env.CLIENT_BRAND_NAME || 'Client Main Brand';
  const clientIndustry = process.env.CLIENT_INDUSTRY || 'Commercial Services';
  const clientLocation = process.env.CLIENT_LOCATION || 'Guntur, Andhra Pradesh';
  const adminName = process.env.CLIENT_ADMIN_NAME || 'Business Owner';
  const adminEmail = process.env.CLIENT_ADMIN_EMAIL || 'owner@clientdomain.com';
  const adminPass = process.env.CLIENT_ADMIN_PASSWORD || 'Welcome@2026';

  const existing = await prisma.organization.findFirst();
  if (existing) {
    console.log('Client workspace already initialized:', existing.name);
    await prisma.$disconnect();
    return;
  }

  const hashedPassword = await bcrypt.hash(adminPass, 10);
  const slug = clientBrandName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const org = await prisma.organization.create({
    data: {
      name: clientOrgName,
      plan: 'ENTERPRISE',
      aiCredits: 10000,
      users: {
        create: {
          name: adminName,
          email: adminEmail.toLowerCase(),
          password: hashedPassword,
          role: 'OWNER',
        },
      },
      companies: {
        create: {
          name: clientBrandName,
          slug,
          industry: clientIndustry,
          location: clientLocation,
          monthlyBudget: 50000,
          brandPrimary: '#F97316',
          brandVoice: 'Professional, Trustworthy, Customer-First',
          integrations: {
            create: [
              { provider: 'WHATSAPP_CLOUD', status: 'DISCONNECTED' },
              { provider: 'META_ADS', status: 'DISCONNECTED' },
              { provider: 'GOOGLE_ADS', status: 'DISCONNECTED' },
              { provider: 'GOOGLE_ANALYTICS', status: 'DISCONNECTED' },
            ],
          },
        },
      },
      auditLogs: {
        create: [
          {
            actor: 'Bharat Technologies Provisioning',
            action: 'DEDICATED_INSTANCE_READY',
            details: `Provisioned dedicated Bharat OS workspace for ${clientBrandName}.`,
          },
        ],
      },
    },
  });

  console.log(`Dedicated Client Ready! Login: ${adminEmail} | Org: ${org.name}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});