export const categories = ['politics', 'sport', 'business', 'entertainment', 'extra'];

export function normalizeCategory(category: string): string {
  const value = category.toLowerCase().trim();
  return categories.includes(value) ? value : 'extra';
}

export function normalizeStoryType(type?: string): 'Trending' | 'Normal' {
  return type?.trim().toLowerCase() === 'trending' ? 'Trending' : 'Normal';
}
