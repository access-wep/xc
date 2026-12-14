// يجيب كتالوج القرّاء من mp3quran v3 مرة واحدة ويخزّنه JSON ثابت جوه المشروع.
// التشغيل: node scripts/fetch-quran-reciters.mjs   (محتاج إنترنت، بيتشغل يدوي/وقت التطوير بس — مش وقت البناء)
import { writeFileSync } from 'node:fs'

const MP3QURAN = 'https://www.mp3quran.net/api/v3/reciters?language=ar'
const OUT = new URL('../src/lib/quranReciters.json', import.meta.url)

// السيد سعيد مش موجود في mp3quran — ملفاته على way2quran (CORS مفتوح)
const WAY2QURAN = {
  id: 'w2q-alsaid-saeed',
  name: 'السيد سعيد',
  letter: 'س',
  server: 'https://media.way2quran.com/alsaid-saeed/hafs-an-asim/',
  rewaya: 'حفص عن عاصم',
  style: 'murattal',
  // السور المتاحة فعلاً (اتأكدنا منها بطلب HEAD لكل ملف ١..١١٤)
  surahs: [1, 12, 31, 32, 35, 49, 50, 54, 59, 66, 69, 73, 75, 79, 82, 85, 86, 87, 88, 89, 90, 91, 93, 96, 97, 99, 106, 108],
}

function styleOf(name) {
  if (name.includes('المعلم')) return 'muallim'
  if (name.includes('المجود')) return 'mujawwad'
  return 'murattal'
}

function rewayaOf(name) {
  return name.split(' - ')[0].trim()
}

// لو القارئ عنده أكتر من تلاوة بنفس النوع، ناخد الأساسية (مرتل حفص القياسي) ونشيل الباقي
function dedupe(recitations) {
  const best = new Map()
  for (const item of recitations) {
    const current = best.get(item.style)
    if (!current) {
      best.set(item.style, item)
      continue
    }
    const better = item.rank < current.rank || (item.rank === current.rank && item.count > current.count)
    if (better) best.set(item.style, item)
  }
  return [...best.values()]
    .sort((a, b) => a.rank - b.rank)
    .map(({ rank, ...rest }) => rest)
}

const res = await fetch(MP3QURAN)
if (!res.ok) throw new Error(`mp3quran ${res.status}`)
const json = await res.json()
const reciters = []

for (const reciter of json.reciters ?? []) {
  const recitations = []
  for (const moshaf of reciter.moshaf ?? []) {
    const list = String(moshaf.surah_list ?? '')
      .split(',')
      .map((value) => parseInt(value, 10))
      .filter((value) => Number.isFinite(value) && value >= 1 && value <= 114)
    if (!list.length) continue
    const server = moshaf.server.endsWith('/') ? moshaf.server : `${moshaf.server}/`
    const full = list.length === 114
    recitations.push({
      id: `mp3q-${reciter.id}-${moshaf.id}`,
      style: styleOf(moshaf.name ?? ''),
      rewaya: rewayaOf(moshaf.name ?? ''),
      server,
      count: list.length,
      rank: moshaf.moshaf_type === 11 ? 0 : moshaf.moshaf_type === 12 ? 1 : moshaf.moshaf_type === 13 ? 2 : 3,
      ...(full ? {} : { surahs: list }),
    })
  }
  if (!recitations.length) continue
  reciters.push({
    id: `mp3q-${reciter.id}`,
    name: reciter.name.trim(),
    letter: reciter.letter ?? '',
    recitations: dedupe(recitations),
  })
}

reciters.push({
  id: WAY2QURAN.id,
  name: WAY2QURAN.name,
  letter: WAY2QURAN.letter,
  recitations: [
    {
      id: `${WAY2QURAN.id}-hafs`,
      style: WAY2QURAN.style,
      rewaya: WAY2QURAN.rewaya,
      server: WAY2QURAN.server,
      count: WAY2QURAN.surahs.length,
      surahs: WAY2QURAN.surahs,
    },
  ],
})

reciters.sort((a, b) => a.name.localeCompare(b.name, 'ar'))

const out = {
  source: 'mp3quran v3 (https://www.mp3quran.net/api/v3/reciters) + way2quran (السيد سعيد)',
  generatedAt: new Date().toISOString().slice(0, 10),
  reciters,
}

writeFileSync(OUT, JSON.stringify(out))
console.log('reciters', reciters.length, 'recitations', reciters.reduce((sum, r) => sum + r.recitations.length, 0))
