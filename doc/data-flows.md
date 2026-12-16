# Flujos de datos

Diagramas de secuencia y de flujo de los procesos principales, construidos a partir del
código real (frontend y endpoints del backend).

## 1. Arranque de la aplicación y restauración de sesión

```mermaid
sequenceDiagram
    participant B as Navegador (index.html)
    participant M as main.tsx
    participant R as Router (routeTree.gen)
    participant GS as getActiveSession()
    participant L as AuthenticatedLayout
    participant S as AppShell

    B->>M: carga módulo
    M->>M: getRouter(); new QueryClient()
    M->>R: render QueryClientProvider > RouterProvider + ToastViewport
    R->>GS: navegación a ruta protegida → beforeLoad
    GS->>GS: lee sessionStore + token sessionStorage + expiresAt
    alt sesión/token inválidos o expirados
        GS-->>R: null (y limpia token/sesión si existían)
        R-->>B: redirect /login
    else válidos
        GS-->>R: Session
        R->>L: render AuthenticatedLayout
        L->>L: useMatches → permiso de la ruta más específica
        L->>S: AppShell > PermissionGate(permiso)
        S->>S: efectos: título, atajo "/", intervalo 60 s, evento 401
        S-->>B: página + consultas TanStack Query
    end
```

## 2. Login y carga de permisos por línea

```mermaid
flowchart TD
    A[Usuario envía LoginPage] --> B{validateForm loginRequestSchema}
    B -- inválido --> B1[Errores por campo]
    B -- válido --> C[useLogin → authUseCases.login → AuthService.login]
    C --> D[POST /auth/login auth=false]
    D -- 401 --> E[InvalidCredentialsError → mensaje genérico]
    D -- otra red/HTTP --> F[ApiError / NetworkError / TimeoutError]
    D -- 200 --> G[guardar access_token en sessionStorage]
    G --> H[GET /auth/me]
    H --> I{occupation}
    I -- technician --> J[GET /technicians/me/authorizations<br/>lineIds + generateLineIds + validateLineIds]
    I -- operator --> K[GET /operators/me/lines<br/>lineIds]
    I -- boss/admin --> L[GET /lines?limit=200<br/>lineIds]
    J --> M[Session: user + issuedAt + expiresAt]
    K --> M
    L --> M
    J -. error .-> N[lineIds: [] sin invalidar sesión]
    K -. error .-> N --> M
    L -. error .-> N --> M
    M --> O[useSessionStore.setSession → persist sessionStorage]
    O --> P[toast + navigate /]
    H -- error --> Q[clearTokens y propaga error]
```

## 3. Petición autenticada, error y 401 global

```mermaid
sequenceDiagram
    participant C as Componente/Hook
    participant UC as Caso de uso
    participant S as Servicio (BaseHttpService)
    participant HC as HttpClient
    participant API as FastAPI
    participant AS as AppShell

    C->>UC: invoca operación
    UC->>S: método del repositorio
    S->>HC: get/post/... (auth=true)
    HC->>HC: lee token de sessionStorage
    HC->>API: request + Authorization: Bearer
    alt 2xx
        API-->>HC: JSON
        HC-->>S: AxiosResponse
        S->>S: validateSchema(Zod) + mapper
        S-->>UC: modelo de dominio
        UC-->>C: datos → caché TanStack Query
    else 401
        API-->>HC: 401 {"detail": ...}
        HC->>HC: clearTokens(); onSessionExpired()
        HC-->>AS: evento window "mantenia:session-expired"
        AS->>AS: clearPrivateState() + toast
        AS-->>C: navigate(/login)
        HC-->>S: throw SessionExpiredError
        S-->>C: error de mutación/consulta
    else 4xx/5xx
        API-->>HC: {"detail": "..."}
        HC-->>S: throw ApiError(status, detail)
        S-->>C: getErrorMessage(error) en formulario/toast/ErrorState
    else sin red / timeout
        HC-->>S: NetworkError / TimeoutError
    end
```

## 4. Mutación CRUD típica (catálogos)

```mermaid
sequenceDiagram
    participant F as Formulario modal
    participant H as Hook mutación (createCrudHooks)
    participant UC as Caso de uso
    participant S as Servicio
    participant API as API
    participant QC as QueryClient
    participant T as toastStore

    F->>F: submit → validateForm(schema, valores)
    alt inválido
        F-->>F: setFieldErrors(errors)
    else válido
        F->>H: mutateAsync(dto)
        H->>UC: create/update/remove
        UC->>UC: validateSchema(schema, dto)
        UC->>S: método
        S->>API: HTTP (POST/PATCH/DELETE)
        API-->>S: 200/201 JSON o 204
        alt éxito
            S-->>UC: modelo (o void)
            UC-->>H: resultado
            H->>QC: invalida keys.all + claves adicionales
            H-->>F: éxito
            F->>T: push toast de éxito
            F->>F: onClose()
        else error
            API-->>S: 4xx {"detail": "..."}
            S-->>H: ApiError
            H-->>F: error
            F->>F: setFormError(getErrorMessage(error)); modal abierto
        end
    end
```

## 5. Flujo completo de un plan (generación → ejecución → reportes)

```mermaid
flowchart LR
    T[Técnico] -->|POST /plans/generate<br/>parámetros| G[Plan generado<br/>status: generated / borrador]
    G -->|Técnico con can_validate<br/>POST /plans/{id}/validate| V[Plan validado<br/>status: validated / pendiente-revision]
    V -->|Jefe<br/>POST /plans/{id}/review approve| AP[Plan aprobado<br/>status: approved / aprobado]
    V -->|Jefe<br/>request_new_plan + criterios| RJ[Plan rechazado<br/>rejected / rechazado]
    AP -->|Admin<br/>POST /plans/{id}/assignments| AS[Plan asignado a operario(s)<br/>UI: asignado; se puede reasignar en approved/in_execution]
    AS -->|Operario asignado<br/>POST /plans/{id}/interventions| IE[Plan en ejecución<br/>in_execution / en-ejecucion]
    IE -->|Operario asignado / jefe / admin<br/>POST /plans/{id}/complete| CO[Plan completado<br/>completed / completado]
    IE -->|Operario autor de la intervención<br/>POST /interventions/{id}/reinspections| RP[Reinspección pending / pendiente]
    RP -->|Técnico autorizado en la línea<br/>POST /reinspections/{id}/resolve| RA[Reinspección attended / atendida]
    IE --> CR[Consumo en panel, líneas,<br/>operarios, turnos y reportes]
    CO --> CR
    RA --> CR
```

## 6. Generación de plan (frontend)

```mermaid
sequenceDiagram
    actor U as Técnico
    participant M as GeneratePlanModal
    participant LH as useLines
    participant PH as useGeneratePlan
    participant S as PlanService
    participant API as API
    participant R as Router

    U->>M: abre "Generar plan" (PlansPage, permiso plans.generate)
    M->>LH: carga líneas visibles
    M->>M: filtra por user.generateLineIds ?? []
    M->>M: selecciona línea, criticidad, total, cobertura, porcentajes
    U->>M: submit
    M->>M: validateForm(generatePlanSchema, ...)<br/>suma redondeada 99-101, cobertura ≤ total
    M->>PH: mutateAsync(dto)
    PH->>S: generatePlan(dto)
    S->>API: POST /plans/generate
    alt 201
        API-->>S: PlanDetail
        S->>API: GET /plans/{id} + intervenciones + asignaciones
        API-->>S: detalle completo
        S-->>PH: Plan mapeado
        PH->>PH: setQueryData(detalle) + invalida plans/dashboard
        M->>R: onCreated(plan) → /plans/$planId
    else 422/409/403
        API-->>S: {"detail": "..."}
        S-->>M: ApiError mostrado en el modal
    end
```

## 7. Asignación de plan

```mermaid
sequenceDiagram
    actor A as Administrador
    participant D as PlanDetailPage
    participant M as AssignPlanModal
    participant OH as useOperators
    participant PH as useAssignPlan
    participant API as API

    A->>D: "Asignar operarios" (canPlanAction assign: aprobado, asignado o en-ejecucion + plans.assign)
    D->>M: abre modal
    M->>OH: carga operarios (métricas incluidas)
    M->>M: compatibles = isActive && operator.lineIds.includes(plan.lineId)<br/>los de otras líneas se muestran no disponibles
    A->>M: selecciona operarios y confirma
    M->>M: validateForm(assignPlanFormSchema)
    loop por cada operario seleccionado
        M->>PH: mutateAsync({planId, operatorId, assignmentDate: localDateString()})
        PH->>API: POST /plans/{id}/assignments {id_operator, assignment_date}
        API-->>PH: 201 AssignmentRead (o 409/422)
        PH->>PH: onSuccess: setQueryData(detalle) + invalida plans/dashboard
    end
    M-->>D: toast y cierre
```

## 8. Ejecución: intervención y reinspección (vista del operario)

```mermaid
sequenceDiagram
    actor O as Operario
    participant EP as ExecutionPage / ExecutionPlanList
    participant IF as InterventionForm
    participant PI as PlanInterventionsPanel
    participant IM as InterventionReinspectionModal
    participant H as Hooks de ejecución
    participant API as API

    EP->>H: useExecutionPlans(scope) → GET /operators/me/plans + detalle + intervenciones + /reinspections
    EP->>EP: selecciona plan (search.plan / primer no completado) y tarea (reducer)
    O->>IF: elige resultado y escribe notas
    IF->>IF: validateForm(recordInterventionSchema)
    IF->>H: useRecordIntervention.mutateAsync
    H->>API: POST /plans/{id}/interventions {id_task, result, observations}
    API-->>H: 201 InterventionRead (primera → plan in_execution)
    H->>H: invalida execution, plans, reports
    IF-->>EP: onRecorded → reducer avanza a la siguiente tarea pendiente
    EP->>H: refetch de plan/intervenciones
    O->>PI: "Solicitar reinspección" sobre una intervención propia
    PI->>IM: abre modal
    IM->>H: useSupportTechnicians(planId) → candidatos del detalle del plan
    O->>IM: motivo + técnico de apoyo opcional
    IM->>H: useRequestInterventionReinspection.mutateAsync
    H->>API: POST /interventions/{id}/reinspections {reason, id_additional_technician?}
    API-->>H: 201 ReinspectionRead (status pending)
    H->>H: invalida execution, reports
```

## 9. Cierre de plan y resolución de reinspección

```mermaid
flowchart TD
    A[Plan en ejecución] --> B{¿Quién cierra?}
    B -- Operario --> C[Botón "Cerrar plan" en ExecutionPage<br/>visible si canExecuteAction complete]
    B -- Jefe/Admin --> D[Acción "Cerrar plan" en ExecutionOverviewTable]
    C --> E[useCompletePlan → POST /plans/{id}/complete]
    D --> E
    E -- 200 --> F[Plan completed; invalida execution/plans/reports; toast]
    E -- 409/403 --> G[Toast de error con detail]

    H[Reinspección pending] --> I{¿Quién resuelve?}
    I -- Técnico --> J[ReinspectionsPage o ActiveReinspectionsPanel<br/>"Registrar resultado"]
    J --> K[ResolveReinspectionModal: confirmed / corrected / discarded]
    K --> L[useResolveReinspection → POST /reinspections/{id}/resolve]
    L -- 200 --> M[Status attended + manual_result; invalida execution/reports]
    L -- 409/403/422 --> N[Error mostrado en modal]
```

## 10. Sensores: monitoreo en vivo, simulación e ingesta

```mermaid
sequenceDiagram
    participant SP as SensorsPage / useReadingsWorkspace
    participant SIM as useSensorAutoSimulation
    participant LS as useLiveSensors
    participant SER as SensorService
    participant RS as SensorReadingService
    participant HS as liveHistoryStore
    participant API as FastAPI + MongoDB

    Note over SP,SIM: Simulación opt-in: por defecto enabled=false (no hay peticiones)
    U2[Usuario técnico/admin] ->> SP: pulsa "Simular lecturas"
    SP->>SIM: useSensorAutoSimulation(true) (solo si canManageSensors)
    loop cada 1000 ms mientras simulation=true
        SIM->>RS: ingestReadings(systemId, buildSimulatedReadings(systemId, now)) × todos los sistemas
        RS->>API: POST /equipment/{id}/readings {readings: [temp, vib, presión]}
        API-->>RS: {accepted, duplicates, rejected}
    end
    U2->>SP: pulsa "Detener simulación"
    SP->>SIM: useSensorAutoSimulation(false) → detiene el bucle

    Note over SP,API: Monitoreo en vivo (/sensors)
    loop cada 1000 ms mientras haya sistema enfocado
        SP->>LS: useLiveSensors({systemId, lineId})
        LS->>SER: getLive({systemId})
        SER->>API: GET /equipment/{id}/readings?limit=100
        API-->>SER: últimas lecturas
        SER-->>LS: LiveSensorSnapshot (última por tipo + estado + umbral)
        LS->>HS: record(filterKey, systemId, snapshot)
        HS-->>SP: últimos 60 puntos (useSyncExternalStore)
    end

    Note over SP,API: Lecturas y estado (/sensors/readings)
    Note over SP: El operario se redirige desde /sensors y solo ve estado operativo
    SP->>RS: listSystemReadings / stats / rejected / status (según filtros y permisos)
    RS->>API: GET /equipment/{id}/readings* | /status | /lines/{id}/equipment-status
    API-->>RS: DTOs validados → modelo (lineSystems usa todos los lineIds del equipo)
    SP->>RS: handleIngest (lote manual validado) → POST /equipment/{id}/readings
    SP->>RS: handleUpdateStatus → PUT /equipment/{id}/status + GET /status
    API-->>RS: SystemOperationalStatus (source cache/database)
```

## 11. Reportes: consulta y exportación PDF

```mermaid
sequenceDiagram
    actor U as Usuario (cualquier rol con reports.view)
    participant P as Página de reporte
    participant RP as useReportPage
    participant RH as Hook de consulta / useReportContext
    participant RS as ReportService
    participant RG as ReportGateway
    participant API as API

    U->>P: elige línea y periodo (30/90/365)
    P->>RP: render con config (kind, useReport, initialSort, buildPdfContext)
    RP->>RH: useReport(lineId, days) → filter { days, lineId?, lineIds? }
    Note over RH: useReportContext añade lineIds=user.lineIds para técnico/operario;<br/>admin/jefe no lo añaden (ven todas las líneas)
    RH->>RS: getXxx(filter)
    RS->>RG: resolveLines(lineId, filter.lineIds) → GET /lines?limit=200 (acota a líneas visibles)
    alt reporte 01
        RS->>RG: fetchReport("line-plans" por línea) + "lines-comparison"
    else reporte 05
        RS->>RG: fetchReport("lines-comparison") + loadPlanDetails (si el rol puede)
    else reporte 03
        RS->>RG: loadAllPlanSummaries (o loadOperatorPlanSummaries si falla) + loadPlanDetails → validations
    else reportes 02/04/06 con acceso a /plans (admin/jefe, técnico)
        RS->>RG: loadAllPlanSummaries / loadPlanDetails / loadPlanInterventions / assignments / reinspections / operators
        RG->>API: GET /plans, /plans/{id}, /interventions, /assignments, /reinspections, /lines/{id}/operators, /users?occupation=operator (solo admin)
    else respaldo para roles sin /plans (operario) o reporte 06 con filter.lineIds
        RS->>RG: fetchReport("top-tasks" | "operator-performance" | "criticality-performance" | "top-non-compliance" | "reinspection-vs-shift")
        RS->>RG: loadOperatorPlanSummaries → GET /operators/me/plans (si aplica)
    end
    RG->>API: GET /reports/{kind}?format=json&...
    API-->>RG: Report genérico validado con Zod
    RG-->>RS: datos validados con Zod
    RS->>RS: cálculo/agregación en infrastructure/reports/* (corte por días en cliente)
    RS-->>P: modelo de reporte
    U->>P: "Exportar PDF"
    P->>RP: handleExportPdf()
    RP->>RP: getPdfStrategy(kind).buildRequests(contexto con lineIds/rows/sort)
    RP->>RG: exportPdfs(requests) → getReportPdf por petición
    RG->>API: GET /reports/{kind}?format=pdf&...
    API-->>RG: Blob PDF + Content-Disposition
    RG-->>P: descarga de archivo(s) + toast
```

## 12. Invalidación de caché tras mutaciones (resumen)

```mermaid
flowchart LR
    subgraph Catálogos
        L[Líneas] -->|invalida| DL[dashboard]
        SY[Sistemas] -->|invalida| DL
        TA[Tareas] -->|invalida| DL & RP[reports]
        OP[Operarios] -->|invalida| SH[shifts] & EX[execution] & DL
        TE[Técnicos] -->|invalida| DL
    end
    subgraph Operación
        PL[Planes] -->|setQueryData detalle + invalida| PLK[plans] & DL
        EJ[Ejecución: intervención/cierre] -->|invalida| EXK[execution] & PLK & RP
        RI[Reinspecciones] -->|invalida| EXK & RP
        SEN[Ingesta sensores] -->|invalida| SR[sensor-readings] & SK[sensors] & SYK[systems]
        EST[Estado operativo] -->|invalida| SRK[status] & SYK & SK & DL
    end
```
