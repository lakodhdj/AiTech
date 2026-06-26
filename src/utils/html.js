/** Plain text from HTML (for aria-label, previews). */
export function stripHtml(html) {
  if (!html) {
    return '';
  }
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
