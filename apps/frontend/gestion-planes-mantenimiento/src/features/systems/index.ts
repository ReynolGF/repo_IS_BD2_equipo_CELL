import { CreateSystemUseCase } from "./application/use-cases/CreateSystemUseCase";
import { DeleteSystemUseCase } from "./application/use-cases/DeleteSystemUseCase";
import { GetSystemsUseCase } from "./application/use-cases/GetSystemsUseCase";
import { GetSystemUseCase } from "./application/use-cases/GetSystemUseCase";
import { UpdateSystemUseCase } from "./application/use-cases/UpdateSystemUseCase";
import { SystemService } from "./infrastructure/services/SystemService";

const systemRepository = new SystemService();

export const getSystems = new GetSystemsUseCase(systemRepository);
export const getSystem = new GetSystemUseCase(systemRepository);
export const createSystem = new CreateSystemUseCase(systemRepository);
export const updateSystem = new UpdateSystemUseCase(systemRepository);
export const deleteSystem = new DeleteSystemUseCase(systemRepository);
