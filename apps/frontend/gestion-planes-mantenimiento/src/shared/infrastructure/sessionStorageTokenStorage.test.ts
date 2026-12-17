import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionStorageTokenStorage, sessionStorageTokenStorage } from "./sessionStorageTokenStorage";

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("SessionStorageTokenStorage", () => {
  it("no tiene token inicialmente", () => {
    const storage = new SessionStorageTokenStorage();
    expect(storage.getAccessToken()).toBeNull();
  });

  it("guarda, recupera y limpia el token de sesión", () => {
    const storage = new SessionStorageTokenStorage();
    storage.storeAccessToken("token-abc");
    expect(storage.getAccessToken()).toBe("token-abc");
    expect(sessionStorage.getItem("mantenia.jwt.access")).toBe("token-abc");
    storage.clearTokens();
    expect(storage.getAccessToken()).toBeNull();
  });

  it("sobrescribe un token previo", () => {
    const storage = new SessionStorageTokenStorage();
    storage.storeAccessToken("uno");
    storage.storeAccessToken("dos");
    expect(storage.getAccessToken()).toBe("dos");
  });

  it("tolera errores de sessionStorage sin lanzar", () => {
    const storage = new SessionStorageTokenStorage();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("sin cuota");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => storage.storeAccessToken("x")).not.toThrow();
    expect(storage.getAccessToken()).toBeNull();
    expect(() => storage.clearTokens()).not.toThrow();
  });

  it("exporta una instancia compartida", () => {
    sessionStorageTokenStorage.storeAccessToken("compartido");
    expect(sessionStorageTokenStorage.getAccessToken()).toBe("compartido");
  });
});
