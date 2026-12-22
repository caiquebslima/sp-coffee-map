import type { Point } from "@/lib/meet";

/** The device's position; rejects when denied or unavailable. */
export function locate(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
}

export const NO_LOCATION = "Não deu para pegar sua localização. Libere o acesso e tente de novo.";
