// Checks river-explorer/photo-meta.js against files built here byte by byte.
// Run: node --test scripts/test-photo-meta.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { read } = createRequire(import.meta.url)('../river-explorer/photo-meta.js');

/* Small builders */
const bytes = (...parts) => Buffer.concat(parts.map(p => typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p)));
const u16 = (n, le) => { const b = Buffer.alloc(2); le ? b.writeUInt16LE(n) : b.writeUInt16BE(n); return b; };
const u32 = (n, le) => { const b = Buffer.alloc(4); le ? b.writeUInt32LE(n >>> 0) : b.writeUInt32BE(n >>> 0); return b; };
const u64 = n => bytes(u32(Math.floor(n / 4294967296)), u32(n % 4294967296));
const file = b => new Blob([b]);
const ascii = s => ({ type: 2, count: s.length + 1, data: () => bytes(s, '\0') });
const short = n => ({ type: 3, count: 1, data: le => u16(n, le) });
const longs = (...n) => ({ type: 4, count: n.length, data: le => bytes(...n.map(v => u32(v, le))) });
const rational = (...pairs) => ({ type: 5, count: pairs.length, data: le => bytes(...pairs.flat().map(v => u32(v, le))) });
const raw = b => ({ type: 7, count: b.length, data: () => b });

/* dirs: { name: { tag: value } }. A value may be { dir: 'name' } or { blob: Buffer } for an offset. */
function tiff({ le = true, order = ['ifd0', 'exif', 'gps'], dirs, chain = {} }) {
  const names = order.filter(n => dirs[n]), at = {}; let size = 8;
  const real = v => v.dir !== undefined || v.dirs || v.blob ? { type: 4, count: v.dirs ? v.dirs.length : 1, data: l => bytes(...(v.dirs || [v]).map(x => u32(x.blob ? x.at : at[x.dir ?? x], l))) } : v;
  for (const n of names) { at[n] = size; size += 2 + Object.keys(dirs[n]).length * 12 + 4; }
  for (const n of names) for (const v of Object.values(dirs[n])) {
    if (v.blob) { v.at = size; size += v.blob.length + (v.blob.length & 1); }
    const r = real(v), length = r.data(le).length;
    if (length > 4) { v.spill = size; size += length + (length & 1); } else v.spill = 0;
  }
  const out = Buffer.alloc(size);
  bytes(le ? 'II' : 'MM', u16(42, le), u32(at[names[0]], le)).copy(out);
  for (const n of names) {
    let p = at[n]; const tags = Object.entries(dirs[n]).sort((a, b) => a[0] - b[0]);
    u16(tags.length, le).copy(out, p); p += 2;
    for (const [id, v] of tags) {
      const r = real(v), data = r.data(le);
      bytes(u16(+id, le), u16(r.type, le), u32(r.count, le)).copy(out, p);
      if (v.spill) { u32(v.spill, le).copy(out, p + 8); data.copy(out, v.spill); } else data.copy(out, p + 8);
      if (v.blob) v.blob.copy(out, v.at);
      p += 12;
    }
    u32(chain[n] ? at[chain[n]] : 0, le).copy(out, p);
  }
  return out;
}
const blue = [[42, 1], [57, 1], [5243, 100]], west = [[85, 1], [40, 1], [3830, 100]];
const LAT = 42 + 57 / 60 + 52.43 / 3600, LNG = -(85 + 40 / 60 + 38.3 / 3600);
const gps = (over = {}) => ({ 1: ascii('N'), 2: rational(...blue), 3: ascii('W'), 4: rational(...west), 16: ascii('T'), 17: rational([24550, 100]), ...over });
const exif = ({ le, place = gps(), ifd0 = {}, dates = { 0x9003: ascii('2026:07:03 14:05:00') } } = {}) =>
  tiff({ le, dirs: { ifd0: { 0x0112: short(1), ...ifd0, 0x8769: { dir: 'exif' }, ...(place ? { 0x8825: { dir: 'gps' } } : {}) }, exif: dates, ...(place ? { gps: place } : {}) } });

const segment = (mark, body) => bytes([0xff, mark], u16(body.length + 2), body);
const sof = (w, h) => segment(0xc0, bytes([8], u16(h), u16(w), [3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]));
const jpeg = (apps, w = 4032, h = 3024) => bytes([0xff, 0xd8], ...apps, sof(w, h), segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.alloc(400, 0x55), [0xff, 0xd9]);
const app1 = t => segment(0xe1, bytes('Exif\0\0', t));
const packet = s => segment(0xe1, bytes('http://ns.adobe.com/xap/1.0/\0', s));
const chunk = (type, body) => bytes(u32(body.length), type, body, u32(0));
const png = (...chunks) => bytes('\x89PNG\r\n\x1a\n', chunk('IHDR', bytes(u32(1600), u32(1200), [8, 2, 0, 0, 0])), ...chunks, chunk('IEND', Buffer.alloc(0)));
const riff = (...chunks) => { const b = bytes('WEBP', ...chunks); return bytes('RIFF', u32(b.length, true), b); };
const part = (type, body) => bytes(type, u32(body.length, true), body, body.length & 1 ? [0] : []);
const box = (type, ...body) => { const b = bytes(...body); return bytes(u32(b.length + 8), type, b); };
const full = (type, version, ...body) => box(type, [version, 0, 0, 0], ...body);

function heic({ tiffBytes, method = 0, version = 1, wide = false, turn = 0, exifOffset = 0, split = false, preview, big = false, sizes = 4 }) {
  const payload = bytes(u32(exifOffset), Buffer.alloc(exifOffset), tiffBytes), id = n => wide ? u32(n) : u16(n), num = n => sizes === 8 ? u64(n) : u32(n);
  const ftyp = box('ftyp', 'heic', u32(0), 'mif1', 'heic');
  const infe = (n, kind) => full('infe', wide ? 3 : 2, id(n), u16(0), kind, 'x\0');
  const list = [[1, 'hvc1'], [2, 'Exif'], ...(preview ? [[3, 'jpeg']] : [])];
  const build = start => {
    const at = method === 1 ? 0 : start, half = Math.floor(payload.length / 2);
    const extents = split ? [[at, half], [at + half, payload.length - half]] : [[at, payload.length]];
    const entry = (n, how, parts) => bytes(id(n), ...(version ? [u16(how)] : []), u16(0), u16(parts.length), ...parts.flatMap(([a, l]) => [num(a), num(l)]));
    return full('meta', 0,
      full('hdlr', 0, u32(0), 'pict', Buffer.alloc(13)), full('pitm', wide ? 1 : 0, id(1)),
      full('iloc', version, [sizes << 4 | sizes, 0], wide ? u32(list.length) : u16(list.length),
        entry(1, 0, [[start + 9000, 10]]), entry(2, method, extents), ...(preview ? [entry(3, 0, [[start + payload.length, preview.length]])] : [])),
      full('iinf', 0, u16(list.length), ...list.map(([n, k]) => infe(n, k))),
      box('iprp', box('ipco', full('ispe', 0, u32(4032), u32(3024)), box('irot', [turn]), full('ispe', 0, u32(512), u32(512))),
        full('ipma', wide ? 1 : 0, u32(2), id(1), [2, 0x81, 0x82], id(2), [1, 3])),
      ...(method === 1 ? [box('idat', payload)] : []));
  };
  const size = build(0).length, head = big ? 16 : 8, mdat = method === 1 ? Buffer.alloc(0) : bytes(payload, preview || []);
  const start = ftyp.length + size + head;
  return bytes(ftyp, build(start), big ? bytes(u32(1), 'mdat', u64(mdat.length + 16)) : bytes(u32(mdat.length + 8), 'mdat'), mdat, Buffer.alloc(100));
}
const close = (a, b) => assert.ok(a !== null && Math.abs(a - b) < 1e-6, a + ' is not ' + b);
const here = m => { close(m.lat, LAT); close(m.lng, LNG); };

test('JPEG: place, direction, date, size, in both byte orders', async () => {
  for (const le of [true, false]) {
    const m = await read(file(jpeg([app1(exif({ le }))])));
    here(m);
    assert.deepEqual([m.type, m.heading, m.capturedAt, m.dateFrom, m.orientation, m.width, m.height], ['jpeg', 245.5, '2026-07-03T14:05:00', 'original', 1, 4032, 3024]);
  }
});
test('JPEG: EXIF after JFIF, a profile, an XMP packet and filler', async () => {
  const m = await read(file(jpeg([segment(0xe0, bytes('JFIF\0', Buffer.alloc(9))), segment(0xe2, Buffer.alloc(60000, 7)), packet('<x/>'), segment(0xe1, bytes('Other\0', Buffer.alloc(50))), [0xff, 0xff], segment(0xfe, bytes('Exif\0\0 is only a word here')), app1(exif())])));
  here(m); assert.equal(m.width, 4032);
});
test('JPEG: a second EXIF block fills in what the first lacks', async () => {
  const m = await read(file(jpeg([app1(exif({ place: null })), app1(exif({ dates: { 0x9003: ascii('2020:01:01 00:00:00') } }))])));
  here(m); assert.equal(m.capturedAt, '2026-07-03T14:05:00');
});
test('Orientation turns the reported size', async () => {
  for (const [o, w, h] of [[1, 4032, 3024], [3, 4032, 3024], [6, 3024, 4032], [8, 3024, 4032], [99, 4032, 3024]]) {
    const m = await read(file(jpeg([app1(exif({ ifd0: { 0x0112: short(o) } }))])));
    assert.deepEqual([m.orientation, m.width, m.height], [o === 99 ? 1 : o, w, h]);
  }
});
test('All four hemispheres', async () => {
  for (const [ns, ew, a, b] of [['N', 'W', 1, -1], ['N', 'E', 1, 1], ['S', 'W', -1, -1], ['S', 'E', -1, 1], ['s', 'w', -1, -1]]) {
    const m = await read(file(jpeg([app1(exif({ place: gps({ 1: ascii(ns), 3: ascii(ew) }) }))])));
    close(m.lat, a * LAT); close(m.lng, b * -LNG);
  }
});
test('Rationals: whole degrees with decimals, decimal minutes, empty seconds', async () => {
  const at = async (lat, lng) => read(file(jpeg([app1(exif({ place: gps({ 2: rational(...lat), 4: rational(...lng) }) }))])));
  let m = await at([[4296812, 100000]], [[8567731, 100000]]); close(m.lat, 42.96812); close(m.lng, -85.67731);
  m = await at([[42, 1], [58087, 1000], [0, 0]], [[85, 1], [40639, 1000], [0, 0]]); close(m.lat, 42 + 58.087 / 60); close(m.lng, -(85 + 40.639 / 60));
});
test('Broken places are refused, the date still comes through', async () => {
  for (const over of [
    { 2: rational([42, 0], [57, 1], [52, 1]) }, { 4: rational([85, 1], [40, 0], [38, 1]) }, { 2: rational([42, 1], [99, 1], [0, 1]) },
    { 2: rational([95, 1], [0, 1], [0, 1]) }, { 4: rational([190, 1], [0, 1], [0, 1]) }, { 2: rational([0, 1], [0, 1], [0, 1]), 4: rational([0, 1], [0, 1], [0, 1]) },
    { 2: rational([0, 0], [0, 0], [0, 0]), 4: rational([0, 0], [0, 0], [0, 0]) }, { 2: ascii('42.96812') }, { 4: { type: 5, count: 4000000000, data: () => Buffer.alloc(4, 255) } }]) {
    const m = await read(file(jpeg([app1(exif({ place: gps(over) }))])));
    assert.deepEqual([m.lat, m.lng, m.capturedAt], [null, null, '2026-07-03T14:05:00'], JSON.stringify(Object.keys(over)));
  }
});
test('Direction: missing, zero denominator and past 360 are refused', async () => {
  for (const [v, want] of [[[0, 1], 0], [[360, 1], 0], [[361, 1], null], [[10, 0], null]]) {
    const m = await read(file(jpeg([app1(exif({ place: gps({ 17: rational(v) }) }))]))); assert.equal(m.heading, want);
  }
});
test('Date order: original, digitized, modified, GPS', async () => {
  const all = { dates: { 0x9003: ascii('2026:07:03 14:05:00'), 0x9004: ascii('2026:07:04 10:00:00') }, ifd0: { 0x0132: ascii('2026:07:05 11:00:00') }, place: gps({ 29: ascii('2026:07:04'), 7: rational([1, 1], [30, 1], [5, 1]) }) };
  const when = async o => { const m = await read(file(jpeg([app1(exif(o))]))); return [m.dateFrom, m.capturedAt]; };
  assert.deepEqual(await when(all), ['original', '2026-07-03T14:05:00']);
  assert.deepEqual(await when({ ...all, dates: { 0x9003: ascii('0000:00:00 00:00:00'), 0x9004: ascii('2026:07:04 10:00:00') } }), ['digitized', '2026-07-04T10:00:00']);
  assert.deepEqual(await when({ ...all, dates: { 0x9003: ascii('2026:02:30 10:00:00') } }), ['modified', '2026-07-05T11:00:00']);
  assert.deepEqual(await when({ ...all, dates: {}, ifd0: {} }), ['gps', '2026-07-03T21:30:05'], 'GPS time is UTC, the page shows Michigan time');
  assert.deepEqual(await when({ dates: {}, place: gps({ 29: ascii('2026:07:04') }) }), ['gps', '2026-07-04']);
  assert.deepEqual(await when({ dates: {}, place: null }), ['', '']);
});
test('XMP: DJI position in both spellings, and the Lightroom form', async () => {
  let m = await read(file(jpeg([packet('<rdf:Description xmp:CreateDate="2026-07-03T14:05:00-04:00" drone-dji:GpsLatitude="+42.96612" drone-dji:GpsLongitude="-85.67655" drone-dji:GimbalYawDegree="-90.5"/>')])));
  close(m.lat, 42.96612); close(m.lng, -85.67655); assert.deepEqual([m.heading, m.capturedAt], [269.5, '2026-07-03T14:05:00']);
  m = await read(file(jpeg([packet('<drone-dji:GpsLatitude>42.96612</drone-dji:GpsLatitude><drone-dji:GpsLongtitude>-85.67655</drone-dji:GpsLongtitude>')]))); close(m.lng, -85.67655);
  m = await read(file(jpeg([packet('<rdf:Description exif:GPSLatitude="42,57.9672N" exif:GPSLongitude="85,40.593W"/>')]))); close(m.lat, 42.96612); close(m.lng, -85.67655);
  m = await read(file(jpeg([packet('<rdf:Description drone-dji:GpsLatitude="+0.0" drone-dji:GpsLongitude="-0.0"/>')]))); assert.equal(m.lat, null);
});
test('PNG: eXIf before or after the picture data', async () => {
  for (const chunks of [[chunk('eXIf', exif()), chunk('IDAT', Buffer.alloc(90000))], [chunk('IDAT', Buffer.alloc(90000)), chunk('IDAT', Buffer.alloc(90000)), chunk('eXIf', exif({ le: false }))]]) {
    const m = await read(file(png(...chunks))); here(m); assert.deepEqual([m.type, m.width, m.height], ['png', 1600, 1200]);
  }
  const m = await read(file(png(chunk('iTXt', bytes('XML:com.adobe.xmp\0\0\0\0\0', '<a exif:GPSLatitude="42,57.9672N" exif:GPSLongitude="85,40.593W"/>'))))); close(m.lat, 42.96612);
});
test('WebP: EXIF chunk with and without the Exif prefix, odd lengths', async () => {
  const head = part('VP8X', bytes([8, 0, 0, 0], [0x7f, 0x07, 0], [0x37, 0x04, 0]));
  for (const body of [exif(), bytes('Exif\0\0', exif())]) {
    const m = await read(file(riff(head, part('VP8L', Buffer.alloc(301)), part('EXIF', body)))); here(m); assert.deepEqual([m.type, m.width, m.height], ['webp', 1920, 1080]);
  }
});
test('HEIC: every way iloc can point at the EXIF item', async () => {
  for (const o of [{}, { method: 1 }, { version: 0 }, { version: 2, wide: true }, { version: 2, wide: true, method: 1 }, { split: true }, { method: 1, split: true }, { sizes: 8 }, { big: true }, { exifOffset: 6 }]) {
    const m = await read(file(heic({ tiffBytes: exif({ le: false }), ...o })));
    here(m); assert.deepEqual([m.type, m.capturedAt, m.heading, m.width, m.height], ['heic', '2026-07-03T14:05:00', 245.5, 4032, 3024], JSON.stringify(o));
  }
});
test('HEIC: the turn comes from the picture box, and a JPEG preview is found', async () => {
  const preview = jpeg([], 1024, 768), f = heic({ tiffBytes: exif({ ifd0: { 0x0112: short(6) } }), turn: 3, preview });
  const m = await read(file(f));
  assert.deepEqual([m.orientation, m.width, m.height, m.previews.length], [6, 3024, 4032, 1]);
  assert.ok(f.subarray(m.previews[0].at, m.previews[0].at + m.previews[0].size).equals(preview));
  assert.equal((await read(file(heic({ tiffBytes: exif({ ifd0: { 0x0112: short(6) } }) })))).orientation, 1);
});
test('DNG: place, date and the largest preview, not the raw data', async () => {
  const small = jpeg([], 256, 192), large = jpeg([segment(0xfe, Buffer.alloc(3000))], 2048, 1536), sensor = jpeg([segment(0xfe, Buffer.alloc(9000))], 8064, 6048);
  const strip = (b, kind, w, h) => ({ 0x00fe: longs(1), 0x0100: longs(w), 0x0101: longs(h), 0x0103: short(7), 0x0106: short(kind), 0x0111: { blob: b }, 0x0117: longs(b.length) });
  const b = tiff({ le: true, order: ['ifd0', 'a', 'b', 'c', 'exif', 'gps'], dirs: { ifd0: { 0x0112: short(6), 0xc612: raw(Buffer.from([1, 4, 0, 0])), 0x014a: { dirs: ['a', 'b', 'c'] }, 0x8769: { dir: 'exif' }, 0x8825: { dir: 'gps' } }, a: strip(small, 6, 256, 192), b: strip(sensor, 32803, 8064, 6048), c: strip(large, 6, 2048, 1536), exif: { 0x9003: ascii('2026:07:03 14:05:00') }, gps: gps() } });
  const m = await read(file(b));
  here(m); assert.deepEqual([m.type, m.width, m.height, m.previews.length], ['tiff', 6048, 8064, 2]);
  assert.ok(b.subarray(m.previews[0].at, m.previews[0].at + m.previews[0].size).equals(large));
  const loose = bytes(tiff({ dirs: { ifd0: { 0x0112: short(1) } } }), Buffer.alloc(500), small, Buffer.alloc(40), large);
  assert.deepEqual((await read(file(loose))).previews.map(p => p.size), [large.length, small.length]);
});
test('Directories that point at each other, or at themselves, end', async () => {
  const b = tiff({ dirs: { ifd0: { 0x0112: short(1), 0x014a: { dirs: ['ifd0', 'gps', 'ifd0'] }, 0x8825: { dir: 'gps' } }, gps: gps() }, chain: { ifd0: 'gps', gps: 'ifd0' } });
  here(await read(file(b))); here(await read(file(jpeg([app1(b)]))));
});
test('Other files are named as what they are', async () => {
  const type = async b => (await read(file(b))).type;
  assert.equal(await type(bytes('GIF89a', Buffer.alloc(50))), '');
  assert.equal(await type(box('ftyp', 'avif', u32(0), 'avif', 'mif1')), 'avif');
  assert.equal(await type(box('ftyp', 'qt  ', u32(0), 'qt  ')), '');
  assert.equal(await type(Buffer.alloc(0)), '');
  assert.equal((await read(null)).type, ''); assert.equal((await read({ size: 10, slice() { throw Error('gone'); } })).type, '');
});
test('Reads a small part of a large file', async () => {
  const big = Buffer.alloc(30 * 1024 * 1024, 1), heif = heic({ tiffBytes: exif() });
  const count = async b => { const m = await read(file(b)); here(m); return m.bytesRead; };
  assert.ok(await count(bytes(jpeg([app1(exif())]), big)) < 200000, 'JPEG');
  assert.ok(await count(bytes(heif, big)) < 200000, 'HEIC');
  assert.ok(await count(png(chunk('IDAT', big), chunk('eXIf', exif()))) < 200000, 'PNG');
  assert.ok(await count(riff(part('VP8L', big), part('EXIF', exif()))) < 200000, 'WebP');
});
test('Cut and scrambled files never crash and never run on', async () => {
  const good = [jpeg([packet('<a drone-dji:GpsLatitude="42.9" drone-dji:GpsLongitude="-85.6"/>'), app1(exif())]), png(chunk('eXIf', exif())), riff(part('VP8X', Buffer.alloc(10)), part('EXIF', exif())),
    heic({ tiffBytes: exif() }), heic({ tiffBytes: exif(), method: 1, version: 2, wide: true }), tiff({ dirs: { ifd0: { 0x0112: short(1), 0x014a: { dirs: ['gps'] }, 0x8825: { dir: 'gps' } }, gps: gps() } })];
  let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  const started = Date.now();
  for (const b of good) {
    for (let cut = 0; cut < b.length; cut += Math.max(1, Math.floor(b.length / 150))) await read(file(b.subarray(0, cut)));
    for (let i = 0; i < 700; i++) {
      const c = Buffer.from(b);
      for (let k = 1 + rnd(6); k > 0; k--) c[rnd(Math.min(c.length, 1500))] = [0, 255, 1, 127, 128, rnd(256)][rnd(6)];
      const m = await read(file(c));
      assert.ok(m.lat === null || Math.abs(m.lat) <= 90 && Math.abs(m.lng) <= 180);
      assert.match(m.capturedAt, /^(\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d)?)?$/);
    }
  }
  assert.ok(Date.now() - started < 30000, 'took ' + (Date.now() - started) + ' ms');
});
test('A box list that claims endless empty extents ends quickly', async () => {
  const rows = []; for (let i = 0; i < 20000; i++) rows.push(u16(i), u16(0), u16(65535));
  const started = Date.now();
  await read(file(bytes(box('ftyp', 'heic', u32(0), 'heic'), full('meta', 0, full('iinf', 0, u16(1), full('infe', 2, u16(1), u16(0), 'Exif', '\0')), full('iloc', 0, [0, 0], u16(20000), Buffer.concat(rows))))));
  assert.ok(Date.now() - started < 2000);
});
