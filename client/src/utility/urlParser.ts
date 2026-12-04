const hasProtocol = (url: string): boolean => /^\w+:\/\//.test(url);
const isSteamUrl = (url: string): boolean => /^steam:\/\//.test(url);
const isWebUrl = (url: string): boolean => /^https?:\/\//.test(url);

// Schemes that run script or embed content when navigated to
const UNSAFE_PROTOCOLS = ['javascript:', 'data:', 'vbscript:'];

export const SAFE_FALLBACK_URL = 'about:blank';

export const isSafeUrl = (url: string): boolean => {
  // Browsers ignore leading whitespace/control chars and tabs/newlines
  // inside the scheme, so normalise the same way before checking
  // eslint-disable-next-line no-control-regex
  const normalised = url.replace(/[\u0000- ]/g, '').toLowerCase();
  return !UNSAFE_PROTOCOLS.some((protocol) => normalised.startsWith(protocol));
};

export const urlParser = (url: string): string[] => {
  if (!hasProtocol(url)) {
    // No protocol -> apply http:// prefix
    url = `http://${url}`;
  }

  if (!isSafeUrl(url)) {
    return [url, SAFE_FALLBACK_URL];
  }

  // Create simplified url to display as text
  let displayUrl: string;
  if (isSteamUrl(url)) {
    displayUrl = 'Run Steam App';
  } else if (isWebUrl(url)) {
    displayUrl = url
      .replace(/https?:\/\//, '')
      .replace('www.', '')
      .replace(/\/$/, '');
  } else displayUrl = url;

  return [displayUrl, url];
};
