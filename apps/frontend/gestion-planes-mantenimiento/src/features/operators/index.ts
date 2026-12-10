import { CreateOperatorUseCase } from "./application/use-cases/CreateOperatorUseCase";
import { DeleteOperatorUseCase } from "./application/use-cases/DeleteOperatorUseCase";
import { GetOperatorsUseCase } from "./application/use-cases/GetOperatorsUseCase";
import { GetOperatorUseCase } from "./application/use-cases/GetOperatorUseCase";
import { UpdateOperatorUseCase } from "./application/use-cases/UpdateOperatorUseCase";
import { OperatorService } from "./infrastructure/services/OperatorService";

const operatorRepository = new OperatorService();

export const getOperators = new GetOperatorsUseCase(operatorRepository);
export const getOperator = new GetOperatorUseCase(operatorRepository);
export const createOperator = new CreateOperatorUseCase(operatorRepository);
export const updateOperator = new UpdateOperatorUseCase(operatorRepository);
export const deleteOperator = new DeleteOperatorUseCase(operatorRepository);
