/**
 * JPG 촬영 정보(EXIF·XMP·IPTC) 읽기와 제거. 화소는 건드리지 않는다.
 * 세로 사진은 회전 방향 값 하나에 의존하므로 그 값만 담은 EXIF를 새로 붙인다.
 */
function segments(buf) {
  const out = [];
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return out;
  let p = 2;
  while (p + 4 <= buf.length) {
    if (buf[p] !== 0xff) break;
    const m = buf[p + 1];
    if (m === 0xff) { p++; continue; }
    if (m === 0xda) { out.push({ marker: m, start: p, end: buf.length }); break; }
    const len = buf.readUInt16BE(p + 2);
    out.push({ marker: m, start: p, end: p + 2 + len, body: buf.subarray(p + 4, p + 2 + len) });
    p += 2 + len;
  }
  return out;
}

const isExif = (s) => s.marker === 0xe1 && s.body.subarray(0, 4).toString("latin1") === "Exif";
const isIcc = (s) => s.marker === 0xe2 && s.body.subarray(0, 11).toString("latin1") === "ICC_PROFILE";
const isAdobe = (s) => s.marker === 0xee;

function ifd0(body) {
  const tiff = body.subarray(6);
  const le = tiff.subarray(0, 2).toString("latin1") === "II";
  const u16 = (o) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const u32 = (o) => (le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
  const tags = new Map();
  try {
    const at = u32(4);
    const n = u16(at);
    for (let i = 0; i < n; i++) {
      const e = at + 2 + i * 12;
      tags.set(u16(e), u16(e + 2) === 3 ? u16(e + 8) : u32(e + 8));
    }
  } catch {
    /* 깨진 EXIF는 태그가 없는 것으로 본다 */
  }
  return tags;
}

export function readOrientation(buf) {
  const exif = segments(buf).find(isExif);
  const v = exif ? ifd0(exif.body).get(0x0112) : undefined;
  return v >= 1 && v <= 8 ? v : 1;
}

/** 회전 방향 말고 다른 촬영 정보가 남아 있으면 true */
export function hasCaptureMetadata(buf) {
  return segments(buf).some((s) => {
    if (s.marker === 0xed) return true;
    if (s.marker !== 0xe1) return false;
    if (!isExif(s)) return true;
    return [...ifd0(s.body).keys()].some((t) => t !== 0x0112);
  });
}

function orientationSegment(v) {
  const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, v, 0, 0, 0, 0, 0, 0]);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

/** 첫 그림의 끝(EOI)까지만 남긴다 — 휴대폰이 뒤에 붙이는 동영상·보정 기록도 함께 없앤다 */
function scanEnd(buf, from) {
  let p = from;
  while (p + 1 < buf.length) {
    if (buf[p] !== 0xff) { p++; continue; }
    const m = buf[p + 1];
    if (m === 0xd9) return p + 2;
    if (m === 0x00 || m === 0xff || (m >= 0xd0 && m <= 0xd7)) { p += m === 0xff ? 1 : 2; continue; }
    p += 2 + buf.readUInt16BE(p + 2);
  }
  return buf.length;
}

export function stripJpegMetadata(buf) {
  const orientation = readOrientation(buf);
  const keep = [buf.subarray(0, 2)];
  if (orientation !== 1) keep.push(orientationSegment(orientation));
  for (const s of segments(buf)) {
    if (s.marker === 0xda) keep.push(buf.subarray(s.start, scanEnd(buf, s.start)));
    else if (s.marker >= 0xe1 && s.marker <= 0xef && !isIcc(s) && !isAdobe(s)) continue;
    else if (s.marker === 0xfe) continue;
    else keep.push(buf.subarray(s.start, s.end));
  }
  return Buffer.concat(keep);
}
