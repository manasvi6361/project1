export function serializeDestination(dest, { includePublished = false, translation = null } = {}) {
  const base = {
    id: dest.id,
    name: translation?.name || dest.name,
    city: translation?.city || dest.city,
    state: translation?.state || dest.state,
    region: dest.region,
    category: dest.category,
    summary: translation?.summary || dest.summary,
    significance: translation?.significance || dest.significance,
    lat: dest.lat,
    lng: dest.lng,
    image: dest.image || '',
    gallery: (dest.gallery || []).map((img) => ({
      id: img.id,
      url: img.url,
      credit: img.credit || '',
      page: img.pageUrl || '',
    })),
    attribution: dest.attribution || '',
  };

  if (includePublished) {
    base.published = dest.published;
    base.createdAt = dest.createdAt;
    base.updatedAt = dest.updatedAt;
  }

  return base;
}

export function serializeRoute(route, { includePublished = false, routeTranslation = null, destTranslations = new Map() } = {}) {
  const out = {
    id: route.id,
    title: routeTranslation?.title || route.title,
    description: routeTranslation?.description || route.description,
    durationHours: route.durationHours,
    difficulty: route.difficulty,
    coverImage: route.coverImage || '',
    stops: (route.stops || []).map((stop) => ({
      id: stop.id,
      sortOrder: stop.sortOrder,
      note: stop.note || '',
      destinationId: stop.destinationId,
      destination: stop.destination
        ? serializeDestination(stop.destination, {
            translation: destTranslations.get(stop.destination.id),
          })
        : undefined,
    })),
  };

  if (includePublished) {
    out.published = route.published;
    out.createdAt = route.createdAt;
    out.updatedAt = route.updatedAt;
  }

  return out;
}
