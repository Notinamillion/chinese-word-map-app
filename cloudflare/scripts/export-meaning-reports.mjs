// Writes the open "Meaning wrong" / "Not explained well" reports to a JSON file for review with AI.
// Usage: node scripts/export-meaning-reports.mjs [out.json]   (needs CLOUDFLARE_API_TOKEN)
// After fixing meanings (word_edits), mark them done: node scripts/export-meaning-reports.mjs --fixed 12,13,14
import fs from 'node:fs';

const ACCOUNT = '1b9fb5c24b6a5ef05a42e51ed84235bc';
const DATABASE = 'f33ff05f-31c8-4684-b931-5262d46348a6';
async function d1(sql, params = []) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${DATABASE}/query`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ sql, params }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(JSON.stringify(data.errors));
  return data.result[0].results;
}

if (process.argv[2] === '--fixed') {
  const ids = (process.argv[3] || '').split(',').map(Number).filter(Number.isInteger);
  if (!ids.length) throw new Error('usage: --fixed 12,13,14');
  await d1(`UPDATE meaning_reports SET fixed = 1 WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
  console.log(`marked ${ids.length} reports fixed`);
} else {
  const out = process.argv[2] || 'meaning-reports.json';
  // Grouped by word: how many times, why, and in which sentences.
  const rows = await d1(`SELECT id, word, reason, meaning, sentence, note, source, created_at FROM meaning_reports
    WHERE fixed = 0 ORDER BY word, created_at`);
  const byWord = {};
  for (const r of rows) (byWord[r.word] ||= { word: r.word, meaning: r.meaning, reports: [] }).reports.push(
    { id: r.id, reason: r.reason, sentence: r.sentence, note: r.note, source: r.source, at: new Date(r.created_at).toISOString() });
  fs.writeFileSync(out, JSON.stringify(Object.values(byWord), null, 2));
  console.log(`${rows.length} open reports on ${Object.keys(byWord).length} words -> ${out}`);
}
