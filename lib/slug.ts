export function normalizeSlug(input: string): string {
  const withLeadingSlash = input.trim().startsWith("/") ? input.trim() : `/${input.trim()}`;

  const slug = withLeadingSlash
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9/-]/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/-{2,}/g, "-")
    .replace(/(.)\/+$/, "$1");

  return slug || "/";
}
