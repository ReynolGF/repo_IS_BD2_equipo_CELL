import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { HttpClient } from "./httpClient";
import { ApiError } from "../errors/ApiError";
import { NetworkError } from "../errors/NetworkError";
import { SessionExpiredError } from "../errors/SessionExpiredError";
import type { TokenStorage } from "../ports/TokenStorage";

const server = setupServer();

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function makeStorage(token: string | null = "jwt-token"): TokenStorage {
  let current = token;
  return {
    getAccessToken: vi.fn(() => current),
    storeAccessToken: vi.fn((value: string) => {
      current = value;
    }),
    clearTokens: vi.fn(() => {
      current = null;
    }),
  };
}

describe("HttpClient", () => {
  it("adjunta Bearer token y credenciales cuando auth=true", async () => {
    let seenAuth: string | null = null;
    let seenMethod = "";
    server.use(
      http.get("http://localhost:8000/items", ({ request }) => {
        seenAuth = request.headers.get("authorization");
        seenMethod = request.method;
        return HttpResponse.json({ ok: true });
      }),
    );
    const storage = makeStorage("token-123");
    const client = new HttpClient({ tokenStorage: storage });
    const response = await client.get<{ ok: boolean }>("/items");
    expect(response.data).toEqual({ ok: true });
    expect(seenAuth).toBe("Bearer token-123");
    expect(seenMethod).toBe("GET");
    expect(storage.getAccessToken).toHaveBeenCalled();
  });

  it("no adjunta token cuando auth=false aunque haya token almacenado", async () => {
    let seenAuth: string | null = "pendiente";
    server.use(
      http.post("http://localhost:8000/login", async ({ request }) => {
        seenAuth = request.headers.get("authorization");
        const body = (await request.json()) as { email: string };
        return HttpResponse.json({ email: body.email });
      }),
    );
    const storage = makeStorage("token-123");
    const client = new HttpClient({ tokenStorage: storage });
    const response = await client.post<{ email: string }>(
      "/login",
      { email: "a@b.co" },
      false,
    );
    expect(response.data.email).toBe("a@b.co");
    expect(seenAuth).toBeNull();
  });

  it("soporta put, patch y delete con el cuerpo correcto", async () => {
    const seen: Array<{ method: string; body: unknown }> = [];
    server.use(
      http.put("http://localhost:8000/items/1", async ({ request }) => {
        seen.push({ method: "PUT", body: await request.json() });
        return HttpResponse.json({ ok: "put" });
      }),
      http.patch("http://localhost:8000/items/1", async ({ request }) => {
        seen.push({ method: "PATCH", body: await request.json() });
        return HttpResponse.json({ ok: "patch" });
      }),
      http.delete("http://localhost:8000/items/1", () => {
        seen.push({ method: "DELETE", body: undefined });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const client = new HttpClient({ tokenStorage: makeStorage() });
    await client.put("/items/1", { a: 1 });
    await client.patch("/items/1", { b: 2 });
    await client.delete("/items/1");
    expect(seen).toEqual([
      { method: "PUT", body: { a: 1 } },
      { method: "PATCH", body: { b: 2 } },
      { method: "DELETE", body: undefined },
    ]);
  });

  it("descarga blobs con getBlob", async () => {
    server.use(
      http.get("http://localhost:8000/pdf", () =>
        new HttpResponse("pdf-bytes", {
          headers: { "Content-Type": "application/pdf" },
        }),
      ),
    );
    const client = new HttpClient({ tokenStorage: makeStorage() });
    const response = await client.getBlob("/pdf");
    expect(response.data).toBeInstanceOf(Blob);
    expect(await response.data.text()).toBe("pdf-bytes");
  });

  it("ante 401 con auth limpia tokens, notifica y lanza SessionExpiredError", async () => {
    server.use(
      http.get("http://localhost:8000/privado", () =>
        HttpResponse.json({ detail: "Token vencido" }, { status: 401 }),
      ),
    );
    const storage = makeStorage();
    const onSessionExpired = vi.fn();
    const client = new HttpClient({
      tokenStorage: storage,
      onSessionExpired,
    });
    await expect(client.get("/privado")).rejects.toBeInstanceOf(
      SessionExpiredError,
    );
    expect(storage.clearTokens).toHaveBeenCalledOnce();
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it("ante 401 en ruta pública no limpia sesión ni lanza SessionExpiredError", async () => {
    server.use(
      http.post("http://localhost:8000/login", () =>
        HttpResponse.json({ detail: "Credenciales inválidas" }, { status: 401 }),
      ),
    );
    const storage = makeStorage();
    const onSessionExpired = vi.fn();
    const client = new HttpClient({
      tokenStorage: storage,
      onSessionExpired,
    });
    await expect(
      client.post("/login", { email: "a@b.co" }, false),
    ).rejects.toMatchObject({
      code: "API_ERROR",
      statusCode: 401,
      message: "Credenciales inválidas",
    });
    expect(storage.clearTokens).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("emite el evento global mantenia:session-expired por defecto", async () => {
    server.use(
      http.get("http://localhost:8000/privado", () =>
        HttpResponse.json({}, { status: 401 }),
      ),
    );
    const listener = vi.fn();
    window.addEventListener("mantenia:session-expired", listener);
    const client = new HttpClient({ tokenStorage: makeStorage() });
    await expect(client.get("/privado")).rejects.toBeInstanceOf(
      SessionExpiredError,
    );
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener("mantenia:session-expired", listener);
  });

  it("traduce errores de red a NetworkError", async () => {
    server.use(http.get("http://localhost:8000/red", () => HttpResponse.error()));
    const client = new HttpClient({ tokenStorage: makeStorage() });
    await expect(client.get("/red")).rejects.toBeInstanceOf(NetworkError);
  });

  it("extrae mensajes de error de los formatos conocidos del backend", async () => {
    const cases: Array<{ body: unknown; expected: string }> = [
      { body: { detail: "Detalle directo" }, expected: "Detalle directo" },
      {
        body: { detail: [{ msg: "Error de validación" }] },
        expected: "Error de validación",
      },
      { body: { detail: ["Primero", "Segundo"] }, expected: "Primero" },
      { body: { message: ["Mensaje lista"] }, expected: "Mensaje lista" },
      { body: { message: "Mensaje simple" }, expected: "Mensaje simple" },
      { body: { detail: "   ", message: "  " }, expected: "No fue posible completar la solicitud." },
      { body: "texto plano", expected: "No fue posible completar la solicitud." },
    ];
    const client = new HttpClient({ tokenStorage: makeStorage() });
    let index = 0;
    server.use(
      http.get("http://localhost:8000/error/:index", ({ params }) => {
        const current = cases[Number(params.index)];
        return HttpResponse.json(current?.body ?? null, { status: 400 });
      }),
    );
    for (const item of cases) {
      await expect(client.get(`/error/${index}`)).rejects.toMatchObject({
        code: "API_ERROR",
        statusCode: 400,
        message: item.expected,
        details: item.body,
      });
      index += 1;
    }
  });

  it("extrae el detalle cuando la respuesta de error es un Blob", async () => {
    server.use(
      http.get("http://localhost:8000/blob-error", () =>
        new HttpResponse(JSON.stringify({ detail: "PDF no disponible" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const client = new HttpClient({ tokenStorage: makeStorage() });
    const error = await client.getBlob("/blob-error").catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("PDF no disponible");
  });

  it("tolera un blob de error vacío o no JSON", async () => {
    server.use(
      http.get("http://localhost:8000/blob-vacio", () =>
        new HttpResponse("", { status: 400 }),
      ),
      http.get("http://localhost:8000/blob-json-malo", () =>
        new HttpResponse("{no-json", { status: 400 }),
      ),
    );
    const client = new HttpClient({ tokenStorage: makeStorage() });
    const empty = await client.getBlob("/blob-vacio").catch((caught) => caught);
    expect(empty.message).toBe("No fue posible completar la solicitud.");
    const malformed = await client
      .getBlob("/blob-json-malo")
      .catch((caught) => caught);
    expect(malformed.message).toBe("No fue posible completar la solicitud.");
  });

  it("traduce timeouts de Axios a TimeoutError", async () => {
    vi.resetModules();
    const axios = (await import("axios")).default;
    axios.defaults.timeout = 20;
    const { HttpClient: TimedClient } = await import("./httpClient");
    server.use(
      http.get(
        "http://localhost:8000/lento",
        async () => {
          await new Promise((resolve) => setTimeout(resolve, 80));
          return HttpResponse.json({});
        },
      ),
    );
    const client = new TimedClient({ tokenStorage: makeStorage() });
    const error = await client.get("/lento").catch((caught) => caught);
    expect(error).toMatchObject({ code: "TIMEOUT_ERROR", statusCode: 408 });
    axios.defaults.timeout = 0;
  });
});
