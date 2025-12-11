#!/usr/bin/env node

const fs = require('fs/promises');
const path = require('path');

function getArg(flag, fallback) {
  const index = process.argv.indexOf(flag);
  if (index !== -1 && process.argv[index + 1]) {
    return process.argv[index + 1];
  }
  return fallback;
}

function printUsage() {
  console.log(`
Usage: node scripts/pokemon-listing-generator.js [--dir <folder>] [--results <path>] --card-data <path> [--expected <path>] [--out <path>]

Quick-start (single folder):
  node scripts/pokemon-listing-generator.js --dir "C:\\TCGapi\\pokemon-tcg-data\\Card Images" --card-data "C:\\TCGapi\\pokemon-tcg-data\\cards.json"
  # Expands to:
  #   --results <dir>\\recognizer-output.json
  #   --expected <dir>\\photo-manifest.json (ignored if missing)
  #   --out <dir>\\listings.pending.json

Flags:
  --dir       Optional folder to auto-wire inputs/outputs (see quick-start above).
  --results   Path to recognizer output (array of objects with file/detected_id/detected_name/etc.).
              Example: photos/results-from-run.json
  --card-data Path to your card dataset (same shape as assets/pokemon-card-data.sample.json).
              Example: assets/pokemon-card-data.json
  --expected  Optional manifest with per-photo notes/expected IDs. If omitted, notes are skipped.
              Example: photos/expected.json
  --out       Where to write the generated listing drafts. Created if it does not exist.
              Example: tmp/listings.pending.json

Run with --help to show this message.
`);
}

async function loadJson(filePath) {
  const content = await fs.readFile(filePath, 'utf8');
  return JSON.parse(content);
}

async function requireFile(filePath, label) {
  try {
    await fs.access(filePath);
  } catch (error) {
    throw new Error(`Missing ${label} at ${filePath}`);
  }
}

function indexBy(array, key) {
  return new Map(array.map((item) => [item[key], item]));
}

function normalizeName(name) {
  return (name || '').toLowerCase();
}

async function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    printUsage();
    return;
  }

  const dir = getArg('--dir');
  const dirDefaults = dir
    ? {
      results: path.join(dir, 'recognizer-output.json'),
      expected: path.join(dir, 'photo-manifest.json'),
      out: path.join(dir, 'listings.pending.json'),
    }
    : {};

  const resultsPath = getArg('--results', dirDefaults.results || 'photos/results.json');
  const cardDataPath = getArg('--card-data', 'assets/pokemon-card-data.sample.json');
  const expectedPath = getArg('--expected', dirDefaults.expected || 'assets/pokemon-photo-expected.sample.json');
  const outputPath = getArg('--out', dirDefaults.out || 'tmp/listings.pending.json');

  await Promise.all([
    requireFile(resultsPath, 'recognizer output'),
    requireFile(cardDataPath, 'card dataset'),
  ]);

  const [results, cardData, expectedManifest] = await Promise.all([
    loadJson(resultsPath),
    loadJson(cardDataPath),
    loadJson(expectedPath).catch(() => []),
  ]);

  const cardById = indexBy(cardData, 'id');
  const cardByName = indexBy(cardData.map((card) => ({ ...card, __key: normalizeName(card.name) })), '__key');
  const expectedByFile = indexBy(expectedManifest, 'file');

  const listings = results.map((result) => {
    const manifestEntry = expectedByFile.get(result.file);
    const matchedCardById = result.detected_id ? cardById.get(result.detected_id) : undefined;
    const matchedCardByName = !matchedCardById && result.detected_name
      ? cardByName.get(normalizeName(result.detected_name))
      : undefined;
    const card = matchedCardById || matchedCardByName;

    const title = card
      ? `${card.name} #${card.number} – ${card.set}`
      : `${result.detected_name || 'Unknown card'} – pending ID`;

    return {
      status: 'pending_review',
      source_file: result.file,
      detected_id: result.detected_id ?? null,
      detected_name: result.detected_name ?? null,
      detected_set: result.detected_set ?? null,
      detected_number: result.detected_number ?? null,
      confidence: result.confidence ?? null,
      title,
      set: card?.set ?? result.detected_set ?? null,
      number: card?.number ?? result.detected_number ?? null,
      rarity: card?.rarity ?? null,
      price: card?.price ?? null,
      image: result.image ?? card?.image ?? null,
      condition_note: manifestEntry?.note ?? null,
      notes: manifestEntry?.note || result.note || null,
    };
  });

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(listings, null, 2));

  console.log(`Generated ${listings.length} listing(s) → ${outputPath}`);
}

main().catch((error) => {
  console.error('Failed to build listing review queue:', error.message);
  process.exitCode = 1;
});
