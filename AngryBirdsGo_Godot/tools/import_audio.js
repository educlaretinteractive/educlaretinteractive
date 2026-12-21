// Imports the game's sounds: every .xopus of the unpacked audio paks becomes
// assets/audio/<folder>/<name>.ogg and sound.xml becomes data/audio/sound.json.
// Source files are only read. Needs ffmpeg on PATH (or FFMPEG=path).
//   node tools/import_audio.js <unpacked paks dir> <sound.xml> <xox.js>
// The paks are unpacked first with: abgtool unpack sounds_core.pak <dir>/sounds_core
const fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');
const [paksDir, soundXml, xoxJs] = process.argv.slice(2);
const project = path.resolve(__dirname, '..');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

// --- XOpu: 32-byte header, u16 size per packet, then raw 48 kHz Opus packets ---
const CRC = Array.from({ length: 256 }, (_, i) => {
  let r = i << 24;
  for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
  return r >>> 0;
});
function page(type, granule, sequence, packet) {
  const lacing = [];
  for (let n = packet.length; ; n -= 255) {
    lacing.push(Math.min(n, 255));
    if (n < 255) break;
  }
  const head = Buffer.alloc(27 + lacing.length);
  head.write('OggS');
  head[5] = type;
  head.writeBigUInt64LE(BigInt(granule), 6);
  head.writeUInt32LE(1, 14);
  head.writeUInt32LE(sequence, 18);
  head[26] = lacing.length;
  Buffer.from(lacing).copy(head, 27);
  const out = Buffer.concat([head, packet]);
  let crc = 0;
  for (const byte of out) crc = ((crc << 8) ^ CRC[((crc >>> 24) ^ byte) & 255]) >>> 0;
  out.writeUInt32LE(crc, 22);
  return out;
}
function toOggOpus(b) {
  if (b.toString('latin1', 0, 4) !== 'XOpu') throw new Error('not XOpu');
  const channels = b[5], samples = b.readUInt32LE(12), skip = b.readUInt32LE(16), count = b.readUInt32LE(20);
  const id = Buffer.alloc(19);
  id.write('OpusHead');
  id[8] = 1;
  id[9] = channels;
  id.writeUInt16LE(skip, 10);
  id.writeUInt32LE(48000, 12);
  const tags = Buffer.from('OpusTags\0\0\0\0\0\0\0\0', 'latin1');
  const pages = [page(2, 0, 0, id), page(0, 0, 1, tags)];
  let at = 32 + 2 * count;
  for (let i = 0; i < count; i++) {
    const size = b.readUInt16LE(32 + 2 * i);
    const last = i === count - 1;
    const granule = last ? samples + skip : (i + 1) * 960;
    pages.push(page(last ? 4 : 0, granule, i + 2, b.subarray(at, at + size)));
    at += size;
  }
  return Buffer.concat(pages);
}

// --- convert ---
const files = [];
(function walk(dir, pak) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, pak || e.name);
    else if (e.name.endsWith('.xopus')) files.push({ p, rel: path.relative(path.join(paksDir, pak), p) });
  }
})(paksDir, '');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'abg_audio_'));
const index = {};  // "folder/name" lower case -> res path
let next = 0, failed = [];
async function worker() {
  while (next < files.length) {
    const n = next++, { p, rel } = files[n];
    const key = rel.replace(/\\/g, '/').replace(/\.xopus$/, '').toLowerCase();
    const out = path.join(project, 'assets', 'audio', key + '.ogg');
    const mid = path.join(temp, n + '.opus');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(mid, toOggOpus(fs.readFileSync(p)));
    await new Promise(done => execFile(ffmpeg, ['-v', 'error', '-y', '-i', mid, '-c:a', 'libvorbis', '-q:a', '5', out],
      (err, _o, stderr) => { if (err || stderr) failed.push(key + ' ' + (stderr || err.message)); done(); }));
    fs.unlinkSync(mid);
    index[key] = 'res://assets/audio/' + key + '.ogg';
  }
}

// --- sound.xml ---
function bank() {
  const s = require(path.resolve(xoxJs)).readXml(soundXml);
  const tag = (body, name) => (body.match(new RegExp(`<${name}>([^<]*)</${name}>`)) || [])[1];
  const atoms = {};
  for (const [, mix, body] of s.matchAll(/<Atom id="\d+" mixgroup="(\d+)">([\s\S]*?)<\/Atom>/g)) {
    const human = (body.match(/<PlayerProperties><Type>Human<\/Type>([\s\S]*?)<\/PlayerProperties>/) || [, body])[1];
    atoms[tag(body, 'Name').toLowerCase()] = {
      name: tag(body, 'Name'), mixgroup: +mix, loop: tag(body, 'Loop') === 'true',
      volume: +(tag(human, 'Volume') || 1),
      pitch: [+(tag(body, 'MinPitch') || 0), +(tag(body, 'MaxPitch') || 0)],
      files: [...body.matchAll(/<Variant>([^<]*)<\/Variant>/g)]
        .map(m => m[1].replace(/^\w+:/, '').replace(/\.\w+$/, '').toLowerCase()),
    };
  }
  const section = name => (s.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)) || [, ''])[1];
  return { master: +(s.match(/<MasterVolume>[\s\S]*?<Max>([^<]*)</) || [, 1])[1], atoms,
    mixgroups: section('MixGroups'), blenders: section('Blenders'), switches: section('Switches') };
}

Promise.all(Array.from({ length: os.cpus().length }, worker)).then(() => {
  fs.rmSync(temp, { recursive: true, force: true });
  const data = bank();
  data.files = index;
  fs.mkdirSync(path.join(project, 'data', 'audio'), { recursive: true });
  fs.writeFileSync(path.join(project, 'data', 'audio', 'sound.json'), JSON.stringify(data));
  const used = new Set(Object.values(data.atoms).flatMap(a => a.files));
  const missing = [...used].filter(f => !index[f]);
  console.log('converted', files.length - failed.length, 'failed', failed.length, failed.slice(0, 3));
  console.log('atoms', Object.keys(data.atoms).length, 'files referenced', used.size,
    'missing', missing.length, missing.slice(0, 15));
  console.log('files with no atom', Object.keys(index).filter(f => !used.has(f)).length);
  console.log('mixgroups', data.mixgroups.slice(0, 500));
});
