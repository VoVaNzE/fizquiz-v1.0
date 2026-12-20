import { useEffect } from "react";

const SITE = "https://fizquiz.ru";
const DEFAULT_IMAGE = `${SITE}/og-image.png`;

export interface SeoOptions {
  /** Полный текст <title>. */
  title: string;
  /** meta description. */
  description?: string;
  /** Канонический путь, напр. "/subjects/3/topics/1". */
  path: string;
  /** true — закрыть страницу от индексации (личные / служебные экраны). */
  noindex?: boolean;
  /** Абсолютный URL картинки для OG; по умолчанию /og-image.png. */
  image?: string;
  /** JSON-LD для конкретной страницы (Course, BreadcrumbList и т.п.). */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Управляет <head> под конкретный маршрут: title, description, canonical,
 * robots, Open Graph / Twitter и опциональный JSON-LD.
 *
 * Работает на клиенте (для пользователей и для краулеров, которые исполняют
 * JS). Для остальных краулеров те же теги проставляет пре-рендер
 * (scripts/prerender.mjs) — логика намеренно одна и та же.
 */
export function useSeo(opts: SeoOptions) {
  const { title, description, path, noindex, image, jsonLd } = opts;
  const url = SITE + (path === "/" ? "/" : path.replace(/\/$/, ""));
  const img = image || DEFAULT_IMAGE;
  const desc = description ?? "";
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    document.title = title;
    if (desc) upsertMeta("name", "description", desc);

    upsertLink("canonical", url);
    upsertMeta("name", "robots", noindex ? "noindex, follow" : "index, follow");

    upsertMeta("property", "og:title", title);
    if (desc) upsertMeta("property", "og:description", desc);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:image", img);
    upsertMeta("name", "twitter:title", title);
    if (desc) upsertMeta("name", "twitter:description", desc);
    upsertMeta("name", "twitter:image", img);

    // Один <script data-seo-jsonld> на страницу — заменяем при смене маршрута.
    let script = document.head.querySelector<HTMLScriptElement>('script[data-seo-jsonld]');
    if (ld) {
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-seo-jsonld", "");
        document.head.appendChild(script);
      }
      script.textContent = ld;
    } else if (script) {
      script.remove();
    }
  }, [title, desc, url, noindex, img, ld]);
}

/** BreadcrumbList JSON-LD из пар [название, путь]. */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: SITE + (it.path === "/" ? "/" : it.path),
    })),
  };
}

export { SITE };
