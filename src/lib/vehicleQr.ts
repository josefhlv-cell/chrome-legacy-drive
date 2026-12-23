// QR destinations are independent of preview URLs and saved layout contents.
export const VEHICLE_QR_SITE_URL = "https://chrysler-cz.lovable.app";
export function vehicleQrUrl(vehicleId: string) {
  return `${VEHICLE_QR_SITE_URL}/vozidla/${encodeURIComponent(vehicleId)}`;
}
