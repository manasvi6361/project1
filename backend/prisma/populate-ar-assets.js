import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../node_modules/three/build/three.module.js';
import { GLTFExporter } from '../../node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { PrismaClient } from '@prisma/client';

// Polyfill FileReader for Three.js GLTFExporter binary export in Node.js
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((ab) => {
          this.result = ab;
          this.onloadend?.({ target: this });
          this.onload?.({ target: this });
        })
        .catch((err) => {
          this.error = err;
          this.onerror?.(err);
        });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const prisma = new PrismaClient();

function mat(color, roughness = 0.65, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

const MAT = {
  marble: () => mat(0xf6f3ea, 0.35, 0.05),
  sandstone: () => mat(0xb85b42, 0.72, 0.04),
  pinkStone: () => mat(0xd88c7a, 0.68, 0.04),
  granite: () => mat(0x7c7b74, 0.78, 0.06),
  basalt: () => mat(0x4b4a48, 0.85, 0.05),
  ochre: () => mat(0xc79a58, 0.7, 0.06),
  gold: () => mat(0xd4af37, 0.28, 0.72),
  emerald: () => mat(0x065f46, 0.65, 0.08),
  water: () => mat(0x1b6b63, 0.2, 0.25),
  snow: () => mat(0xfdfcf9, 0.45, 0.05),
  salt: () => mat(0xefeae0, 0.55, 0.04),
  bronze: () => mat(0x6e5437, 0.42, 0.55),
};

function addBox(group, w, h, d, x, y, z, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function addCyl(group, rt, rb, h, seg, x, y, z, material) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function addDome(group, r, x, y, z, material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

function buildMonumentScene(dest) {
  const group = new THREE.Group();
  const baseMat = MAT.emerald();
  addCyl(group, 1.55, 1.65, 0.14, 32, 0, -0.07, 0, baseMat);
  const gold = MAT.gold();

  const id = dest.id;
  const cat = dest.category;

  if (id === 'taj-mahal' || id === 'humayuns-tomb' || id === 'victoria-memorial') {
    const stone = id === 'humayuns-tomb' ? MAT.sandstone() : MAT.marble();
    const domeMat = MAT.marble();
    addBox(group, 2.0, 0.22, 2.0, 0, 0.11, 0, stone);
    addBox(group, 1.15, 0.72, 1.15, 0, 0.58, 0, stone);
    addDome(group, 0.42, 0, 0.92, 0, domeMat);
    addCyl(group, 0.02, 0.04, 0.25, 8, 0, 1.42, 0, gold);
    for (const [cx, cz] of [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]]) {
      addCyl(group, 0.06, 0.09, 0.95, 12, cx, 0.69, cz, domeMat);
      addDome(group, 0.07, cx, 1.18, cz, domeMat);
    }
  } else if (id === 'qutub-minar') {
    const stone = MAT.sandstone();
    const tiers = [
      [0.34, 0.4, 0.52, 0.26],
      [0.28, 0.34, 0.46, 0.75],
      [0.22, 0.28, 0.4, 1.18],
      [0.17, 0.22, 0.32, 1.54],
      [0.12, 0.17, 0.24, 1.82],
    ];
    for (const [rt, rb, h, y] of tiers) {
      addCyl(group, rt, rb, h, 16, 0, y, 0, stone);
      addCyl(group, rb + 0.05, rb + 0.05, 0.05, 16, 0, y - h / 2 + 0.03, 0, gold);
    }
    addDome(group, 0.13, 0, 1.94, 0, MAT.marble());
  } else if (id === 'charminar') {
    const stone = MAT.ochre();
    addBox(group, 1.1, 0.65, 1.1, 0, 0.33, 0, stone);
    for (const [cx, cz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
      addCyl(group, 0.09, 0.11, 1.3, 12, cx, 0.65, cz, stone);
      addDome(group, 0.11, cx, 1.32, cz, MAT.marble());
    }
    addDome(group, 0.22, 0, 0.68, 0, gold);
  } else if (id === 'hawa-mahal') {
    const pink = MAT.pinkStone();
    for (let i = 0; i < 5; i++) {
      const w = 1.6 - i * 0.24;
      const y = 0.18 + i * 0.32;
      addBox(group, w, 0.3, 0.45, 0, y, 0, pink);
      addBox(group, w * 0.88, 0.05, 0.52, 0, y + 0.15, 0.03, gold);
    }
  } else if (id === 'sanchi-stupa') {
    const ochre = MAT.ochre();
    addCyl(group, 0.95, 0.95, 0.22, 24, 0, 0.11, 0, ochre);
    addDome(group, 0.78, 0, 0.22, 0, ochre);
    addBox(group, 0.26, 0.12, 0.26, 0, 1.02, 0, gold);
    addCyl(group, 0.03, 0.03, 0.28, 8, 0, 1.18, 0, gold);
    for (const [tx, tz, rot] of [[0, 1.12, 0], [0, -1.12, 0], [1.12, 0, Math.PI / 2], [-1.12, 0, Math.PI / 2]]) {
      const gate = new THREE.Group();
      addBox(gate, 0.07, 0.65, 0.07, -0.2, 0.32, 0, ochre);
      addBox(gate, 0.07, 0.65, 0.07, 0.2, 0.32, 0, ochre);
      addBox(gate, 0.62, 0.08, 0.08, 0, 0.56, 0, ochre);
      addBox(gate, 0.56, 0.07, 0.08, 0, 0.68, 0, gold);
      gate.position.set(tx, 0, tz);
      gate.rotation.y = rot;
      group.add(gate);
    }
  } else if (id === 'statue-of-unity') {
    const bronze = MAT.bronze();
    const stone = MAT.granite();
    addBox(group, 1.1, 0.28, 1.1, 0, 0.14, 0, stone);
    addCyl(group, 0.28, 0.38, 0.35, 16, 0, 0.45, 0, stone);
    addCyl(group, 0.2, 0.24, 1.05, 14, 0, 1.12, 0, bronze);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bronze);
    head.position.set(0, 1.78, 0);
    group.add(head);
  } else if (id === 'gateway-of-india') {
    const basalt = MAT.basalt();
    addBox(group, 0.42, 1.05, 0.55, -0.58, 0.52, 0, basalt);
    addBox(group, 0.42, 1.05, 0.55, 0.58, 0.52, 0, basalt);
    addBox(group, 1.58, 0.32, 0.58, 0, 1.12, 0, basalt);
    addDome(group, 0.32, 0, 1.28, 0, gold);
  } else if (cat === 'Fort' || cat === 'Palace') {
    const stone = id === 'mysore-palace' ? MAT.ochre() : MAT.sandstone();
    addBox(group, 1.85, 0.5, 1.35, 0, 0.25, 0, stone);
    addBox(group, 1.15, 0.42, 0.9, 0, 0.71, 0, stone);
    addDome(group, 0.28, 0, 0.92, 0, gold);
    for (const [bx, bz] of [[-0.85, -0.6], [0.85, -0.6], [-0.85, 0.6], [0.85, 0.6]]) {
      addCyl(group, 0.18, 0.22, 0.68, 12, bx, 0.34, bz, stone);
      addDome(group, 0.16, bx, 0.68, bz, gold);
    }
  } else if (cat === 'Temple' || cat === 'Monastery') {
    const stone = id === 'konark' || id === 'shore-temple' ? MAT.granite() : MAT.ochre();
    addBox(group, 1.65, 0.2, 1.45, 0, 0.1, 0, stone);
    addBox(group, 0.7, 0.36, 0.7, -0.35, 0.38, 0, stone);
    for (let i = 0; i < 6; i++) {
      const s = 0.82 - i * 0.11;
      addBox(group, s, 0.18, s, 0.3, 0.29 + i * 0.18, 0, stone);
    }
    addCyl(group, 0.02, 0.06, 0.2, 10, 0.3, 1.42, 0, gold);
    if (id === 'konark') {
      for (const z of [-0.74, 0.74]) {
        for (const x of [-0.45, 0.45]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), gold);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(x, 0.16, z);
          group.add(wheel);
        }
      }
    }
  } else if (cat === 'Caves') {
    const basalt = MAT.basalt();
    addBox(group, 1.9, 0.95, 1.15, 0, 0.48, -0.1, basalt);
    addCyl(group, 0.28, 0.28, 0.3, 16, 0, 0.42, 0.48, MAT.ochre());
    for (const px of [-0.55, -0.25, 0.25, 0.55]) {
      addCyl(group, 0.05, 0.06, 0.68, 10, px, 0.34, 0.52, basalt);
    }
  } else if (cat === 'Stepwell') {
    const ochre = MAT.ochre();
    for (let i = 0; i < 4; i++) {
      const size = 1.9 - i * 0.38;
      const y = 0.75 - i * 0.18;
      addBox(group, size, 0.18, size, 0, y, 0, ochre);
    }
    addBox(group, 0.55, 0.06, 0.55, 0, 0.04, 0, MAT.water());
  } else if (cat === 'Ruins') {
    const granite = MAT.granite();
    addBox(group, 1.85, 0.22, 1.45, 0, 0.11, 0, granite);
    for (const px of [-0.6, -0.2, 0.2, 0.6]) {
      for (const pz of [-0.4, 0.4]) {
        addCyl(group, 0.06, 0.07, 0.65, 10, px, 0.54, pz, granite);
      }
    }
    addBox(group, 1.45, 0.1, 1.0, 0, 0.9, 0, MAT.ochre());
  } else {
    // Natural Destinations: Mountain / Lake / Mangrove / Salt Desert Diorama
    const terrain = id === 'rann-of-kutch' ? MAT.salt() : MAT.emerald();
    addCyl(group, 1.45, 1.5, 0.16, 28, 0, 0.08, 0, terrain);
    if (id === 'dal-lake' || id === 'sundarbans') {
      addCyl(group, 1.28, 1.28, 0.04, 28, 0, 0.18, 0, MAT.water());
      addBox(group, 0.55, 0.12, 0.2, 0, 0.24, 0, gold);
      addBox(group, 0.35, 0.14, 0.16, 0, 0.36, 0, MAT.ochre());
    } else {
      for (const [px, pz, h, r] of [[-0.45, -0.2, 0.9, 0.52], [0.25, 0.1, 1.15, 0.6], [0.55, -0.35, 0.75, 0.45]]) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(r, h, 8),
          id === 'valley-of-flowers' ? MAT.snow() : id === 'rann-of-kutch' ? MAT.ochre() : MAT.emerald()
        );
        cone.position.set(px, 0.16 + h / 2, pz);
        group.add(cone);
      }
    }
  }

  return group;
}

function exportGlbBuffer(object3d) {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object3d,
      (result) => resolve(Buffer.from(result)),
      (err) => reject(err),
      { binary: true }
    );
  });
}

async function main() {
  const destinations = await prisma.destination.findMany({
    where: { published: true },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Generating 3D .glb AR assets and overlays for ${destinations.length} landmarks...`);

  const admin = await prisma.user.findFirst({ where: { role: 'admin' }, select: { id: true } });

  for (const dest of destinations) {
    const sceneGroup = buildMonumentScene(dest);
    const glbBuffer = await exportGlbBuffer(sceneGroup);

    const filename = `ar-${dest.id}.glb`;
    const filePath = path.join(uploadDir, filename);
    await fs.promises.writeFile(filePath, glbBuffer);
    const modelUrl = `/uploads/${filename}`;

    // Upsert Media record for this .glb
    const existingMedia = await prisma.media.findFirst({
      where: { destinationId: dest.id, type: 'model3d', url: modelUrl },
    });
    if (!existingMedia) {
      await prisma.media.create({
        data: {
          destinationId: dest.id,
          type: 'model3d',
          url: modelUrl,
          title: `${dest.name} — Stylized 3D Architectural Model`,
          language: 'en',
          credit: 'Heritage Route Procedural Three.js 3D Asset',
          licence: 'CC0 1.0',
          sizeBytes: glbBuffer.byteLength,
          mimeType: 'model/gltf-binary',
          uploadedBy: admin?.id || null,
        },
      });
    }

    // Clear and recreate clean published AR entries for this landmark
    await prisma.aRContent.deleteMany({ where: { destinationId: dest.id } });

    await prisma.aRContent.createMany({
      data: [
        {
          destinationId: dest.id,
          title: `${dest.name} — 3D Monument Model`,
          type: 'model3d',
          modelUrl,
          thumbnailUrl: dest.image || '',
          narrationText: `Interactive stylized 3D architectural representation of ${dest.name} (${dest.city}, ${dest.state}). Drag to orbit, scroll to zoom, or activate Camera AR Overlay to place the model in your surroundings.`,
          status: 'published',
        },
        {
          destinationId: dest.id,
          title: `${dest.name} — Guided AR Overlay`,
          type: 'story',
          modelUrl: '',
          thumbnailUrl: dest.image || '',
          narrationText: `${dest.summary} ${dest.significance}`,
          status: 'published',
        },
      ],
    });
  }

  console.log(`Published 3D .glb models and AR overlays for all ${destinations.length} destinations.`);
}

main()
  .catch((err) => {
    console.error('AR population failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
