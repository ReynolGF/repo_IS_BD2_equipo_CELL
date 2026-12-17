/**
 * Sincronización de caché entre pestañas del mismo navegador mediante `BroadcastChannel`.
 *
 * Cada pestaña tiene su propio `QueryClient` y su propia sesión (`sessionStorage`), así que una
 * mutación en una pestaña no invalida las consultas de las demás. Tras una mutación se emite la
 * lista de familias de claves afectadas (nunca datos) y cada pestaña receptora invalida esas
 * claves en su propio `QueryClient`; la petición de refetch sale con el token de esa pestaña.
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** Nombre del canal compartido por todas las pestañas del mismo origen. */
export const QUERY_SYNC_CHANNEL = "cell-query-sync";

interface QueryInvalidationMessage {
  type: "invalidate";
  keys: QueryKey[];
}

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (channel === null) {
    try {
      channel = new BroadcastChannel(QUERY_SYNC_CHANNEL);
      // En Node/Vitest el canal no debe impedir que el proceso de pruebas termine.
      (channel as unknown as { unref?: () => void }).unref?.();
    } catch {
      channel = null;
    }
  }
  return channel;
}

function isInvalidationMessage(data: unknown): data is QueryInvalidationMessage {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: unknown }).type === "invalidate" &&
    Array.isArray((data as { keys?: unknown }).keys)
  );
}

/**
 * Emite al resto de pestañas las familias de claves que deben invalidarse.
 *
 * Si `BroadcastChannel` no existe (por ejemplo en jsdom) no hace nada: la invalidación local ya
 * se aplicó y la mutación no debe fallar por el canal.
 */
export function broadcastInvalidation(keys: readonly QueryKey[]): void {
  const bus = getChannel();
  if (!bus || keys.length === 0) return;
  try {
    bus.postMessage({
      type: "invalidate",
      keys: keys.map((key) => [...key]),
    } satisfies QueryInvalidationMessage);
  } catch {
    // Un fallo del canal no debe interrumpir la mutación que ya tuvo éxito.
  }
}

/**
 * Escucha las invalidaciones emitidas por otras pestañas y las aplica en `client`.
 *
 * No reemite el mensaje, por lo que no hay bucles entre pestañas.
 *
 * @returns Función para dejar de escuchar.
 */
export function listenForCrossTabInvalidation(client: QueryClient): () => void {
  const bus = getChannel();
  if (!bus) return () => undefined;
  const handleMessage = (event: MessageEvent<unknown>) => {
    if (!isInvalidationMessage(event.data)) return;
    for (const queryKey of event.data.keys) {
      void client.invalidateQueries({ queryKey });
    }
  };
  bus.addEventListener("message", handleMessage);
  return () => bus.removeEventListener("message", handleMessage);
}
