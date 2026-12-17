/**
 * Hook que calcula una sola vez el saludo según la hora y la fecha de hoy para el panel.
 */

import { useState } from "react";
import { formatDate } from "#/shared/utils/formatDate";

function greetingForHour(hour: number): string {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** Saludo y fecha de hoy calculados una vez al montar el panel. */
export function useDashboardGreeting() {
  const [now] = useState(() => new Date());
  return {
    greeting: greetingForHour(now.getHours()),
    todayLabel: formatDate(now),
  };
}
