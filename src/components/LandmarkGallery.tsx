import { base } from "@/lib/catalog";
import { LANDMARK_PINS, type LandmarkPin } from "@/lib/landmarkPins";
import { Artwork } from "./ui";

export function LandmarkGallery({
  current,
  visit,
}: {
  current?: LandmarkPin;
  visit?: (pin: LandmarkPin) => void;
}) {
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
        <button
          key={pin.id}
          className="landmark-preview"
          aria-current={pin === current || undefined}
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
      ))}
    </div>
  );
}
