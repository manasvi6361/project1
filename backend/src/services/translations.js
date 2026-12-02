import { prisma } from '../prisma.js';

export async function getTranslationsMap(entityType, entityIds, lang) {
  if (!lang || lang === 'en' || !entityIds.length) return new Map();

  const rows = await prisma.translation.findMany({
    where: {
      entityType,
      entityId: { in: entityIds },
      lang,
    },
  });

  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.entityId)) map.set(row.entityId, {});
    map.get(row.entityId)[row.field] = row.value;
  }
  return map;
}

export function applyTranslation(record, fieldsMap) {
  if (!fieldsMap) return record;
  return { ...record, ...fieldsMap };
}
