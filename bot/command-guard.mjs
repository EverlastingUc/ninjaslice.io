export function createCommandGuard(now = Date.now) {
  const buckets = new Map();
  return (id) => {
    const time = now();
    if (buckets.size > 10000) {
      for (const [key, b] of buckets) if (time >= b.until) buckets.delete(key);
      if (buckets.size > 10000 && !buckets.has(id)) return false;
    }
    let b = buckets.get(id);
    if (!b || time >= b.until) {
      b = { count: 0, until: time + 60000 };
      buckets.set(id, b);
    }
    return ++b.count <= 20;
  };
}
