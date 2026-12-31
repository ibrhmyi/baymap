import { Fragment } from "react";
import { base } from "@/lib/catalog";
import { LANDMARK_SECTIONS } from "@/lib/landmarkNotes";
import { LANDMARK_PINS, type LandmarkPin } from "@/lib/landmarkPins";
import { Artwork } from "./ui";

export function LandmarkGallery({
  current,
  visit,
  highlight,
}: {
  current?: LandmarkPin;
  visit?: (pin: LandmarkPin) => void;
  /** Point out a landmark on the map beside the gallery. */
  highlight?: (id?: string) => void;
}) {
  // In the viewer the gallery sits below the dialog's own title.
  const Heading = current ? "h3" : "h2";
  return (
    <div
      className="landmark-gallery"
      onKeyDown={(event) => {
        if (!current || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const cards = Array.from(event.currentTarget.querySelectorAll("button"));
        const index = cards.indexOf(event.target as HTMLButtonElement);
        const step = event.key === "ArrowLeft" ? -1 : 1;
        cards[(index + step + cards.length) % cards.length].focus();
      }}
    >
      {LANDMARK_PINS.map((pin) => (
        <Fragment key={pin.id}>
          {LANDMARK_SECTIONS[pin.id] && <Heading>{LANDMARK_SECTIONS[pin.id]}</Heading>}
          <button
            className="landmark-preview"
            aria-current={pin === current || undefined}
            onPointerEnter={() => highlight?.(pin.id)}
            onPointerLeave={() => highlight?.()}
            onFocus={() => highlight?.(pin.id)}
            onBlur={() => highlight?.()}
            onClick={() => visit?.(pin)}
          >
            <Artwork
              src={base + "/landmarks/" + pin.id.slice(3) + ".webp"}
              width={360}
              height={240}
            />
            <strong>{pin.name}</strong>
            <small>{pin.district}</small>
          </button>
        </Fragment>
      ))}
    </div>
  );
}
