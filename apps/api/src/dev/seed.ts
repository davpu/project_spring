/**
 * Fills the local database with a demo account to click around in:
 * `pnpm db:seed`. Running it again replaces the demo account and its data, so
 * the readings end "now" again; nothing else in the database is touched.
 *
 * Local development only: it refuses to run with NODE_ENV=production.
 */
import 'dotenv/config';
import {
  createDb,
  eq,
  gateways,
  planters,
  plants,
  readings,
  users,
} from '@org/db';
import type { Metric } from '@org/shared';
import { hashPassword } from '../auth/password';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'Spring95demo';

const DAYS = 30;
const STEP_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

type PlanterSeed = {
  name: string;
  sensorKey: string;
  /** Soil moisture right after watering, and how many points it loses a day. */
  wet: number;
  dryPerDay: number;
  /** Days between waterings, and how long ago the last one was. */
  waterEvery: number;
  wateredDaysAgo: number;
  /** Indoors the air is warmer and steadier. */
  indoor: boolean;
  plants: {
    species: string;
    lifecycle: 'annual' | 'biennial' | 'perennial';
    plantedAt: string;
  }[];
};

const GATEWAYS: {
  name: string;
  lastSeenHoursAgo: number;
  planters: PlanterSeed[];
}[] = [
  {
    name: 'Balcony',
    lastSeenHoursAgo: 0,
    planters: [
      {
        name: 'Basil box',
        sensorKey: 'node-1',
        wet: 68,
        dryPerDay: 9,
        waterEvery: 4,
        wateredDaysAgo: 1.5,
        indoor: false,
        plants: [
          { species: 'Basil', lifecycle: 'annual', plantedAt: '2026-05-01' },
          {
            species: 'Parsley',
            lifecycle: 'biennial',
            plantedAt: '2026-04-12',
          },
        ],
      },
      {
        // Last watered long ago: shows up under "Needs water".
        name: 'Tomatoes',
        sensorKey: 'node-2',
        wet: 72,
        dryPerDay: 11,
        waterEvery: 5,
        wateredDaysAgo: 4.5,
        indoor: false,
        plants: [
          {
            species: 'Cherry tomato',
            lifecycle: 'annual',
            plantedAt: '2026-04-20',
          },
        ],
      },
    ],
  },
  {
    name: 'Kitchen',
    lastSeenHoursAgo: 3,
    planters: [
      {
        name: 'Mint pot',
        sensorKey: 'node-1',
        wet: 75,
        dryPerDay: 6,
        waterEvery: 6,
        wateredDaysAgo: 2,
        indoor: true,
        plants: [
          { species: 'Mint', lifecycle: 'perennial', plantedAt: '2025-09-03' },
          {
            species: 'Chives',
            lifecycle: 'perennial',
            plantedAt: '2025-09-03',
          },
        ],
      },
    ],
  },
];

/** Small deterministic noise, so every run draws the same curves. */
function noise(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/** Rounds to the sensor's resolution, without float noise like 23.900000000000002. */
const round = (value: number, step: number) =>
  Number((Math.round(value / step) * step).toFixed(1));

function series(p: PlanterSeed, index: number, end: number) {
  const rows: { time: Date; metric: Metric; value: number }[] = [];
  const count = (DAYS * 24 * HOUR_MS) / STEP_MS;
  const dayMs = 24 * HOUR_MS;
  const cycleMs = p.waterEvery * dayMs;
  const lastWatering = end - p.wateredDaysAgo * dayMs;
  for (let i = count; i >= 0; i--) {
    const t = end - i * STEP_MS;
    const ageDays =
      ((((t - lastWatering) % cycleMs) + cycleMs) % cycleMs) / dayMs;
    const hour = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    const daylight = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
    const n = noise(i + index * 10_000);

    const soil = Math.max(5, p.wet - p.dryPerDay * ageDays + n * 2);
    const temp = p.indoor
      ? 21.5 + daylight * 1.2 + n
      : 19 + daylight * 6 + n * 2;
    const humidity = p.indoor
      ? 45 - daylight * 4 + n * 3
      : 60 - daylight * 15 + n * 4;

    const time = new Date(t);
    rows.push(
      { time, metric: 'soilHumidity', value: round(soil, 1) },
      { time, metric: 'airTemperature', value: round(temp, 0.1) },
      { time, metric: 'airHumidity', value: round(humidity, 0.1) },
    );
  }
  return rows;
}

async function main() {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('The demo seed is for local development only.');
  }
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is not set (see .env.example).');

  const { db, pool } = createDb(url);
  try {
    // Everything else hangs off the user and goes with it (ON DELETE CASCADE).
    await db.delete(users).where(eq(users.email, DEMO_EMAIL));
    const [user] = await db
      .insert(users)
      .values({
        email: DEMO_EMAIL,
        passwordHash: await hashPassword(DEMO_PASSWORD),
      })
      .returning();
    if (!user) throw new Error('Could not create the demo user.');

    const now = Date.now();
    const end = now - (now % STEP_MS);
    let index = 0;
    let readingCount = 0;
    for (const g of GATEWAYS) {
      const [gateway] = await db
        .insert(gateways)
        .values({
          userId: user.id,
          name: g.name,
          lastSeenAt: new Date(now - g.lastSeenHoursAgo * HOUR_MS),
        })
        .returning();
      if (!gateway) throw new Error(`Could not create gateway ${g.name}.`);

      for (const p of g.planters) {
        const [planter] = await db
          .insert(planters)
          .values({
            gatewayId: gateway.id,
            name: p.name,
            sensorKey: p.sensorKey,
          })
          .returning();
        if (!planter) throw new Error(`Could not create planter ${p.name}.`);

        await db
          .insert(plants)
          .values(
            p.plants.map((plant) => ({ ...plant, planterId: planter.id })),
          );

        // An offline gateway stopped sending when it was last seen.
        const lastReading = end - g.lastSeenHoursAgo * HOUR_MS;
        const rows = series(p, index++, lastReading).map((r) => ({
          ...r,
          planterId: planter.id,
        }));
        for (let i = 0; i < rows.length; i += 5000) {
          await db.insert(readings).values(rows.slice(i, i + 5000));
        }
        readingCount += rows.length;
      }
    }

    console.log(
      `Seeded ${DEMO_EMAIL} / ${DEMO_PASSWORD}: ${GATEWAYS.length} gateways, ` +
        `${GATEWAYS.flatMap((g) => g.planters).length} planters, ` +
        `${readingCount} readings over ${DAYS} days.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
