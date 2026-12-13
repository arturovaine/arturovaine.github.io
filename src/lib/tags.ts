// Project keyword pills: each tag gets a Lucide icon and a colour family.
// Families group tags by meaning, so colour reads as a category across cards.
// Keys are lowercase; EN and PT labels of the same tag share an entry.

export type TagTone = 'violet' | 'pink' | 'sky' | 'emerald' | 'amber' | 'teal' | 'neutral';

export interface TagStyle { icon: string; tone: TagTone }

const T = (tone: TagTone, icon: string, ...names: string[]) => names.map((n) => [n, { icon, tone }] as const);

const TAGS = new Map<string, TagStyle>([
  // 3D, graphics, visual
  ...T('violet', 'box', 'three.js'),
  ...T('violet', 'cuboid', 'webgl'),
  ...T('violet', 'rotate-3d', '3d', '3d visualization', 'visualização 3d'),
  ...T('violet', 'film', 'animation', 'animação', 'video bg'),
  ...T('violet', 'gamepad-2', 'game'),
  ...T('violet', 'palette', 'art', 'arte'),

  // AI and machine learning
  ...T('pink', 'sparkles', 'ai', 'ia'),
  ...T('pink', 'bot', 'llm'),
  ...T('pink', 'brain-circuit', 'ml', 'scikit-learn'),
  ...T('pink', 'scan-search', 'vector search', 'busca vetorial'),
  ...T('pink', 'trophy', 'kaggle'),

  // Data
  ...T('sky', 'sheet', 'pandas'),
  ...T('sky', 'table-2', 'datasets', 'open data', 'dados abertos'),
  ...T('sky', 'database', 'postgresql'),
  ...T('sky', 'workflow', 'etl', 'airflow'),
  ...T('sky', 'file-search', 'data extraction', 'extração de dados'),
  ...T('sky', 'chart-scatter', 'd3.js'),
  ...T('sky', 'map', 'gis'),
  ...T('sky', 'activity', 'monitoring', 'monitoramento'),

  // Languages, frameworks, runtimes
  ...T('emerald', 'code-xml', 'python', 'typescript'),
  ...T('emerald', 'atom', 'react'),
  ...T('emerald', 'smartphone', 'flutter', 'mobile'),
  ...T('emerald', 'flame', 'firebase'),
  ...T('emerald', 'cable', 'n8n', 'integration', 'integração'),
  ...T('emerald', 'send', 'telegram'),
  ...T('emerald', 'terminal', 'cli'),
  ...T('emerald', 'puzzle', 'extension', 'extensão'),
  ...T('emerald', 'zap', 'automation', 'automação'),

  // Product and business domain
  ...T('amber', 'shopping-cart', 'e-commerce'),
  ...T('amber', 'wallet', 'fintech'),
  ...T('amber', 'layers', 'full-stack', 'platform', 'plataforma'),
  ...T('amber', 'clipboard-list', 'backoffice', 'erp', 'pim', 'crud'),
  ...T('amber', 'network', 'intranet'),
  ...T('amber', 'building-2', 'corporate', 'corporativo'),
  ...T('amber', 'house', 'real estate', 'imóveis'),
  ...T('amber', 'layout-template', 'landing page'),
  ...T('amber', 'globe', 'web'),
  ...T('amber', 'wrench', 'engineering', 'engenharia'),

  // Social impact and research
  ...T('teal', 'heart-handshake', 'social impact', 'impacto social'),
  ...T('teal', 'users', 'community', 'comunidade'),
  ...T('teal', 'microscope', 'research', 'pesquisa', 'survey'),
]);

const FALLBACK: TagStyle = { icon: 'tag', tone: 'neutral' };

export function tagStyle(tag: string): TagStyle {
  return TAGS.get(tag.trim().toLowerCase()) ?? FALLBACK;
}

export function hasTagStyle(tag: string): boolean {
  return TAGS.has(tag.trim().toLowerCase());
}
