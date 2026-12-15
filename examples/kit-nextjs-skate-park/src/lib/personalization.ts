export const DEFAULT_PERSONALIZATION_TIMEOUT = 500;
export const PREVIEW_PERSONALIZATION_TIMEOUT_LIMIT = 1500;

export type PersonalizationResult = {
  variantId?: string | null;
};

export type PersonalizeHttpDiagnostic = {
  edgeHostname: string | null;
  resolvedSiteId: string | null;
  responseReceived: boolean;
  httpStatus: number | null;
  responseShape: 'object' | 'array' | 'null' | 'non_json_or_empty' | 'transport_error';
  responseKeyNames: string[];
  variantIdExists: boolean;
  scopeConfigured: boolean;
  contextConfigured: boolean;
};

export type PersonalizeHttpDiagnosticLog = (diagnostic: PersonalizeHttpDiagnostic) => void;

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

export const inspectPersonalizeResponseShape = (
  value: unknown
): Pick<
  PersonalizeHttpDiagnostic,
  'responseShape' | 'responseKeyNames' | 'variantIdExists'
> => {
  if (value === null) {
    return {
      responseShape: 'null',
      responseKeyNames: [],
      variantIdExists: false,
    };
  }
  if (Array.isArray(value)) {
    return {
      responseShape: 'array',
      responseKeyNames: [],
      variantIdExists: false,
    };
  }
  if (value && typeof value === 'object') {
    const keyNames = Object.keys(value).sort();
    return {
      responseShape: 'object',
      responseKeyNames: keyNames,
      variantIdExists: keyNames.includes('variantId'),
    };
  }
  return {
    responseShape: 'non_json_or_empty',
    responseKeyNames: [],
    variantIdExists: false,
  };
};

export const instrumentPersonalizeHttp = async <T>(
  execute: () => Promise<T>,
  scopeConfigured: boolean,
  contextConfigured: boolean,
  log: PersonalizeHttpDiagnosticLog = (diagnostic) =>
    console.debug('[PersonalizeProxy] HTTP diagnostic', diagnostic)
): Promise<T> => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlValue =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    if (!urlValue.includes('/v1/personalize')) {
      return originalFetch(input, init);
    }

    let edgeHostname: string | null = null;
    let resolvedSiteId: string | null = null;
    try {
      const parsedUrl = new URL(urlValue, 'https://localhost');
      edgeHostname = parsedUrl.origin;
      resolvedSiteId = parsedUrl.searchParams.get('siteId');
    } catch {
      edgeHostname = null;
      resolvedSiteId = null;
    }

    let response: Response;
    try {
      response = await originalFetch(input, init);
    } catch (error) {
      log({
        edgeHostname,
        resolvedSiteId,
        responseReceived: false,
        httpStatus: null,
        responseShape: 'transport_error',
        responseKeyNames: [],
        variantIdExists: false,
        scopeConfigured,
        contextConfigured,
      });
      throw error instanceof Error
        ? error
        : new Error('[IE-003] Personalize transport request failed');
    }

    let responseShape = inspectPersonalizeResponseShape(undefined);
    try {
      const parsed = await response.clone().json();
      responseShape = inspectPersonalizeResponseShape(parsed);
    } catch {
      responseShape = {
        responseShape: 'non_json_or_empty',
        responseKeyNames: [],
        variantIdExists: false,
      };
    }

    log({
      edgeHostname,
      resolvedSiteId,
      responseReceived: true,
      httpStatus: response.status,
      ...responseShape,
      scopeConfigured,
      contextConfigured,
    });

    return response;
  }) as typeof fetch;

  try {
    return await execute();
  } finally {
    globalThis.fetch = originalFetch;
  }
};
