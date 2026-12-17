/**
 * Clase base abstracta para servicios de infraestructura: expone `HttpClient` y helpers que validan la respuesta con Zod (`getValidated`, `postValidated`, `patchValidated`, `putValidated`, `getBlob`, `deleteRequest`).
 */

import type { AxiosResponse } from "axios";
import type { ZodType, z } from "zod";
import { validateSchema } from "#/shared/validations/validateSchema";
import type { HttpClient } from "./httpClient";

/**
 * Base para servicios de infraestructura: expone el `HttpClient` inyectado y
 * helpers que solicitan, validan la respuesta con Zod y la devuelven tipada.
 */
export abstract class BaseHttpService {
  protected readonly http: HttpClient;

  protected constructor(http: HttpClient) {
    this.http = http;
  }

  protected async getValidated<T extends ZodType>(
    url: string,
    schema: T,
    auth = true,
  ): Promise<z.output<T>> {
    const { data } = await this.http.get<unknown>(url, auth);
    return validateSchema(schema, data);
  }

  protected async postValidated<T extends ZodType>(
    url: string,
    body: unknown,
    schema: T,
    auth = true,
  ): Promise<z.output<T>> {
    const { data } = await this.http.post<unknown>(url, body, auth);
    return validateSchema(schema, data);
  }

  protected async patchValidated<T extends ZodType>(
    url: string,
    body: unknown,
    schema: T,
    auth = true,
  ): Promise<z.output<T>> {
    const { data } = await this.http.patch<unknown>(url, body, auth);
    return validateSchema(schema, data);
  }

  protected async putValidated<T extends ZodType>(
    url: string,
    body: unknown,
    schema: T,
    auth = true,
  ): Promise<z.output<T>> {
    const { data } = await this.http.put<unknown>(url, body, auth);
    return validateSchema(schema, data);
  }

  protected async getBlob(
    url: string,
    auth = true,
  ): Promise<AxiosResponse<Blob>> {
    return this.http.getBlob(url, auth);
  }

  protected async deleteRequest(url: string, auth = true): Promise<void> {
    await this.http.delete(url, auth);
  }
}
