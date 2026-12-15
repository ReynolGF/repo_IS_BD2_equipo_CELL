import { HttpClient } from "#/shared/http/httpClient";
import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import {
  ShiftMapper,
  isShiftId,
  type AssignedOperatorAPI,
  type OperatorUserAPI,
  type PageAPI,
  type ShiftId,
  type ShiftLineAPI,
  type ShiftOperatorRecord,
} from "../mappers/ShiftAPI";

const httpClient = new HttpClient();

interface MutableShiftOperator {
  id: string;
  name: string;
  shift: ShiftId;
  lineNames: string[];
}

/**
 * Obtiene los turnos a partir del atributo ``shift`` de los operarios.
 *
 * El backend no expone ``/shifts``: el turno vive en ``operator.shift``. Se consultan las líneas
 * y sus operarios (``GET /lines`` + ``GET /lines/{id}/operators``, válido para administrador y
 * jefe de planta) y, cuando el rol puede listar usuarios, se completa con
 * ``GET /users?occupation=operator``.
 */
export class ShiftService implements ShiftRepository {
  async getAllShifts(): Promise<Shift[]> {
    const { data: linesPage } = await httpClient.get<PageAPI<ShiftLineAPI>>(
      "/lines?limit=200",
    );

    const [lineOperators, adminOperators] = await Promise.all([
      Promise.all(
        linesPage.items.map(async (line) => {
          try {
            const { data } = await httpClient.get<AssignedOperatorAPI[]>(
              `/lines/${line.id_line}/operators`,
            );
            return data.map((operator) => ({
              operator,
              lineName: line.name,
            }));
          } catch {
            // Un rol sin permiso sobre operarios de línea no puede consultarlos.
            return [];
          }
        }),
      ),
      this.loadAdminOperators(),
    ]);

    const records = new Map<string, MutableShiftOperator>();
    const add = (
      id: number | string | null | undefined,
      name: string,
      shift: unknown,
      lineName?: string,
    ) => {
      const key = id == null ? "" : String(id);
      if (!key || !isShiftId(shift)) return;
      const current = records.get(key) ?? {
        id: key,
        name: name.trim() || `Operario #${key}`,
        shift,
        lineNames: [],
      };
      if (lineName && !current.lineNames.includes(lineName)) {
        current.lineNames.push(lineName);
      }
      records.set(key, current);
    };

    for (const { operator, lineName } of lineOperators.flat()) {
      add(operator.id_operator, operator.name, operator.shift, lineName);
    }
    for (const user of adminOperators) {
      add(user.id_operator, user.name, user.shift);
    }

    const source: ShiftOperatorRecord[] = [...records.values()];
    return ShiftMapper.fromRecords(source);
  }

  /** ``GET /users?occupation=operator`` solo está disponible para administradores. */
  private async loadAdminOperators(): Promise<OperatorUserAPI[]> {
    try {
      const { data } = await httpClient.get<PageAPI<OperatorUserAPI>>(
        "/users?occupation=operator&limit=200",
      );
      return data.items;
    } catch {
      return [];
    }
  }
}
