// Packs the Chrome extension into public/ascent-apply-helper.zip, for "Download the extension" in Career. Runs before every
// build, so what people download is always the version in this repo. A zip with its files stored as they are needs no
// library: a header before each file, and a list of them all at the end. The dates are fixed, so equal files give equal zips.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)), FOLDER = "ascent-apply-helper/", DATE = 0x5c21; // 1 January 2026
const local = [], central = []; let at = 0, n = 0;
for (const name of readdirSync(`${root}extension`).filter((f) => !f.startsWith(".")).sort()) {
  const body = readFileSync(`${root}extension/${name}`), path = Buffer.from(FOLDER + name), crc = crc32(body) >>> 0;
  const same = Buffer.alloc(26); same.writeUInt16LE(20, 0); same.writeUInt16LE(0, 6); same.writeUInt16LE(DATE, 8); same.writeUInt32LE(crc, 10); same.writeUInt32LE(body.length, 14); same.writeUInt32LE(body.length, 18); same.writeUInt16LE(path.length, 22);
  const head = Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), same, path, body]);
  const tail = Buffer.alloc(14); tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(at, 10); tail.writeUInt16LE(0, 0);
  central.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\x03", "latin1"), same, tail, path])); local.push(head); at += head.length; n++;
}
const list = Buffer.concat(central), end = Buffer.alloc(22); end.write("PK\x05\x06", 0, "latin1"); end.writeUInt16LE(n, 8); end.writeUInt16LE(n, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
writeFileSync(`${root}public/ascent-apply-helper.zip`, Buffer.concat([...local, list, end]));
console.log(`packed ${n} files into public/ascent-apply-helper.zip`);
