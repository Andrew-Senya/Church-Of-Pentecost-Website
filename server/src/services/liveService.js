import { isIP } from 'node:net';
import { clientOrigin } from '../config/siteUrl.js';

const youtubeHosts = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com']);

function publicHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000) return null;
  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password ||
      !host.includes('.') || host.endsWith('.localhost') || host.endsWith('.local') || isIP(host)) return null;
    return url;
  } catch {
    return null;
  }
}

export function readLiveDetails(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!title || title.length > 100) return { error: 'Enter a live service title of up to 100 characters.' };
  const stream = publicHttpsUrl(body?.streamUrl);
  if (!stream) return { error: 'Enter a public HTTPS link to the live broadcast.' };

  const [path, video] = stream.pathname.split('/').filter(Boolean);
  let videoId;
  if (stream.hostname === 'youtu.be') videoId = path;
  if (youtubeHosts.has(stream.hostname)) {
    if (path === 'watch') videoId = stream.searchParams.get('v');
    else if (path === 'embed' || path === 'live') videoId = video;
  }
  if (videoId && /^[a-z0-9_-]{11}$/i.test(videoId)) {
    return {
      title,
      streamUrl: `https://youtu.be/${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    };
  }
  return { title, streamUrl: stream.href, embedUrl: '' };
}

export function liveNoticeLink(streamUrl) {
  const website = publicHttpsUrl(clientOrigin());
  const page = website && new URL('/live', website).href;
  return page && page.length <= 400 ? page : streamUrl;
}
