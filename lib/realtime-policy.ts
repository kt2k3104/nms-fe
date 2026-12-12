export type Change = { kind: string; site_id: string };
const kinds = new Set([
  "metrics.updated",
  "alerts.updated",
  "alert.created",
  "alert.resolved",
  "alert.acknowledged",
  "device.updated",
  "collector.updated",
  "device.status.changed",
  "collector.status.changed",
]);

export function affected(
  path: string,
  changes: Change[],
  selectedSite: string,
): boolean {
  const route = path.split("?")[0];

  if (!/^\/(devices|collectors|alerts)(\/|$)/.test(route)) return false;

  return changes.some(
    (c) =>
      kinds.has(c.kind) &&
      (!selectedSite ||
        !["/devices", "/collectors", "/alerts"].includes(route) ||
        c.site_id === selectedSite) &&
      (route.startsWith("/devices")
        ? c.kind.startsWith("device.") ||
          c.kind === "metrics.updated" ||
          c.kind.startsWith("collector.")
        : route.startsWith("/collectors")
          ? c.kind.startsWith("collector.") || c.kind === "metrics.updated"
          : c.kind === "alerts.updated" ||
            c.kind.startsWith("alert.") ||
            c.kind.startsWith("device.")),
  );
}

export function sitePath(path: string | null, site: string): string | null {
  if (!path || !site) return path;

  const [route, raw] = path.split("?");

  if (!["/devices", "/collectors", "/alerts"].includes(route)) return path;

  const params = new URLSearchParams(raw);

  params.set("site_id", site);

  return `${route}?${params}`;
}
