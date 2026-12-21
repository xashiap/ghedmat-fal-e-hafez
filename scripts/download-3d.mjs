import fs from 'node:fs';
import path from 'node:path';

const MODELS = [
  'food_pomegranate_01',
  'brass_diya_lantern',
  'brass_candleholders',
  'book_encyclopedia_set_01',
];

const OUT_BASE = path.resolve(process.cwd(), 'public', 'models');

async function downloadFile(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

async function downloadModel(id) {
  console.log(`Fetching metadata for ${id}...`);
  const metaRes = await fetch(`https://api.polyhaven.com/files/${id}`);
  const meta = await metaRes.json();
  const gltfInfo = meta.gltf?.['1k']?.gltf;
  if (!gltfInfo) throw new Error(`No 1k gltf for ${id}`);

  const modelDir = path.join(OUT_BASE, id);
  const gltfName = path.basename(new URL(gltfInfo.url).pathname);
  await downloadFile(gltfInfo.url, path.join(modelDir, gltfName));

  const includes = gltfInfo.include || {};
  const entries = Object.entries(includes);
  await Promise.all(
    entries.map(([relPath, info]) =>
      downloadFile(info.url, path.join(modelDir, relPath))
    )
  );
  console.log(`Downloaded ${id} (${entries.length + 1} files) -> ${gltfName}`);
}

async function main() {
  for (const id of MODELS) {
    await downloadModel(id);
  }
  console.log('All real 3D models downloaded!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
