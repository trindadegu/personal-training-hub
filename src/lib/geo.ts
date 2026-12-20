// src/lib/geo.ts
import { fetchNearbyGymsFn } from "./geo.functions";

export interface GeoResult {
  lat: number;
  lng: number;
  accuracy: number;
}

export type LocationErrorKind = "denied" | "unavailable" | "timeout" | "unsupported" | "unknown";
export class LocationError extends Error {
  kind: LocationErrorKind;
  instructions: string[];
  constructor(kind: LocationErrorKind, message: string, instructions: string[]) {
    super(message);
    this.name = "LocationError";
    this.kind = kind;
    this.instructions = instructions;
  }
}

export function locationInstructions(): string[] {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/iPhone|iPad|iPod/.test(ua))
    return [
      "Abra Ajustes do iPhone → Privacidade e Segurança → Serviços de Localização e ative.",
      "Em Ajustes → Safari → Localização, escolha Permitir.",
      "Volte ao site e toque em Tentar novamente.",
    ];
  if (/Android/.test(ua))
    return [
      "Toque no cadeado/ícone de ajustes ao lado do endereço no Chrome.",
      "Abra Permissões → Localização e escolha Permitir.",
      "Confira também se a localização/GPS do Android está ligada e toque em Tentar novamente.",
    ];
  return [
    "Clique no cadeado/ícone de ajustes ao lado do endereço do site.",
    "Em Permissões do site, permita Localização.",
    "Recarregue se o navegador pedir e toque em Tentar novamente.",
  ];
}

export async function locationPermissionState(): Promise<PermissionState | "unknown"> {
  try {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return "unknown";
    return (await navigator.permissions.query({ name: "geolocation" })).state;
  } catch {
    return "unknown";
  }
}

export function requestLocation(): Promise<GeoResult> {
  // ... mantém o código original ...
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(
        new LocationError(
          "unsupported",
          "Este navegador não oferece localização.",
          locationInstructions(),
        ),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new LocationError(
              "denied",
              "A localização está bloqueada para este site. Sem ela não dá para confirmar que você está na academia.",
              locationInstructions(),
            ),
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new LocationError(
              "unavailable",
              "Não consegui encontrar sua posição agora. Ligue o GPS/localização do aparelho e tente perto de uma janela ou fora de área coberta.",
              locationInstructions(),
            ),
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new LocationError(
              "timeout",
              "A localização demorou demais para responder. Confira o GPS e tente novamente.",
              locationInstructions(),
            ),
          );
        } else {
          reject(
            new LocationError("unknown", "Erro ao obter localização.", locationInstructions()),
          );
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

export interface NearbyGym {
  id?: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
  radiusM?: number;
  source: "cadastrada" | "mapa";
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(2)} km`;
}

export async function fetchNearbyGyms(
  lat: number,
  lng: number,
  radiusM = 1500,
): Promise<NearbyGym[]> {
  // Agora chama a server function, que roda no servidor (sem CORS)
  const gyms = await fetchNearbyGymsFn({ data: { lat, lng, radiusM } });
  return (gyms as NearbyGym[]).map((gym) => ({ ...gym, source: gym.source ?? "mapa" }));
}
