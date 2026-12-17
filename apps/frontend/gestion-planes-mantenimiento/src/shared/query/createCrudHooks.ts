/**
 * Fábrica `createCrudHooks` que genera hooks de TanStack Query (`useList`, `useDetail`, `useCreate`, `useUpdate`, `useRemove`) con claves e invalidaciones consistentes para un dominio CRUD.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { invalidateKeys } from "./invalidateKeys";

/**
 * Configuración de `createCrudHooks`: claves de caché (`all`, `list`, `detail`), operaciones del caso de uso y claves adicionales a invalidar tras cada mutación.
 */
export interface CrudHooksConfig<
  TEntity,
  TCreateDto,
  TUpdateDto,
  TListArgs extends unknown[] = [],
> {
  keys: {
    /** Prefijo que invalida todas las variantes del dominio. */
    all: QueryKey;
    list: (...args: TListArgs) => QueryKey;
    detail: (id: string) => QueryKey;
  };
  list: (...args: TListArgs) => Promise<TEntity[]>;
  detail: (id: string) => Promise<TEntity>;
  create: (dto: TCreateDto) => Promise<TEntity>;
  update: (dto: TUpdateDto) => Promise<TEntity>;
  remove: (id: string) => Promise<void>;
  /** Claves adicionales que deben invalidarse tras cualquier mutación. */
  invalidate?: readonly QueryKey[];
  /** Permite que el hook de listado reciba un flag `enabled`. */
  listEnabled?: (...args: TListArgs) => boolean;
}

/**
 * Genera los hooks CRUD de un dominio (`list`, `detail`, `create`, `update`, `remove`)
 * con claves de caché e invalidaciones consistentes.
 */
export function createCrudHooks<
  TEntity,
  TCreateDto,
  TUpdateDto,
  TListArgs extends unknown[] = [],
>(config: CrudHooksConfig<TEntity, TCreateDto, TUpdateDto, TListArgs>) {
  const invalidateAll = (queryClient: QueryClient) =>
    invalidateKeys(queryClient, [
      config.keys.all,
      ...(config.invalidate ?? []),
    ]);

  const useList = (...args: TListArgs) =>
    useQuery({
      queryKey: config.keys.list(...args),
      queryFn: () => config.list(...args),
      ...(config.listEnabled ? { enabled: config.listEnabled(...args) } : {}),
    });

  const useDetail = (id: string | undefined) =>
    useQuery({
      queryKey: config.keys.detail(id ?? ""),
      queryFn: () => {
        if (!id) throw new Error("Identificador no disponible.");
        return config.detail(id);
      },
      enabled: Boolean(id),
    });

  const useCreate = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (dto: TCreateDto) => config.create(dto),
      onSuccess: () => invalidateAll(queryClient),
    });
  };

  const useUpdate = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (dto: TUpdateDto) => config.update(dto),
      onSuccess: () => invalidateAll(queryClient),
    });
  };

  const useRemove = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => config.remove(id),
      onSuccess: () => invalidateAll(queryClient),
    });
  };

  return { useList, useDetail, useCreate, useUpdate, useRemove } as const;
}
