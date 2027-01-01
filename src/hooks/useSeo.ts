import { useEffect } from 'react';
import { siteConfig } from '../config/site';
import { resolveAssetUrl } from '../utils/assets';

export interface SeoParams {
  title: string;
  description?: string;
  type?: 'website' | 'article';
  image?: string;
  noIndex?: boolean;
}

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function useSeo({ title, description, type = 'website', image, noIndex = false }: SeoParams): void {
  useEffect(() => {
    const fullTitle = title.includes(siteConfig.siteName)
      ? title
      : `${title} — ${siteConfig.siteName}`;
    const desc = description || siteConfig.siteDescription;
    const currentUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : siteConfig.siteUrl;

    document.title = fullTitle;

    setMetaTag('meta[name="description"]', 'name', 'description', desc);
    setMetaTag('meta[name="robots"]', 'name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', desc);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', type);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', currentUrl);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', desc);

    const resolvedImg = resolveAssetUrl(image || siteConfig.heroImage);
    const absoluteImg =
      resolvedImg.startsWith('http://') || resolvedImg.startsWith('https://') || resolvedImg.startsWith('data:')
        ? resolvedImg
        : typeof window !== 'undefined'
          ? `${window.location.origin}${resolvedImg.startsWith('/') ? resolvedImg : `/${resolvedImg}`}`
          : resolvedImg;

    if (!absoluteImg.startsWith('data:')) {
      setMetaTag('meta[property="og:image"]', 'property', 'og:image', absoluteImg);
    }

    setCanonicalLink(currentUrl);
  }, [title, description, type, image, noIndex]);
}
