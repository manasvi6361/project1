import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config, assertProductionConfig } from '../src/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

function loadFrontendDestinations() {
  const destFile = path.resolve(__dirname, '../../src/data/destinations.js');
  const imagesFile = path.resolve(__dirname, '../../src/data/images.json');

  const src = fs.readFileSync(destFile, 'utf8');
  const start = src.indexOf('const base=[');
  const end = src.indexOf('];', start);
  if (start === -1 || end === -1) {
    throw new Error('Could not parse base destinations array from src/data/destinations.js');
  }

  const snippet = src.slice(start, end + 2) + '\nbase;';
  const d = (id, name, city, state, region, category, summary, significance, lat, lng) => ({
    id,
    name,
    city,
    state,
    region,
    category,
    summary,
    significance,
    lat,
    lng,
    image: '',
    gallery: [],
    attribution: '',
  });

  const base = vm.runInNewContext(snippet, { d });
  let images = {};
  if (fs.existsSync(imagesFile)) {
    try {
      images = JSON.parse(fs.readFileSync(imagesFile, 'utf8'));
    } catch {
      images = {};
    }
  }

  return base.map((item) => ({ ...item, ...(images[item.id] || {}) }));
}

const LANGUAGES = [
  { code: 'en', name: 'English', enabled: true },
  { code: 'hi', name: 'Hindi', enabled: false },
  { code: 'ta', name: 'Tamil', enabled: false },
  { code: 'te', name: 'Telugu', enabled: false },
  { code: 'kn', name: 'Kannada', enabled: false },
  { code: 'ml', name: 'Malayalam', enabled: false },
  { code: 'bn', name: 'Bengali', enabled: false },
  { code: 'mr', name: 'Marathi', enabled: false },
  { code: 'gu', name: 'Gujarati', enabled: false },
];

const SAMPLE_ROUTES = [
  {
    id: 'sample-delhi-mughal-trail',
    title: 'Sample Route: Imperial Delhi Heritage Trail',
    description:
      'A curated sample route linking Delhi’s Mughal and Sultanate monuments from the Red Fort to Humayun’s Tomb and Qutub Minar.',
    durationHours: 6,
    difficulty: 'easy',
    stops: [
      { destinationId: 'red-fort', note: 'Begin at the red sandstone Mughal fort in Old Delhi.' },
      { destinationId: 'humayuns-tomb', note: 'Continue to the garden tomb of the second Mughal emperor.' },
      { destinationId: 'qutub-minar', note: 'Conclude at the towering medieval minaret in South Delhi.' },
    ],
  },
  {
    id: 'sample-golden-triangle-landmarks',
    title: 'Sample Route: Agra & Jaipur Royal Monuments',
    description:
      'A classic sample route connecting Agra’s Taj Mahal with Jaipur’s Hawa Mahal and hilltop Amer Fort.',
    durationHours: 14,
    difficulty: 'moderate',
    stops: [
      { destinationId: 'taj-mahal', note: 'Start at the marble mausoleum on the Yamuna river.' },
      { destinationId: 'hawa-mahal', note: 'Visit the pink sandstone facade in Jaipur.' },
      { destinationId: 'amer-fort', note: 'Finish at the hilltop fort-palace above Maota Lake.' },
    ],
  },
  {
    id: 'sample-deccan-karnataka-circuit',
    title: 'Sample Route: Karnataka Heritage Circuit',
    description:
      'A sample southern heritage journey across Hampi, Virupaksha Temple, and Mysore Palace.',
    durationHours: 16,
    difficulty: 'moderate',
    stops: [
      { destinationId: 'hampi', note: 'Explore the Vijayanagara capital ruins.' },
      { destinationId: 'virupaksha-temple', note: 'Visit the active Shiva temple inside the Hampi complex.' },
      { destinationId: 'mysore-palace', note: 'Conclude at the Indo-Saracenic palace in Mysuru.' },
    ],
  },
];

export async function runSeed() {
  assertProductionConfig();

  const destinations = loadFrontendDestinations();
  console.log(`Seeding ${destinations.length} destinations...`);

  for (const dest of destinations) {
    await prisma.destination.upsert({
      where: { id: dest.id },
      update: {
        name: dest.name,
        city: dest.city,
        state: dest.state,
        region: dest.region,
        category: dest.category,
        summary: dest.summary,
        significance: dest.significance,
        lat: dest.lat,
        lng: dest.lng,
        image: dest.image || '',
        attribution: dest.attribution || '',
      },
      create: {
        id: dest.id,
        name: dest.name,
        city: dest.city,
        state: dest.state,
        region: dest.region,
        category: dest.category,
        summary: dest.summary,
        significance: dest.significance,
        lat: dest.lat,
        lng: dest.lng,
        image: dest.image || '',
        attribution: dest.attribution || '',
        published: true,
      },
    });

    if (Array.isArray(dest.gallery) && dest.gallery.length > 0) {
      const existingCount = await prisma.destinationImage.count({
        where: { destinationId: dest.id },
      });
      if (existingCount === 0) {
        await prisma.destinationImage.createMany({
          data: dest.gallery.map((g, idx) => ({
            destinationId: dest.id,
            url: g.url,
            credit: g.credit || '',
            pageUrl: g.page || '',
            sortOrder: idx,
          })),
        });
      }
    }
  }

  for (const lang of LANGUAGES) {
    await prisma.language.upsert({
      where: { code: lang.code },
      update: { name: lang.name },
      create: lang,
    });
  }

  const adminHash = await bcrypt.hash(config.adminPassword, 10);
  await prisma.user.upsert({
    where: { email: config.adminEmail },
    update: {
      role: 'admin',
      passwordHash: adminHash,
    },
    create: {
      name: 'Platform Administrator',
      email: config.adminEmail,
      passwordHash: adminHash,
      role: 'admin',
      preferredLang: 'en',
    },
  });

  for (const route of SAMPLE_ROUTES) {
    const existing = await prisma.route.findUnique({ where: { id: route.id } });
    if (!existing) {
      await prisma.route.create({
        data: {
          id: route.id,
          title: route.title,
          description: route.description,
          durationHours: route.durationHours,
          difficulty: route.difficulty,
          published: true,
          stops: {
            create: route.stops.map((stop, idx) => ({
              destinationId: stop.destinationId,
              note: stop.note,
              sortOrder: idx,
            })),
          },
        },
      });
    }
  }

  console.log('Seed completed successfully.');
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  runSeed()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
