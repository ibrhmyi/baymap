import { useRef, type ReactNode, type ComponentProps } from "react";
import { floorHex } from "@/lib/xray";
import { occupied, type BuildingSummary } from "@/lib/view";

// Pre-sized local artwork for the static export. The adjacent text labels it.
export function Artwork(
  props: Pick<ComponentProps<"img">, "className" | "src" | "width" | "height" | "loading">,
) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" loading="lazy" decoding="async" {...props} />;
}

export function Glass({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={"glass " + className} {...props} />;
}
export function Button({ className = "", ...props }: ComponentProps<"button">) {
  return <button type="button" className={"button " + className} {...props} />;
}
export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <span className="tooltip">
      {children}
      <span aria-hidden="true">{label}</span>
    </span>
  );
}
export function IconButton({
  label,
  children,
  className = "",
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <Tooltip label={label}>
      <Button
        aria-label={label}
        className={"icon " + className}
        {...props}
      >
        {children}
      </Button>
    </Tooltip>
  );
}
export function Chip({
  active,
  ...props
}: ComponentProps<"button"> & { active?: boolean }) {
  return <Button className="chip" aria-pressed={active} {...props} />;
}
export type Detent = "peek" | "half" | "full";
export function Sheet({
  detent,
  setDetent,
}: {
  detent: Detent;
  setDetent: (d: Detent) => void;
}) {
  const start = useRef(0);
  const levels: Detent[] = ["peek", "half", "full"];
  function change(step: number) {
    setDetent(levels[Math.min(2, Math.max(0, levels.indexOf(detent) + step))]);
  }
  return (
    <button
      className="handle"
      aria-label={"Resize panel, " + detent}
      onPointerDown={(e) => {
        start.current = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const shift = start.current - e.clientY;
        if (Math.abs(shift) > 28) change(Math.sign(shift));
        else setDetent(levels[(levels.indexOf(detent) + 1) % 3]);
      }}
      onClick={(e) => {
        if (!e.detail) setDetent(levels[(levels.indexOf(detent) + 1) % 3]);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp") change(1);
        if (e.key === "ArrowDown") change(-1);
      }}
    >
      <span />
    </button>
  );
}
export function FloorStack({
  site,
  active,
}: {
  site: BuildingSummary;
  active?: string;
}) {
  const bars = Math.min(40, site.floors);
  const height = Math.min(7, 104 / bars);
  return (
    <svg
      aria-label={site.floors + " floors"}
      role="img"
      width="56"
      height={Math.max(32, height * bars)}
      viewBox={"0 0 56 " + height * bars}
    >
      {Array.from({ length: bars }, (_, i) => {
        const levels = Array.from({ length: site.floors }, (_, f) => f + 1).filter(
          (f) => Math.floor(((f - 1) * bars) / site.floors) === i,
        );
        const lit = site.tenants.some(
          (t) =>
            t.orgId === active &&
            levels.some((f) => occupied(t, site.floors).includes(f)),
        );
        const fill = lit
          ? "#fff"
          : (levels.map((f) => floorHex(site.tenants, f)).find(Boolean) ?? "#4a4a4a");
        return (
          <rect
            key={i}
            x={lit ? 6 : 1}
            width="48"
            y={(bars - i - 1) * height}
            height={height * 0.68}
            rx="0.8"
            fill={fill}
          />
        );
      })}
    </svg>
  );
}
