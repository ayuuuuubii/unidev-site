"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Puck, type Config, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { blocks, type BlockMeta } from "@/lib/blocks";
import { saveBlocks } from "@/app/admin/pages/actions";
import { MarketProviders } from "@/components/market/Providers";

/**
 * The drag-and-drop page editor. Blocks on the left, the page in the middle (a live preview with the site's styles),
 * the selected block's settings on the right. Publish saves the page and puts it live.
 */
export function PageEditor({ slug, title, data, meta, fontClass, liveHref }: { slug: string; title: string; data: Data; meta: BlockMeta; fontClass: string; liveHref: string }) {
  const [note, setNote] = useState("");
  // The editor only runs in the browser (it makes random ids and reads the window), so mount it after hydration.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const config = useMemo<Config>(() => ({
    ...(blocks as unknown as Config),
    root: {
      fields: { title: { type: "text", label: "Page title (browser tab)" } },
      defaultProps: { title },
      render: ({ children }: { children: React.ReactNode }) => <div className={`mk ${fontClass}`} style={{ minHeight: "100%" }}>{children}</div>,
    },
  }), [fontClass, title]);

  const save = async (d: Data, publish: boolean) => {
    setNote("Saving…");
    const t = String((d.root?.props as { title?: string } | undefined)?.title ?? title);
    const r = await saveBlocks(slug, t, d, publish);
    setNote(r.message);
  };

  if (!ready) return <div className="ad-editor" aria-busy="true" />;
  return (
    <div className="ad-editor">
      {/* Product cards inside blocks use the cart and wishlist context, as on the site. */}
      <MarketProviders>
      <Puck
        config={config}
        data={data}
        metadata={meta}
        headerTitle={title}
        headerPath={liveHref}
        onPublish={(d) => save(d, true)}
        overrides={{
          headerActions: ({ children }) => (
            <>
              {note && <span style={{ fontSize: 13, color: "#555", alignSelf: "center" }} role="status">{note}</span>}
              <Link href="/admin/pages" style={{ alignSelf: "center", fontSize: 14 }}>Back to admin</Link>
              <a href={liveHref} target="_blank" rel="noreferrer" style={{ alignSelf: "center", fontSize: 14 }}>View live</a>
              {children}
            </>
          ),
        }}
      />
      </MarketProviders>
    </div>
  );
}
