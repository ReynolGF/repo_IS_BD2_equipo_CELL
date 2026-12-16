import { describe, expect, it, vi } from "vitest";
import type { AxiosResponse } from "axios";
import { z } from "zod";
import { BaseHttpService } from "./BaseHttpService";
import type { HttpClient } from "./httpClient";
import { ValidationError } from "../errors/ValidationError";

class TestService extends BaseHttpService {
  constructor(http: HttpClient) {
    super(http);
  }
  getItem(url: string, auth = true) {
    return this.getValidated(url, z.object({ id: z.number() }), auth);
  }
  postItem(url: string, body: unknown, auth = true) {
    return this.postValidated(url, body, z.object({ ok: z.boolean() }), auth);
  }
  patchItem(url: string, body: unknown, auth = true) {
    return this.patchValidated(url, body, z.object({ ok: z.boolean() }), auth);
  }
  putItem(url: string, body: unknown, auth = true) {
    return this.putValidated(url, body, z.object({ ok: z.boolean() }), auth);
  }
  blob(url: string, auth = true) {
    return this.getBlob(url, auth);
  }
  remove(url: string, auth = true) {
    return this.deleteRequest(url, auth);
  }
}

function fakeHttp() {
  const response = (data: unknown): AxiosResponse =>
    ({ data, status: 200, statusText: "OK", headers: {}, config: {} }) as AxiosResponse;
  return {
    get: vi.fn(async (url: string, _auth?: boolean) => {
      if (url === "/invalid") return response({ id: "no-number" });
      return response({ id: 1 });
    }),
    post: vi.fn(async () => response({ ok: true })),
    patch: vi.fn(async () => response({ ok: true })),
    put: vi.fn(async () => response({ ok: true })),
    delete: vi.fn(async () => response(undefined)),
    getBlob: vi.fn(async () => response(new Blob(["x"]))),
  };
}

describe("BaseHttpService", () => {
  it("getValidated valida la respuesta y propaga el flag auth", async () => {
    const http = fakeHttp();
    const service = new TestService(http as unknown as HttpClient);
    await expect(service.getItem("/item", false)).resolves.toEqual({ id: 1 });
    expect(http.get).toHaveBeenCalledWith("/item", false);
  });

  it("postValidated, patchValidated y putValidated envían cuerpo y validan", async () => {
    const http = fakeHttp();
    const service = new TestService(http as unknown as HttpClient);
    await expect(service.postItem("/a", { x: 1 })).resolves.toEqual({ ok: true });
    await expect(service.patchItem("/b", { x: 2 }, false)).resolves.toEqual({ ok: true });
    await expect(service.putItem("/c", { x: 3 })).resolves.toEqual({ ok: true });
    expect(http.post).toHaveBeenCalledWith("/a", { x: 1 }, true);
    expect(http.patch).toHaveBeenCalledWith("/b", { x: 2 }, false);
    expect(http.put).toHaveBeenCalledWith("/c", { x: 3 }, true);
  });

  it("lanza ValidationError cuando la respuesta no cumple el esquema", async () => {
    const http = fakeHttp();
    const service = new TestService(http as unknown as HttpClient);
    await expect(service.getItem("/invalid")).rejects.toBeInstanceOf(ValidationError);
  });

  it("getBlob y deleteRequest delegan en el cliente", async () => {
    const http = fakeHttp();
    const service = new TestService(http as unknown as HttpClient);
    await expect(service.blob("/pdf", false)).resolves.toBeInstanceOf(Object);
    expect(http.getBlob).toHaveBeenCalledWith("/pdf", false);
    await service.remove("/item");
    expect(http.delete).toHaveBeenCalledWith("/item", true);
  });
});
