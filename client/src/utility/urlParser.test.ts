import { isSafeUrl, SAFE_FALLBACK_URL, urlParser } from './urlParser';
import { redirectUrl } from './redirectUrl';

describe('urlParser', () => {
  it('prefixes http:// when no protocol is given', () => {
    expect(urlParser('example.com')).toEqual([
      'example.com',
      'http://example.com',
    ]);
  });

  it('keeps web, steam and custom app protocols', () => {
    expect(urlParser('https://www.example.com/')[1]).toBe(
      'https://www.example.com/'
    );
    expect(urlParser('steam://run/1')).toEqual([
      'Run Steam App',
      'steam://run/1',
    ]);
    expect(urlParser('ssh://host')[1]).toBe('ssh://host');
  });

  it.each([
    'javascript://%0Aalert(1)',
    'JavaScript://%0Aalert(1)',
    'vbscript://x',
    'data://text/html,<script>alert(1)</script>',
  ])('neutralises %s', (url) => {
    expect(urlParser(url)[1]).toBe(SAFE_FALLBACK_URL);
  });

  it('prefixes scheme-only javascript: urls so they are not executable', () => {
    expect(urlParser('javascript:alert(1)')[1]).toBe(
      'http://javascript:alert(1)'
    );
  });
});

describe('isSafeUrl', () => {
  it('detects schemes hidden by whitespace and control characters', () => {
    expect(isSafeUrl(' java\tscript:alert(1)')).toBe(false);
    expect(isSafeUrl('\u0001javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('https://example.com')).toBe(true);
  });
});

describe('redirectUrl', () => {
  it('does not navigate to script-capable urls', () => {
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    redirectUrl('javascript://%0Aalert(1)', false);
    expect(open).not.toHaveBeenCalled();
    redirectUrl('example.com', false);
    expect(open).toHaveBeenCalledWith('http://example.com');
    open.mockRestore();
  });
});
