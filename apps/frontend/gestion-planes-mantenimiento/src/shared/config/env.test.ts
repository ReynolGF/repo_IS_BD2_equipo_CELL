import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadEnv() {
  vi.resetModules();
  return import("./env");
}

describe("env", () => {
  it("usa http://localhost:8000 cuando VITE_API_URL está ausente o vacía", async () => {
    vi.stubEnv("VITE_API_URL", "");
    const { env } = await loadEnv();
    expect(env.VITE_API_URL).toBe("http://localhost:8000");
  });

  it("recorta espacios y acepta URLs http y https", async () => {
    vi.stubEnv("VITE_API_URL", "  https://api.planta.example/base  ");
    const { env } = await loadEnv();
    expect(env.VITE_API_URL).toBe("https://api.planta.example/base");
  });

  it("rechaza URLs sin protocolo http(s)", async () => {
    vi.stubEnv("VITE_API_URL", "ftp://servidor");
    await expect(loadEnv()).rejects.toThrow(/Configuración del frontend inválida/);
  });

  it("rechaza texto que no es una URL", async () => {
    vi.stubEnv("VITE_API_URL", "no-es-url");
    await expect(loadEnv()).rejects.toThrow(/VITE_API_URL/);
  });
});
