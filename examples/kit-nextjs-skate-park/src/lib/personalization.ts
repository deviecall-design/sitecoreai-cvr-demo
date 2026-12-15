export const DEFAULT_PERSONALIZATION_TIMEOUT = 500;
export const PREVIEW_PERSONALIZATION_TIMEOUT_LIMIT = 1500;

export type PersonalizationResult = {
  variantId?: string | null;
};

export const resolvePersonalizeScope = (
  publicScope: string | undefined,
  pagesScope: string | undefined,
  sitecoreScope: string | undefined
): string | undefined =>
  publicScope?.trim() || pagesScope?.trim() || sitecoreScope?.trim() || undefined;

export const parsePersonalizationTimeout = (
  value: string | undefined,
  fallback = DEFAULT_PERSONALIZATION_TIMEOUT
): number => {
  const parsed = Number.parseInt(value || '', 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, PREVIEW_PERSONALIZATION_TIMEOUT_LIMIT);
};

export const normalizePersonalizationResult = (
  result: unknown
): { variantId: string } => {
  if (
    result &&
    typeof result === 'object' &&
    'variantId' in result &&
    typeof result.variantId === 'string' &&
    result.variantId.length > 0
  ) {
    return { variantId: result.variantId };
  }
  return { variantId: '' };
};
