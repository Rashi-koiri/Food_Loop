import L from 'leaflet';

function makePinIcon({ bg, ring = '#FFFFFF', inner = '#8ABF69', label = '', selected = false }) {
  const size = selected ? 38 : 30;
  const shadow = selected
    ? '0 0 0 5px rgba(138, 191, 105, 0.45), 0 6px 16px rgba(16, 59, 43, 0.38)'
    : '0 4px 12px rgba(16, 59, 43, 0.30)';

  return L.divIcon({
    className: 'foodloop-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      background: ${bg};
      border: 2.5px solid ${ring};
      box-shadow: ${shadow};
      display: flex;
      align-items: center;
      justify-content: center;
    "><span style="
      transform: rotate(45deg);
      color: ${inner};
      font-size: ${selected ? 13 : 11}px;
      font-weight: 800;
      line-height: 1;
      font-family: Inter, sans-serif;
    ">${label}</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

export function getDonationIcon(status, selected = false) {
  const bg =
    status === 'available'
      ? '#164B35'
      : status === 'claimed' || status === 'pickup_scheduled'
        ? '#D97706'
        : status === 'picked_up'
          ? '#0284C7'
          : '#5A675E';

  return makePinIcon({
    bg,
    inner: '#FFFFFF',
    label: 'F',
    selected,
  });
}

export function getNgoIcon(selected = false) {
  return makePinIcon({
    bg: '#2E7650',
    ring: '#FAF9F3',
    inner: '#8ABF69',
    label: 'N',
    selected,
  });
}

export function getDonorIcon(selected = false) {
  return makePinIcon({
    bg: '#103B2B',
    ring: '#FFFFFF',
    inner: '#8ABF69',
    label: 'D',
    selected,
  });
}

export function getPickupIcon() {
  return makePinIcon({
    bg: '#164B35',
    ring: '#8ABF69',
    inner: '#FFFFFF',
    label: 'P',
    selected: true,
  });
}

export function getDestinationIcon() {
  return makePinIcon({
    bg: '#2E7650',
    ring: '#FFFFFF',
    inner: '#FAF9F3',
    label: '★',
    selected: true,
  });
}

export function getUserLocationIcon() {
  return L.divIcon({
    className: 'foodloop-marker',
    html: `<div style="
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.22);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export function getClusterIcon(count) {
  return L.divIcon({
    className: 'foodloop-marker',
    html: `<div style="
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #164B35;
      color: #FFFFFF;
      border: 3px solid #8ABF69;
      box-shadow: 0 6px 16px rgba(16, 59, 43, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 800;
      font-family: Manrope, Inter, sans-serif;
    ">${count}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}
