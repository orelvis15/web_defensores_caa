import { useEffect } from "react";

/**
 * Page title and description, restored when leaving the page. With
 * `noindex`, a <meta name="robots" content="noindex"> is added while the page
 * is shown (pages whose address carries private data, such as /verificar/:number).
 */
export function usePageMeta(title: string, description: string, options: { noindex?: boolean } = {}) {
  const noindex = Boolean(options.noindex);

  useEffect(() => {
    const prevTitle = document.title;
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = tag?.getAttribute("content") ?? null;
    document.title = `${title} | Defensores del CAA`;
    tag?.setAttribute("content", description);
    return () => {
      document.title = prevTitle;
      if (tag && prevDesc != null) tag.setAttribute("content", prevDesc);
    };
  }, [title, description]);

  useEffect(() => {
    if (!noindex) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [noindex]);
}
