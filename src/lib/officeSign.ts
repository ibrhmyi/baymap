import type { Map as CityMap } from "maplibre-gl";
import { base, type Point, type Tenant } from "./catalog";
import { orgBrandPalette } from "./colors";
import { projectHeight, projector } from "./homeCamera";
import { inFront } from "./pinTrack";

// A camera-facing sign with a short post and a pool of light at its base.
// Paint once at 2x, then move the sprite with the roof during the orbit.
function paint(canvas: HTMLCanvasElement, { org }: Tenant, logo?: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  const color = orgBrandPalette(org).hex;
  ctx.save();
  ctx.scale(2, 2);
  ctx.clearRect(0, 0, 104, 112);
  ctx.translate(52, 94);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffffbd";
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.fillRect(-1, -25, 2, 25);

  const rim = ctx.createLinearGradient(-24, -80, 24, -22);
  rim.addColorStop(0, "#ffffff");
  rim.addColorStop(.45, "#778494");
  rim.addColorStop(.8, "#344050");
  rim.addColorStop(1, color);
  ctx.beginPath();
  ctx.roundRect(-29, -81, 58, 58, 17);
  ctx.fillStyle = "#101826";
  ctx.shadowColor = "#030a17cf";
  ctx.shadowOffsetY = 7;
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = color;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.roundRect(-25, -77, 50, 50, 13);
  ctx.clip();
  ctx.fillStyle = logo ? "white" : color;
  ctx.fillRect(-25, -77, 50, 50);
  if (logo) ctx.drawImage(logo, -25, -77, 50, 50);
  else {
    ctx.font = "bold 24px sans-serif";
    ctx.fillStyle = "#101826";
    ctx.textAlign = "center";
    ctx.fillText(org.name.slice(0, 1).toUpperCase(), 0, -44);
  }
  ctx.restore();
}

/**
 * The highest a sign's foot can stand with its logo clear of the toolbar and,
 * on a phone, the camera buttons under it.
 */
export function signCeiling(map: CityMap) {
  const small = map.transform.width < 768;
  const embedded = map.getContainer().closest("[data-embedded]");
  return (small && embedded ? 158 : 70) + 84 * (small ? .8 : 1);
}

export function mountOfficeSign(map: CityMap, tenant: Tenant, center: Point, height: number) {
  const sign = document.createElement("canvas");
  sign.width = 208;
  sign.height = 224;
  sign.className = "office-sign";
  sign.dataset.tenant = tenant.orgId;
  sign.setAttribute("aria-hidden", "true");
  paint(sign, tenant);
  const logo = new Image();
  if (tenant.org.logo) {
    logo.onload = () => paint(sign, tenant, logo);
    logo.src = base + tenant.org.logo;
  }
  map.getContainer().append(sign);
  let lastKey = "";
  let lastHidden: boolean | undefined;
  let lastTransform = "";
  function position() {
    const { width, height: screenHeight } = map.transform;
    const c = map.getCenter();
    const z = map.getZoom();
    const p = map.getPitch();
    const b = map.getBearing();
    const elev = map.getCenterElevation();
    const key = `${c.lng},${c.lat},${z},${p},${b},${elev},${width}x${screenHeight}`;
    if (key === lastKey) return;
    lastKey = key;
    const project = projector(map);
    if (!inFront(map, { center, heightM: height })) {
      if (lastHidden !== true) {
        sign.hidden = true;
        lastHidden = true;
      }
      return;
    }
    let [x, y] = projectHeight(map, center, height, project);
    const zoomScale = Math.max(0.68, Math.min(1, 0.68 + (z - 13) * 0.14));
    const scale = (width < 768 ? 0.8 : 1) * zoomScale;
    // Up close, a roof can reach behind the toolbar. Slide the sign down the
    // same vertical axis until it clears the camera buttons.
    const ceiling = signCeiling(map);
    if (y < ceiling) {
      const ground = project(center, 0);
      if (Number.isFinite(ground.y) && ground.y > ceiling) {
        x += ((ground.x - x) * (ceiling - y)) / (ground.y - y);
        y = ceiling;
      }
    }
    const hidden = !Number.isFinite(x + y) || x < 0 || x > width || y < 0 || y > screenHeight;
    if (hidden !== lastHidden) {
      sign.hidden = hidden;
      lastHidden = hidden;
    }
    if (hidden) return;
    const nextTransform = `translate3d(${x - 52 * scale}px, ${y - 94 * scale}px, 0) scale(${scale})`;
    if (nextTransform !== lastTransform) {
      sign.style.transform = nextTransform;
      lastTransform = nextTransform;
    }
  }
  position();
  map.on("render", position);
  return () => {
    map.off("render", position);
    logo.onload = null;
    sign.remove();
  };
}
