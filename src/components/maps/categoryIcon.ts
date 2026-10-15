import L from "leaflet";

export function getCategoryStyle(type: string): { color: string; label: string } {
  return CATEGORY_STYLES[type.toUpperCase()] || CATEGORY_STYLES.OTHER;
}

const CATEGORY_STYLES: Record<string, { color: string; label: string }> = {
  SHOP: { color: "#f59e0b", label: "S" },
  HOSPITAL: { color: "#ef4444", label: "H" },
  CLINIC: { color: "#ec4899", label: "C" },
  GYM: { color: "#10b981", label: "G" },
  MECHANIC: { color: "#64748b", label: "M" },
  SCHOOL: { color: "#3b82f6", label: "S" },
  COLLEGE: { color: "#6366f1", label: "C" },
  RESTAURANT: { color: "#f97316", label: "R" },
  HOTEL: { color: "#8b5cf6", label: "H" },
  PHARMACY: { color: "#14b8a6", label: "P" },
  ATM: { color: "#22c55e", label: "A" },
  BANK: { color: "#0ea5e9", label: "B" },
  PETROL_PUMP: { color: "#eab308", label: "P" },
  OTHER: { color: "#6b7280", label: "O" },
};

function markerHtml(type: string): string {
  const style = CATEGORY_STYLES[type.toUpperCase()] || CATEGORY_STYLES.OTHER;
  return `<div style="
    width:28px;
    height:28px;
    border-radius:50% 50% 50% 0;
    background:${style.color};
    transform:rotate(-45deg);
    display:flex;
    align-items:center;
    justify-content:center;
    box-shadow:0 2px 4px rgba(0,0,0,0.25);
    border:2px solid #fff;
  ">
    <span style="
      color:#fff;
      font-size:12px;
      font-weight:bold;
      transform:rotate(45deg);
      font-family:sans-serif;
    ">${style.label}</span>
  </div>`;
}

export function getCategoryIcon(type: string): L.DivIcon {
  return L.divIcon({
    className: "custom-marker",
    html: markerHtml(type),
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}
