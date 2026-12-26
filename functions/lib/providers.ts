export type BackendProviderId =
  | 'youtube'
  | 'youtube-music'
  | 'pinterest'
  | 'instagram'
  | 'facebook'
  | 'direct';

export interface BackendProviderMatch {
  providerId: BackendProviderId;
  sourceName: string;
  subtype: string;
  restricted: boolean;
  reason?: string;
  platformRoute?: string;
}

export function classifyUrl(url: URL): BackendProviderMatch {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  if (host === 'music.youtube.com') {
    return {
      providerId: 'youtube-music',
      sourceName: 'YouTube Music',
      subtype: path.includes('/playlist') ? 'Music Playlist' : 'Music Track',
      restricted: true,
      reason: 'YouTube Music streams are DRM-protected. Export uploaded tracks via Google Takeout.',
      platformRoute: '/social/youtube-music',
    };
  }

  if (
    ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host) ||
    host.endsWith('.youtube.com')
  ) {
    let subtype = 'Video Watch URL';
    if (path.startsWith('/shorts/')) subtype = 'YouTube Shorts';
    else if (path.startsWith('/live/')) subtype = 'YouTube Live';
    else if (path.startsWith('/@') || path.startsWith('/channel/') || path.startsWith('/c/')) subtype = 'Channel';
    else if (path.startsWith('/playlist') || url.searchParams.has('list')) subtype = 'Playlist';
    return {
      providerId: 'youtube',
      sourceName: 'YouTube',
      subtype,
      restricted: true,
      reason: 'Direct extraction of YouTube streams is not authorized. Use YouTube Studio or Google Takeout for your own media.',
      platformRoute: '/social/youtube',
    };
  }

  if (host === 'i.pinimg.com' || host === 'v.pinimg.com' || host.endsWith('.pinimg.com')) {
    return {
      providerId: 'pinterest',
      sourceName: 'Pinterest Direct CDN',
      subtype: host.startsWith('v.') ? 'Direct Video Asset' : 'Direct Image Asset',
      restricted: false,
      platformRoute: '/social/pinterest',
    };
  }

  if (host === 'pinterest.com' || host.endsWith('.pinterest.com') || host === 'pin.it') {
    return {
      providerId: 'pinterest',
      sourceName: 'Pinterest',
      subtype: 'Pin Webpage',
      restricted: true,
      reason: 'Pinterest pin pages are HTML webpages, not direct media files. Use Pinterest’s built-in Download option or a direct CDN URL.',
      platformRoute: '/social/pinterest',
    };
  }

  if (host === 'instagram.com' || host.endsWith('.instagram.com') || host === 'instagr.am') {
    return {
      providerId: 'instagram',
      sourceName: 'Instagram',
      subtype: path.includes('/reel') ? 'Reel' : path.includes('/stories/') ? 'Story' : 'Post',
      restricted: true,
      reason: 'Instagram restricts direct media extraction. Export your own archive via Accounts Center.',
      platformRoute: '/social/instagram',
    };
  }

  if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.watch') {
    return {
      providerId: 'facebook',
      sourceName: 'Facebook',
      subtype: path.includes('/reel') ? 'Reel' : 'Video / Post',
      restricted: true,
      reason: 'Facebook restricts automated media extraction. Export your own media via Facebook Data Archive.',
      platformRoute: '/social/facebook',
    };
  }

  return {
    providerId: 'direct',
    sourceName: 'Direct Media URL',
    subtype: 'Direct Resource',
    restricted: false,
  };
}
