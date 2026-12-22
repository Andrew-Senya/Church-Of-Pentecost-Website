const references = [
  'Psalm 23:1', 'Proverbs 3:5-6', 'Isaiah 40:31', 'Matthew 5:16',
  'John 3:16', 'Romans 8:28', 'Philippians 4:13', '1 Corinthians 16:14',
  'Psalm 46:1', 'Jeremiah 29:11', 'Matthew 11:28', 'John 14:6',
  'Romans 12:2', 'Galatians 5:22-23', 'Ephesians 2:10', 'Philippians 4:6-7',
  'Colossians 3:23', 'Hebrews 11:1', 'James 1:5', '1 Peter 5:7',
  'Psalm 119:105', 'Proverbs 18:10', 'Isaiah 41:10', 'Matthew 6:33',
  'John 8:12', 'Romans 5:8', '2 Corinthians 5:17', 'Ephesians 3:20',
  'Philippians 1:6', 'Colossians 3:15', 'Hebrews 12:2', 'James 1:22',
];

const fallback = { text: 'Let all that you do be done in love.', reference: '1 Corinthians 16:14', translation: 'World English Bible', sourceUrl: 'https://bible-api.com/' };
let cache = null;

export function scriptureSlot(now = new Date()) {
  const day = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000);
  const slot = Math.floor(now.getUTCHours() / 6);
  return { key: `${day}-${slot}`, reference: references[(day * 4 + slot) % references.length], slot, nextUpdate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), (slot + 1) * 6)).toISOString() };
}

export async function getCurrentScripture() {
  const schedule = scriptureSlot();
  if (cache?.key === schedule.key) return cache.value;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const url = `https://bible-api.com/${encodeURIComponent(schedule.reference)}?translation=web`;
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Bible API returned ${response.status}`);
    const data = await response.json();
    const value = { text: String(data.text || '').trim(), reference: data.reference || schedule.reference, translation: data.translation_name || 'World English Bible', sourceUrl: url, nextUpdate: schedule.nextUpdate };
    if (!value.text) throw new Error('Bible API returned no verse text');
    cache = { key: schedule.key, value };
    return value;
  } catch {
    return { ...fallback, nextUpdate: schedule.nextUpdate };
  }
}
