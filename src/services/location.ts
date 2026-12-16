export interface LocationResolutionResult {
  geocoded: boolean;
  provider: "google_maps" | "manual_text_only";
  message: string;
  candidate: {
    pickup_address: string;
    area_label: string;
    latitude: number | null;
    longitude: number | null;
  };
}

export function deriveAreaLabel(address: string): string {
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 1];
  }
  return address.slice(0, 60);
}

export async function resolvePickupAddress(
  address: string
): Promise<LocationResolutionResult> {
  const serverKey = process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();

  if (!serverKey) {
    return {
      geocoded: false,
      provider: "manual_text_only",
      message:
        "Google Maps is not configured. Your entered location text is preserved below for manual confirmation — no real geocoding or map verification has occurred.",
      candidate: {
        pickup_address: address.trim(),
        area_label: deriveAreaLabel(address),
        latitude: null,
        longitude: null,
      },
    };
  }

  try {
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", address);
    url.searchParams.set("key", serverKey);

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      status: string;
      results?: Array<{
        formatted_address: string;
        geometry: { location: { lat: number; lng: number } };
      }>;
    };

    if (data.status === "OK" && data.results && data.results.length > 0) {
      const top = data.results[0];
      return {
        geocoded: true,
        provider: "google_maps",
        message: "Location resolved via Google Maps Geocoding. Please verify and confirm.",
        candidate: {
          pickup_address: top.formatted_address,
          area_label: deriveAreaLabel(top.formatted_address),
          latitude: top.geometry.location.lat,
          longitude: top.geometry.location.lng,
        },
      };
    }

    return {
      geocoded: false,
      provider: "manual_text_only",
      message:
        "Google Maps could not match an exact coordinate for this text. You can edit the address or confirm it as entered.",
      candidate: {
        pickup_address: address.trim(),
        area_label: deriveAreaLabel(address),
        latitude: null,
        longitude: null,
      },
    };
  } catch {
    return {
      geocoded: false,
      provider: "manual_text_only",
      message:
        "Google Maps geocoding is temporarily unavailable. Your entered address is preserved for manual confirmation.",
      candidate: {
        pickup_address: address.trim(),
        area_label: deriveAreaLabel(address),
        latitude: null,
        longitude: null,
      },
    };
  }
}
