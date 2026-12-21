// Rebuilds data/kart_stats.json from the original game files.
// Usage: node tools/import_stats.js [path to Todos_Los_Assets_ABG]
const fs = require('fs'), path = require('path');
const ASSETS = (process.argv[2] || path.join(__dirname, '../../Todos_Los_Assets_ABG')).replace(/\\/g, '/');
const PACK = ASSETS + '/paks_y_rust/PACK_JUEGO_CLAUDE/datos_campana';
const KARTS = ASSETS + '/paks_y_rust/karts_extraidos';

// --- tokenised XML (XOX1 / XOX2), tables taken from the extractor's source ---
const rs = fs.readFileSync(ASSETS + '/paks_y_rust/abgtool/src/xox.rs', 'utf8');
const table = name => rs.split('const ' + name)[1].split('= [')[1].split('];')[0].match(/0x[0-9A-F]{2}/g).map(Number);
const T1 = table('TOKENS_V1'), L2 = table('TOKENS_V2');
const T2 = L2.slice(1); T2.splice(39, 0, L2[0]);

function readXml(file) {
  const b = fs.readFileSync(file);
  const magic = b.slice(0, 4).toString();
  if (magic !== 'XOX1' && magic !== 'XOX2') return b.toString('utf8');
  const slot = new Map((magic === 'XOX1' ? T1 : T2).map((v, i) => [v, i]));
  const n = b.readUInt32LE(4), start = 8 + 4 * (n + 1), str = [];
  for (let i = 0; i < n; i++) {
    str.push(b.slice(start + b.readUInt32LE(8 + 4 * i), start + b.readUInt32LE(12 + 4 * i)).toString('utf8').replace(/\0$/, ''));
  }
  let out = '', run = null;
  const flush = () => { if (run !== null) { out += str[run]; run = null; } };
  for (const c of b.slice(start + b.readUInt32LE(8 + 4 * n))) {
    if (c === 0) break;
    const d = slot.get(c);
    if (d !== undefined) run = (run ?? 0) * 115 + d;
    else { flush(); out += String.fromCharCode(c); }
  }
  flush();
  // XOX2 wraps the document in one throwaway element.
  return magic === 'XOX2' ? out.replace(/^<[^<>]*>/, '').replace(/<\/[^<>]*>\s*$/, '') : out;
}

const num = v => (v !== '' && !isNaN(Number(v)) ? Number(v) : v);
const attrs = s => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map(m => [m[1], num(m[2])]));

// --- upgrades: five stats per kart, several levels per tier ---
const upgrades = {};
for (const k of readXml(PACK + '/global/kartupgradelevels.xml').matchAll(/<Kart name="(\w+)">([\s\S]*?)<\/Kart>/g)) {
  upgrades[k[1]] = [...k[2].matchAll(/<Tier [^>]*>([\s\S]*?)<\/Tier>/g)].map(t => {
    const tier = {};
    for (const s of t[1].matchAll(/<Stats ([^>]*?)\/>/g)) {
      const a = attrs(s[1]);
      (tier[a.Stat] ||= []).push({ cost: a.Cost, coins: a.Coins, rarity: a.Rarity, modifier: a.Modifier });
    }
    return tier;
  });
}

// --- kart definitions (class value and how much each upgrade adds) ---
const karts = {};
for (const theme of ['seedway', 'rockyroad', 'air', 'stunt', 'subzero']) {
  const xml = readXml(`${PACK}/global/kartdefinition_${theme}.xml`);
  for (const k of xml.matchAll(/<Kart ([^>]*?)>([\s\S]*?)<\/Kart>/g)) {
    const a = attrs(k[1]);
    karts[a.baseID] = { ...a, tiers: [...k[2].matchAll(/<Tier ([^>]*?)\/>/g)].map(t => attrs(t[1])), upgrades: upgrades[a.baseID] || [] };
  }
}

// --- the 1.x card stats (top speed / acceleration / handling / strength) ---
const cardStats = {};
const misc = ASSETS + '/modelos_anim_pistas/misc';
for (const f of fs.readdirSync(misc).filter(f => /^karttype_.*\.xml$/.test(f))) {
  for (const k of readXml(misc + '/' + f).matchAll(/<Kart ID="(\w+)" name="(\w+)" tier="(\d+)"[^>]*>([\s\S]*?)<\/Kart>/g)) {
    cardStats[k[2]] = {
      id: k[1], tier: Number(k[3]), ...attrs((k[4].match(/<BaseStats ([^>]*?)\/>/) || [, ''])[1]),
      upgrade_levels: Number((k[4].match(/<NumUpgradeLevels>(\d+)/) || [, 0])[1]),
    };
  }
}

// --- physics of every kart model, plus the worst/best range upgrades move in ---
const specKeys = ['m_iUpgradeLevel', 'm_fMass', 'm_fInertia', 'm_fDrag', 'm_fDownForce', 'm_fSteeringSpeedScale', 'm_fMaxSpeedSteerScale', 'm_fMinDesiredSpeed', 'm_fBelowMinSpeedThrust', 'm_fSlidingTargetAngularVel', 'm_fFragility'];
function spec(file) {
  const xml = readXml(file);
  const root = attrs((xml.match(/<CarSpec ([^>]*)>/) || [, ''])[1]);
  const out = Object.fromEntries(specKeys.filter(k => k in root).map(k => [k, root[k]]));
  const grip = xml.match(/fPeakGrip="([^"]*)"/);
  if (grip) out.fPeakGrip = Number(grip[1]);
  return out;
}
const models = {}, ranges = {};
for (const f of fs.readdirSync(KARTS + '/cars_carspec')) models[f.replace('.xml', '')] = spec(`${KARTS}/cars_carspec/${f}`);
for (const f of fs.readdirSync(KARTS + '/cars_carxml')) {
  const m = f.match(/^(.*)_(min|max)\.xml$/);
  if (m) (ranges[m[1]] ||= {})[m[2]] = spec(`${KARTS}/cars_carxml/${f}`);
}

// --- character powers, first and last level ---
const abilities = {};
for (const f of fs.readdirSync(PACK + '/charxml').filter(f => f.startsWith('char_'))) {
  const xml = readXml(`${PACK}/charxml/${f}`);
  const ab = xml.match(/<Ability name="(\w+)">([\s\S]*?)<\/Ability>/);
  if (!ab) continue;
  const params = {};
  for (const p of ab[2].matchAll(/<(\w+)>\s*<MinLevel>([^<]*)<\/MinLevel>\s*<MaxLevel>([^<]*)<\/MaxLevel>/g)) {
    params[p[1]] = { min: num(p[2].trim()), max: num(p[3].trim()) };
  }
  abilities[xml.match(/<Name>(.*?)<\/Name>/)[1]] = { name: ab[1], params };
}

const data = {
  note: 'Generated by tools/import_stats.js. No hang glider speed exists in the game files.',
  abilities, karts, card_stats: cardStats, models, handling_ranges: ranges,
};
const out = path.join(__dirname, '../data/kart_stats.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(data, null, 1));
for (const [k, v] of Object.entries(data)) if (typeof v === 'object') console.log(k, Object.keys(v).length);
