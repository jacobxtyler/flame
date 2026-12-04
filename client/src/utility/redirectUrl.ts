import { isSafeUrl, SAFE_FALLBACK_URL, urlParser } from './urlParser';

export const redirectUrl = (url: string, sameTab: boolean) => {
  const parsedUrl = urlParser(url)[1];

  // Never navigate to script-capable URLs (e.g. javascript://%0A...)
  if (parsedUrl === SAFE_FALLBACK_URL || !isSafeUrl(parsedUrl)) {
    return;
  }

  if (sameTab) {
    document.location.assign(parsedUrl);
  } else {
    window.open(parsedUrl);
  }
};
