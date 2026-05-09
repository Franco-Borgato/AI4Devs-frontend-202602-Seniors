# T-02 — Renderizado del tablero Kanban con candidatos

## Historia de Usuario

Como reclutador que necesita ver el estado de todos los candidatos de una posición,
quiero visualizar un tablero Kanban con una columna por cada fase del proceso y las tarjetas de cada candidato ubicadas en su fase actual,
para tener una visión completa y clara del pipeline de selección de un vistazo.

## Criterios de Aceptación (BDD)

**Escenario 1:** Renderizado completo del Kanban con datos reales
- **Dado que** el reclutador está en `/position/:id` y ambos endpoints responden correctamente
- **Cuando** la página termina de cargar
- **Entonces** se renderizan tantas columnas como `interviewSteps` devuelva `GET /positions/:id/interviewFlow`, cada columna muestra su nombre de fase, y cada candidato de `GET /positions/:id/candidates` aparece en la columna que coincide con su `currentInterviewStep`, mostrando su `fullName` y su `averageScore`

**Escenario 2:** Candidato sin puntuación asignada
- **Dado que** un candidato tiene `averageScore` igual a `0` o `null`
- **Cuando** su tarjeta se renderiza en el Kanban
- **Entonces** la tarjeta muestra el nombre completo y un indicador visual de "Sin puntuación" en lugar del valor numérico, sin romper el layout

**Escenario 3:** Visualización responsive en dispositivo móvil
- **Dado que** el reclutador accede a `/position/:id` desde un viewport menor a 768px
- **Cuando** la página carga
- **Entonces** las columnas del Kanban se apilan verticalmente ocupando el ancho completo de la pantalla, manteniendo la legibilidad de las tarjetas

**Escenario 4:** Error al cargar candidatos
- **Dado que** `GET /positions/:id/candidates` falla con un error de red o HTTP 5xx
- **Cuando** la página intenta renderizar el Kanban
- **Entonces** el sistema muestra un mensaje de error dentro del área del tablero ("No se pudieron cargar los candidatos. Intentá de nuevo.") sin ocultar el encabezado con el título y la flecha de retorno

## Estimación de Complejidad

**Talla:** M

**Justificación:** Requiere consumir dos endpoints en paralelo, construir dinámicamente las columnas del Kanban según los datos de la API, manejar el estado de carga y error, y garantizar un layout responsive con Bootstrap 5. La incertidumbre radica en el manejo correcto de la sincronización entre `interviewSteps` y `currentInterviewStep` de los candidatos, y en ajustar el CSS para el comportamiento móvil. Estimado entre 2 y 3 días.

| Talla | Criterio |
|-------|----------|
| S | Cambio acotado, bajo riesgo, sin dependencias externas, menos de 2 días |
| M | Complejidad moderada, alguna incertidumbre o dependencia, 2–5 días |
| L | Alta complejidad, múltiples dependencias o incertidumbre técnica, más de 5 días |

## Evaluación INVEST

| Criterio | Cumple | Observación |
|----------|--------|-------------|
| **I**ndependiente | ⚠️ | Requiere que T-01 esté completo (ruta y estructura de página existentes); dentro del sprint puede comenzarse en paralelo si la ruta ya está creada |
| **N**egociable | ✅ | El diseño visual de las tarjetas y columnas es flexible; los datos a mostrar (nombre y score) están fijos por el requerimiento |
| **V**aliosa | ✅ | Sin el Kanban renderizado el reclutador no tiene visibilidad del pipeline; es el núcleo de la funcionalidad |
| **E**stimable | ✅ | Fetch de dos endpoints, mapeo de datos y CSS responsive son técnicas conocidas por el equipo con React + Bootstrap |
| **S**mall (pequeña) | ✅ | Estimado en 2-3 días; cabe dentro de un sprint estándar |
| **T**esteable | ✅ | Los escenarios BDD son verificables con react-testing-library, mocks de fetch y snapshot/resize tests |

**Resumen INVEST:** Ticket listo para sprint con observación de dependencia leve sobre T-01. Si T-01 se completa en los primeros días del sprint, T-02 puede avanzar sin bloqueos. Se recomienda iniciar T-01 al comienzo del sprint para liberar T-02 lo antes posible.

---

## Estado de implementación

**Estado:** ✅ Completado — 2026-05-09

### Archivos creados / modificados

| Archivo | Tipo | Cambio |
|---------|------|--------|
| `frontend/src/components/PositionDetail.tsx` | Creado | Componente principal del Kanban; consume los dos endpoints, construye columnas dinámicas, maneja estados de carga y error |
| `frontend/src/services/positionService.js` | Creado | Capa de servicio con tres funciones: `getInterviewFlow`, `getCandidates`, `updateCandidateStage`; usa `fetch` nativo hacia `http://localhost:3010` |

### Decisiones de implementación

- **Carga en paralelo:** `Promise.all([getInterviewFlow, getCandidates])` para minimizar tiempo de espera inicial.
- **Ordenado de columnas:** `interviewSteps` se ordena por `orderIndex` antes de construir las columnas; el backend puede no devolver los steps ordenados (como ocurre en el ejemplo del requerimiento donde dos steps tienen `orderIndex: 2`).
- **Matching candidato ↔ columna:** se usa coincidencia por nombre de step (`currentInterviewStep === step.name`) ya que el endpoint `GET /positions/:id/candidates` devuelve el nombre del step como string, no su id.
- **Responsive:** layout `flex-column flex-md-row` de Bootstrap — columnas apiladas verticalmente en mobile (< 768 px) y en horizontal en desktop.
- **Score cero:** `averageScore > 0` como condición para mostrar el valor numérico; 0 y null muestran "Sin puntuación".
- **Estado de error:** error único para ambos endpoints; la flecha de retorno permanece visible en el estado de error.

### Interfaces TypeScript definidas en `PositionDetail.tsx`

```typescript
interface InterviewStep { id, name, orderIndex, interviewFlowId, interviewTypeId }
interface Candidate     { id, applicationId, fullName, currentInterviewStep, averageScore }
interface Column        { step: InterviewStep, candidates: Candidate[] }
```

### Tests implementados

**Archivo:** `frontend/src/__tests__/PositionDetail.test.tsx` — suite `T-02`

| Test | Escenario BDD | Resultado |
|------|---------------|-----------|
| Renderiza una columna por cada fase del proceso | Escenario 1 | ✅ |
| Ubica a cada candidato en su columna correcta (`within`) | Escenario 1 | ✅ |
| Muestra la puntuación media de cada candidato | Escenario 1 | ✅ |
| Muestra "Sin puntuación" cuando el score es 0 | Escenario 2 | ✅ |
| Muestra error en el tablero si falla la carga | Escenario 4 | ✅ |
| Ordena las columnas por `orderIndex` | Escenario 1 | ✅ |

**Nota sobre Escenario 3 (responsive):** el layout responsive se implementó con clases Bootstrap (`flex-column flex-md-row`); la cobertura de viewport en jsdom requeriría resize events que están fuera del alcance de los tests unitarios — se recomienda validación manual o test E2E.
