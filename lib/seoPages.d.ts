export interface SeoPageConfig {
  path: string;
  outputFile: string;
  title: string;
  description: string;
  h1: string;
  changefreq: string;
  priority: string;
  jsonLd: Record<string, unknown>;
  bodyHtml: string;
}

export const SITE_ORIGIN: string;
export const NON_INDEXABLE_QUERY_KEYS: string[];
export const SEO_PAGES: SeoPageConfig[];
export const BOARD_SUBJECT_PAGES: SeoPageConfig[];
export const CBSE_PYQ_ARCHIVE_URL: string;
export function boardSubjectPath(classLevel: string, subject: string): string;

export function normalizePathname(pathname: string): string;
export function getSeoPageByPath(pathname: string): SeoPageConfig | null;
export function hasNonIndexableQuery(search: string): boolean;
export function isIndexableRequest(pathname: string, search?: string): boolean;
export const NOT_FOUND_META: { title: string; description: string };
export function renderSeoHtml(templateHtml: string, pathname: string, search?: string): string;
export function renderNotFoundHtml(templateHtml: string, requestedPath?: string): string;
export function buildSitemapXml(): string;
