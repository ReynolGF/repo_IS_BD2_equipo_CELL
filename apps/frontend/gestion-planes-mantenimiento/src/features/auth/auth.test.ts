import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthService } from "./infrastructure/services/authService";
import { InvalidCredentialsError } from "./domain/errors/InvalidCredentialsError";
import { ApiError } from "#/shared/errors/ApiError";
import { NetworkError } from "#/shared/errors/NetworkError";
import { ValidationError } from "#/shared/errors/ValidationError";
import { loginMapper } from "./infrastructure/mappers/loginMapper";
import { createAuthUseCases } from "./application/authUseCases";
import { loginRequestSchema } from "./application/dto/LoginRequestDto";
import type { HttpClient } from "#/shared/http/httpClient";
import type { TokenStorage } from "#/shared/ports/TokenStorage";

const NOW = new Date("2026-06-15T10:00:00.000Z");

afterEach(() => {
  vi.useRealTimers();
});

const adminMe: import("./infrastructure/mappers/loginMapper").UserAPI = {
  id_user: 1,
  name: "Ana Admin",
  email: "ana@plantasur.demo",
  occupation: "administrator",
  is_active: true,
};

function makeHttp(overrides: {
  post?: ReturnType<typeof vi.fn>;
  get?: (url: string) => Promise<{ data: unknown }>;
}) {
  const post =
    overrides.post ??
    vi.fn(async () => ({
      data: {
        access_token: "jwt-123",
        token_type: "bearer",
        expires_in: 3600,
      },
    }));
  const get = vi.fn(async (url: string) => {
    if (overrides.get) return overrides.get(url);
    if (url === "/auth/me") return { data: adminMe };
    if (url.startsWith("/lines")) {
      return {
        data: {
          items: [{ id_line: 1 }, { id_line: 2 }, { id_line: 1 }],
          total: 2,
          limit: 200,
          offset: 0,
        },
      };
    }
    throw new Error(`URL inesperada: ${url}`);
  });
  return { post, get } as unknown as HttpClient & {
    post: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
  };
}

function makeStorage(): TokenStorage & {
  storeAccessToken: ReturnType<typeof vi.fn>;
  clearTokens: ReturnType<typeof vi.fn>;
  getAccessToken: ReturnType<typeof vi.fn>;
} {
  let token: string | null = null;
  return {
    storeAccessToken: vi.fn((value: string) => {
      token = value;
    }),
    clearTokens: vi.fn(() => {
      token = null;
    }),
    getAccessToken: vi.fn(() => token),
  };
}

describe("loginRequestSchema", () => {
  it("normaliza correo y espacios", () => {
    expect(
      loginRequestSchema.parse({
        email: "  Ana@Planta.COM ",
        password: "secreta123",
      }),
    ).toEqual({ email: "ana@planta.com", password: "secreta123" });
  });

  it("rechaza correo inválido, contraseña vacía o demasiado larga y campos extra", () => {
    expect(loginRequestSchema.safeParse({ email: "mal", password: "x" }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(
      loginRequestSchema.safeParse({ email: "a@b.co", password: "x".repeat(129) }).success,
    ).toBe(false);
    expect(
      loginRequestSchema.safeParse({
        email: "a@b.co",
        password: "x",
        extra: 1,
      }).success,
    ).toBe(false);
  });
});

describe("loginMapper", () => {
  it("mapea occupations a roles y conserva accesos opcionales", () => {
    const tech = loginMapper(
      {
        ...adminMe,
        id_user: 9,
        occupation: "technician",
        id_technician: 10,
      },
      {
        lineIds: ["1", "2"],
        generateLineIds: ["1"],
        validateLineIds: ["2"],
      },
    );
    expect(tech).toMatchObject({
      id: "9",
      role: "technician",
      lineIds: ["1", "2"],
      generateLineIds: ["1"],
      validateLineIds: ["2"],
      technicianId: "10",
    });
    expect(tech.operatorId).toBeUndefined();
  });

  it("mapea los cuatro roles y omite ids nulos", () => {
    expect(
      loginMapper({ ...adminMe, occupation: "administrator" }).role,
    ).toBe("admin");
    expect(loginMapper({ ...adminMe, occupation: "plant_manager" }).role).toBe(
      "boss",
    );
    expect(loginMapper({ ...adminMe, occupation: "technician" }).role).toBe(
      "technician",
    );
    expect(loginMapper({ ...adminMe, occupation: "operator" }).role).toBe(
      "operator",
    );
    const operator = loginMapper({
      ...adminMe,
      occupation: "operator",
      id_operator: 20,
      id_technician: null,
    });
    expect(operator.operatorId).toBe("20");
    expect(operator.technicianId).toBeUndefined();
  });
});

describe("createAuthUseCases", () => {
  it("delega login y logout en el repositorio", async () => {
    const repository = {
      login: vi.fn(async () => ({
        user: loginMapper(adminMe),
        issuedAt: NOW.toISOString(),
        expiresAt: NOW.toISOString(),
      })),
      logout: vi.fn(async () => {}),
    };
    const useCases = createAuthUseCases(repository);
    await useCases.login({ email: "ana@plantasur.demo", password: "secreta" });
    expect(repository.login).toHaveBeenCalledWith(
      "ana@plantasur.demo",
      "secreta",
    );
    await useCases.logout();
    expect(repository.logout).toHaveBeenCalledOnce();
  });
});

describe("AuthService", () => {
  it("inicia sesión de administrador: guarda token, consulta /me y líneas deduplicadas", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const http = makeHttp({});
    const storage = makeStorage();
    const service = new AuthService(http, storage);

    const session = await service.login("ana@plantasur.demo", "secreta");

    expect(http.post).toHaveBeenCalledWith(
      "/auth/login",
      { email: "ana@plantasur.demo", password: "secreta" },
      false,
    );
    expect(storage.storeAccessToken).toHaveBeenCalledWith("jwt-123");
    expect(http.get).toHaveBeenCalledWith("/auth/me");
    expect(http.get).toHaveBeenCalledWith("/lines?limit=200");
    expect(session.user).toMatchObject({
      id: "1",
      role: "admin",
      lineIds: ["1", "2"],
    });
    expect(session.issuedAt).toBe(NOW.toISOString());
    expect(session.expiresAt).toBe("2026-06-15T11:00:00.000Z");
  });

  it("carga autorizaciones por línea para técnicos", async () => {
    const http = makeHttp({
      get: async (url) => {
        if (url === "/auth/me") {
          return {
            data: {
              ...adminMe,
              occupation: "technician",
              id_technician: 10,
            },
          };
        }
        if (url === "/technicians/me/authorizations") {
          return {
            data: [
              { id_line: 1, can_generate: true, can_validate: false },
              { id_line: 2, can_generate: false, can_validate: true },
              { id_line: 1, can_generate: true, can_validate: false },
            ],
          };
        }
        throw new Error(`URL inesperada: ${url}`);
      },
    });
    const service = new AuthService(http, makeStorage());
    const session = await service.login("tec@plantasur.demo", "secreta");
    expect(session.user.role).toBe("technician");
    expect(session.user.lineIds).toEqual(["1", "2"]);
    expect(session.user.generateLineIds).toEqual(["1"]);
    expect(session.user.validateLineIds).toEqual(["2"]);
    expect(session.user.technicianId).toBe("10");
  });

  it("carga las líneas del operario desde /operators/me/lines", async () => {
    const http = makeHttp({
      get: async (url) => {
        if (url === "/auth/me") {
          return {
            data: {
              ...adminMe,
              occupation: "operator",
              id_operator: 20,
            },
          };
        }
        if (url === "/operators/me/lines") {
          return { data: [{ id_line: 3 }, { id_line: 3 }, { id_line: 4 }] };
        }
        throw new Error(`URL inesperada: ${url}`);
      },
    });
    const session = await new AuthService(http, makeStorage()).login(
      "op@plantasur.demo",
      "secreta",
    );
    expect(session.user.role).toBe("operator");
    expect(session.user.lineIds).toEqual(["3", "4"]);
    expect(session.user.operatorId).toBe("20");
  });

  it("tolera fallos al cargar líneas y autorizaciones devolviendo listas vacías", async () => {
    const http = makeHttp({
      get: async (url) => {
        if (url === "/auth/me") {
          return {
            data: { ...adminMe, occupation: "technician", id_technician: 10 },
          };
        }
        throw new NetworkError();
      },
    });
    const session = await new AuthService(http, makeStorage()).login(
      "tec@plantasur.demo",
      "secreta",
    );
    expect(session.user.lineIds).toEqual([]);
    expect(session.user.generateLineIds).toBeUndefined();
    expect(session.user.validateLineIds).toBeUndefined();
  });

  it("tolera respuestas inválidas de autorizaciones como acceso vacío", async () => {
    const http = makeHttp({
      get: async (url) => {
        if (url === "/auth/me") {
          return {
            data: { ...adminMe, occupation: "technician", id_technician: 10 },
          };
        }
        if (url === "/technicians/me/authorizations") {
          return { data: [{ id_line: "uno" }] };
        }
        throw new Error("no");
      },
    });
    const session = await new AuthService(http, makeStorage()).login(
      "tec@plantasur.demo",
      "secreta",
    );
    expect(session.user.lineIds).toEqual([]);
  });

  it("convierte un 401 del login en InvalidCredentialsError sin guardar token", async () => {
    const http = makeHttp({
      post: vi.fn(async () => {
        throw new ApiError(401, "Credenciales inválidas");
      }),
    });
    const storage = makeStorage();
    await expect(
      new AuthService(http, storage).login("ana@plantasur.demo", "mala"),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(storage.storeAccessToken).not.toHaveBeenCalled();
  });

  it("propaga errores no 401 del login tal cual", async () => {
    const http = makeHttp({
      post: vi.fn(async () => {
        throw new ApiError(500, "Servidor caído");
      }),
    });
    const service = new AuthService(http, makeStorage());
    await expect(service.login("ana@plantasur.demo", "x")).rejects.toMatchObject({
      code: "API_ERROR",
      statusCode: 500,
    });
  });

  it("valida la respuesta del login antes de guardar el token", async () => {
    const http = makeHttp({
      post: vi.fn(async () => ({ data: { access_token: "" } })),
    });
    const storage = makeStorage();
    await expect(
      new AuthService(http, storage).login("ana@plantasur.demo", "x"),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(storage.storeAccessToken).not.toHaveBeenCalled();
  });

  it("si falla /auth/me después del login limpia el token guardado", async () => {
    const http = makeHttp({
      get: async (url) => {
        if (url === "/auth/me") return { data: { id_user: "mal" } };
        throw new Error("no");
      },
    });
    const storage = makeStorage();
    await expect(
      new AuthService(http, storage).login("ana@plantasur.demo", "x"),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(storage.storeAccessToken).toHaveBeenCalledWith("jwt-123");
    expect(storage.clearTokens).toHaveBeenCalled();
  });

  it("logout limpia el token sin llamadas HTTP", async () => {
    const http = makeHttp({});
    const storage = makeStorage();
    storage.storeAccessToken("token");
    await new AuthService(http, storage).logout();
    expect(storage.clearTokens).toHaveBeenCalledOnce();
    expect(http.get).not.toHaveBeenCalled();
  });
});
