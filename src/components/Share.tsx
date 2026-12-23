import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import type { Map as CityMap } from "maplibre-gl";
import type { Site } from "@/lib/catalog";
import { officePostcard, renderPostcard, type Postcard } from "@/lib/postcard";
import { brand, origin } from "@/lib/brand";
import { path, type Details } from "@/lib/view";
import { Artwork, IconButton } from "./ui";
import type { MenuProps } from "./CommandBar";

function CardDialog({ map, card, close }: {
  map: CityMap;
  card: Postcard;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<{ file: File; url: string }>();
  const [notice, setNotice] = useState("");
  const [attempt, retry] = useState(0);
  const { title, place, center } = card;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    setImage(undefined);
    setNotice("");
    renderPostcard(map, { title, place, center }, controller.signal).then(async file => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(file);
      const preview = new Image();
      preview.src = url;
      await preview.decode();
      if (!controller.signal.aborted) setImage({ file, url });
    }).catch(() => {
      if (!controller.signal.aborted) setNotice("Couldn’t capture this view.");
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [map, title, place, center, attempt]);

  async function share() {
    if (!image) return;
    try {
      if (navigator.canShare?.({ files: [image.file] })) {
        await navigator.share({ title, files: [image.file] });
      } else {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": image.file })]);
        setNotice("Card copied");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setNotice("Couldn’t share. Download the card to send it.");
    }
  }
  async function copyLink() {
    const url = origin + location.pathname + location.search;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied");
    } catch {
      setNotice(url);
    }
  }
  const native = image && navigator.canShare?.({ files: [image.file] });
  return (
    <dialog className="card-dialog" ref={dialog} onCancel={close} aria-label={"Share " + title}>
      <header>
        {title}
        <button className="button icon" aria-label="Close postcard" onClick={close}><X /></button>
      </header>
      {image ? (
        <>
          <Artwork src={image.url} loading="eager" />
          <footer>
            {(native || (typeof navigator.clipboard?.write === "function" && "ClipboardItem" in window)) && (
              <button className="button" onClick={share}><Share2 />{native ? "Share card" : "Copy card"}</button>
            )}
            <a className="button" href={image.url} download={image.file.name}>
              <Download />Download postcard
            </a>
          </footer>
        </>
      ) : notice ? (
        <button className="button" onClick={() => retry(attempt + 1)}>Try again</button>
      ) : <p role="status">Preparing postcard…</p>}
      {(image || notice) && <button className="button" onClick={copyLink}>Copy link</button>}
      {notice && <p role="status">{notice}</p>}
    </dialog>
  );
}

export default function Share({ menu, show, view, map, site, tenant }: MenuProps & {
  view: Details;
  map?: CityMap;
  site?: Site;
  tenant?: string;
}) {
  const [native, setNative] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => setNative(typeof navigator.share === "function"), []);
  const url = origin + path(view.selection);
  const title = view.title + " · " + brand.name;
  const opened = menu === "share";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Copied");
    } catch {
      setNotice(url);
    }
  }
  return (
    <div className="share" data-menu>
      <IconButton
        label="Share"
        aria-expanded={opened}
        onClick={() => {
          setNotice("");
          show(opened ? null : "share");
        }}
      >
        <Share2 />
      </IconButton>
      {opened && map && site ? (
        <CardDialog map={map} card={officePostcard(view, site, tenant)} close={() => show(null)} />
      ) : opened && (
        <div className="popover">
          <button onClick={copy}>Copy link</button>
          {notice && (
            <div className="notice" role="status">
              {notice}
            </div>
          )}
          <a
            href={
              "https://twitter.com/intent/tweet?" +
              new URLSearchParams({ text: title, url })
            }
            target="_blank"
            rel="noreferrer"
          >
            Share on X ↗
          </a>
          {native && (
            <button
              onClick={() =>
                navigator
                  .share({ title, url })
                  .then(() => show(null))
                  .catch(() => setNotice(url))
              }
            >
              Share via…
            </button>
          )}
        </div>
      )}
    </div>
  );
}
