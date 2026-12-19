export async function directory(db) {
  const { rows } = await db.query(
    "SELECT section,id,status,data FROM moveon.operations WHERE section IN ('locations','content','settings','options') ORDER BY created_at",
  );
  const settings = rows.find((r) => r.section === 'settings')?.data || {};
  const content = {},
    cities = [],
    options = [];
  for (const { id, section, status, data } of rows) {
    if (section === 'locations') cities.push({ ...data, active: status === 'active' });
    if (
      section === 'content' &&
      status === 'published' &&
      (!content[data.name] || content[data.name].publishedAt < data.publishedAt)
    )
      content[data.name] = {
        id,
        text: data.text,
        image: data.image,
        effective: data.effective,
        publishedAt: data.publishedAt,
      };
    if (section === 'options' && status === 'active') options.push(data);
  }
  const { phone, email, whatsapp, address, minPhotos, maxPhotos, fileMB } = settings;
  const labels = Object.fromEntries(
    options
      .filter((o) => o.label)
      .map((o) => [o.name, o.label]),
  );
  return {
    content,
    cities,
    options: options.sort((a, b) => Number(a.position) - Number(b.position)),
    labels,
    contact: { phone, email, whatsapp, address },
    minPhotos: Number(minPhotos || 3),
    maxPhotos: Number(maxPhotos || 15),
    fileMB: Number(fileMB || 10),
  };
}
export function listingRules(dir, base) {
  const options = dir.options.filter((o) => o.visible !== 'no');
  return {
    categories: options.filter((o) => o.group === 'category').map((o) => o.name),
    equipment: options.filter((o) => o.group !== 'category').map((o) => o.name),
    minPhotos: dir.minPhotos,
    maxPhotos: dir.maxPhotos,
    maxBytes: dir.fileMB * 1048576,
    supportedLocation: (name, state) => {
      const city = dir.cities.find((c) => c.name.toLowerCase() === name.toLowerCase());
      return city
        ? city.active && city.accepts !== 'no' && (!state || state === city.state)
        : (!state || state === 'Tamil Nadu') && base.has(name.toLowerCase());
    },
  };
}
