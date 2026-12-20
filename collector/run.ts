import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { collectFromKopis } from './kopis.ts';
import { crawlers } from './crawlers/index.ts';
import { mergeConcerts } from './merge.ts';
import { syncLocalPosters } from './posters.ts';
import type { Concert, ConcertsSnapshot, Orchestra, SourceStatus } from './types.ts';

const ROOT = resolve(import.meta.dirname, '..');
const DATA_DIR = resolve(ROOT, 'data');
const POSTERS_DIR = resolve(ROOT, 'public', 'posters');

try {
  process.loadEnvFile(resolve(ROOT, '.env'));
} catch {
  // .env가 없는 환경(CI 등)에서는 기존 환경변수를 그대로 사용
}

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getKstNowIso(): { timestamp: string; today: string } {
  const now = new Date();
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kst = new Date(kstMs);
  const yyyy = kst.getUTCFullYear();
  const mm = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kst.getUTCDate()).padStart(2, '0');
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mi = String(kst.getUTCMinutes()).padStart(2, '0');
  const ss = String(kst.getUTCSeconds()).padStart(2, '0');

  return {
    timestamp: `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+09:00`,
    today: `${yyyy}-${mm}-${dd}`,
  };
}

async function main() {
  const { timestamp, today } = getKstNowIso();
  const orchestras = await readJson<Orchestra[]>(resolve(DATA_DIR, 'orchestras.json'), []);
  const manualRaw = await readJson<Array<Omit<Concert, 'updatedAt'>>>(
    resolve(DATA_DIR, 'manual-concerts.json'),
    [],
  );
  const previousSnapshot = await readJson<ConcertsSnapshot>(
    resolve(DATA_DIR, 'concerts.json'),
    { updatedAt: timestamp, sources: [], concerts: [] },
  );

  const orchestraMap = new Map(orchestras.map((o) => [o.id, o]));
  const freshConcerts: Concert[] = [];
  const sources: SourceStatus[] = [];
  const failedOrchestraIds = new Set<string>();
  let keepPreviousKopis = false;

  // 1. KOPIS Open API 수집
  const kopisApiKey = process.env.KOPIS_API_KEY?.trim();
  if (!kopisApiKey) {
    keepPreviousKopis = true;
    sources.push({
      name: 'kopis',
      ok: false,
      count: 0,
      message: 'KOPIS_API_KEY 환경변수가 설정되지 않아 기존 KOPIS 데이터를 유지합니다.',
    });
    console.warn('[KOPIS] KOPIS_API_KEY is not set; preserving previous KOPIS records.');
  } else {
    try {
      const kopisItems = await collectFromKopis(kopisApiKey, orchestras, timestamp);
      freshConcerts.push(...kopisItems);
      sources.push({ name: 'kopis', ok: true, count: kopisItems.length });
      console.log(`[KOPIS] Collected ${kopisItems.length} concerts.`);
    } catch (err) {
      keepPreviousKopis = true;
      const message = err instanceof Error ? err.message : String(err);
      sources.push({ name: 'kopis', ok: false, count: 0, message });
      console.error(`[KOPIS] Failed: ${message}`);
    }
  }

  // 2. 악단별 웹 크롤링 수집 (실패 격리)
  for (const crawler of crawlers) {
    if (!crawler.enabled) continue;
    const orchestra = orchestraMap.get(crawler.orchestraId);
    if (!orchestra) {
      console.warn(`[CRAWL] Unknown orchestraId: ${crawler.orchestraId}`);
      continue;
    }

    try {
      const crawled = await crawler.collect(orchestra, timestamp);
      freshConcerts.push(...crawled);
      sources.push({ name: `crawl:${crawler.orchestraId}`, ok: true, count: crawled.length });
      console.log(`[CRAWL:${crawler.orchestraId}] Collected ${crawled.length} concerts.`);
    } catch (err) {
      failedOrchestraIds.add(crawler.orchestraId);
      const message = err instanceof Error ? err.message : String(err);
      sources.push({ name: `crawl:${crawler.orchestraId}`, ok: false, count: 0, message });
      console.error(`[CRAWL:${crawler.orchestraId}] Failed: ${message}`);
    }
  }

  // 3. 수동 등록 일정 병합
  const manualConcerts: Concert[] = manualRaw.map((item) => ({
    ...item,
    source: 'MANUAL',
    updatedAt: timestamp,
  }));
  freshConcerts.push(...manualConcerts);
  sources.push({ name: 'manual', ok: true, count: manualConcerts.length });

  const merged = mergeConcerts({
    previousConcerts: previousSnapshot.concerts,
    freshConcerts,
    failedOrchestraIds,
    keepPreviousKopis,
    todayIso: today,
  });

  const localPosterCount = await syncLocalPosters(merged, POSTERS_DIR);
  console.log(`[POSTER] Synced ${localPosterCount} local poster images.`);

  const nextSnapshot: ConcertsSnapshot = {
    updatedAt: timestamp,
    sources,
    concerts: merged,
  };

  await writeFile(
    resolve(DATA_DIR, 'concerts.json'),
    `${JSON.stringify(nextSnapshot, null, 2)}\n`,
    'utf-8',
  );

  console.log(`[DONE] Saved ${merged.length} concerts to data/concerts.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
