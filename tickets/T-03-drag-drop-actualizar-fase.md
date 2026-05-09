# T-03 — Drag & drop para actualizar fase de candidato

## Historia de Usuario

Como reclutador que gestiona el avance de candidatos en un proceso de selección,
quiero arrastrar la tarjeta de un candidato a otra columna del Kanban para cambiar su fase,
para actualizar el estado del proceso de forma visual e inmediata sin necesidad de abrir formularios ni navegar a otras pantallas.

## Criterios de Aceptación (BDD)

**Escenario 1:** Movimiento exitoso de candidato a nueva fase
- **Dado que** el reclutador visualiza el Kanban con candidatos en sus columnas correspondientes
- **Cuando** arrastra la tarjeta de un candidato y la suelta en una columna diferente
- **Entonces** el sistema llama a `PUT /candidates/:id/stage` con el `applicationId` y el `currentInterviewStep` correspondiente al `id` de la nueva columna, la tarjeta permanece en la columna destino, y no se recarga la página completa

**Escenario 2:** Soltar tarjeta en la misma columna de origen
- **Dado que** el reclutador arrastra una tarjeta dentro del Kanban
- **Cuando** la suelta en la misma columna de la que la tomó
- **Entonces** la tarjeta regresa a su posición original sin llamar a la API ni modificar ningún estado

**Escenario 3:** Error en la actualización de fase (reversión optimista)
- **Dado que** el reclutador ha arrastrado una tarjeta a una nueva columna
- **Cuando** `PUT /candidates/:id/stage` responde con un error (red caída, HTTP 4xx/5xx)
- **Entonces** la tarjeta regresa automáticamente a su columna original, y el sistema muestra un mensaje de error ("No se pudo actualizar la fase del candidato. Intentá de nuevo.") sin afectar el resto del tablero

**Escenario 4:** Drag & drop en dispositivo táctil (móvil)
- **Dado que** el reclutador accede al Kanban desde un dispositivo móvil con columnas apiladas verticalmente
- **Cuando** intenta arrastrar una tarjeta con el dedo a otra columna
- **Entonces** la interacción de drag & drop funciona con eventos táctiles, o en su defecto se provee un mecanismo alternativo (ej: selector de fase en la tarjeta) que permita mover al candidato

## Estimación de Complejidad

**Talla:** M

**Justificación:** La implementación de drag & drop requiere integrar una librería especializada (ej: `@hello-pangea/dnd` o `dnd-kit`) compatible con React 18 y Bootstrap 5. La incertidumbre principal radica en la gestión del estado optimista con reversión en caso de error y en el soporte táctil en móvil, que varía según la librería elegida. Estimado entre 3 y 4 días.

| Talla | Criterio |
|-------|----------|
| S | Cambio acotado, bajo riesgo, sin dependencias externas, menos de 2 días |
| M | Complejidad moderada, alguna incertidumbre o dependencia, 2–5 días |
| L | Alta complejidad, múltiples dependencias o incertidumbre técnica, más de 5 días |

## Evaluación INVEST

| Criterio | Cumple | Observación |
|----------|--------|-------------|
| **I**ndependiente | ⚠️ | Depende de T-02 (Kanban renderizado con datos reales); no puede comenzarse hasta que las columnas y tarjetas estén implementadas |
| **N**egociable | ✅ | La librería de drag & drop y el mecanismo de fallback en móvil son decisiones técnicas flexibles; el flujo de mover candidatos y persistir el cambio está fijo |
| **V**aliosa | ✅ | Es la funcionalidad diferencial del Kanban: sin drag & drop el tablero es solo lectura y pierde su valor principal |
| **E**stimable | ✅ | El equipo conoce el endpoint y el flujo; la incertidumbre de la librería es acotada y evaluable en un spike corto si es necesario |
| **S**mall (pequeña) | ✅ | Estimado en 3-4 días; cabe en un sprint junto con T-01 y T-02 si se planifica en orden |
| **T**esteable | ✅ | Los escenarios BDD son verificables: se puede simular drag & drop con `fireEvent` de testing-library y mockear `PUT /candidates/:id/stage` |

**Resumen INVEST:** Ticket listo para sprint con dependencia secuencial sobre T-02. Se recomienda no iniciar T-03 hasta que T-02 esté integrado. Si el equipo no tiene experiencia con la librería de drag & drop elegida, se sugiere un spike de medio día antes de comprometer la estimación.

---

## Estado de implementación

**Estado:** ✅ Completado — 2026-05-09

### Archivos creados / modificados

| Archivo | Tipo | Cambio |
|---------|------|--------|
| `frontend/src/components/PositionDetail.tsx` | Modificado | Integración de `DragDropContext`, `Droppable` y `Draggable` de `@hello-pangea/dnd`; lógica de `onDragEnd` con actualización optimista y rollback |
| `frontend/src/services/positionService.js` | Modificado | Función `updateCandidateStage(candidateId, applicationId, interviewStepId)` con `PUT /candidates/:candidateId` |
| `frontend/package.json` | Modificado | Agregada dependencia `"@hello-pangea/dnd": "^18.0.1"` |

### Decisiones de implementación

- **Librería elegida:** `@hello-pangea/dnd` — fork activo de `react-beautiful-dnd`, compatible con React 18 y con soporte táctil nativo.
- **Endpoint real:** el endpoint del backend es `PUT /candidates/:candidateId` (no `/candidates/:id/stage` como figuraba en el spec); el cuerpo es `{ applicationId, currentInterviewStep }` donde `currentInterviewStep` es el `id` numérico del nuevo step.
- **Actualización optimista:** el estado se actualiza en el cliente antes de que responda la API. Si la API falla (`!response.ok` o error de red), se revierte `columns` al snapshot guardado antes del movimiento y se muestra un `Alert` dismissible.
- **Condición de no-op:** si `source.droppableId === destination.droppableId && source.index === destination.index`, o si `destination` es `null` (dropped fuera del board), se retorna sin llamar a la API.
- **Claves de Draggable:** `draggableId = String(candidate.applicationId)` — único por aplicación. `droppableId = String(step.id)` — único por columna.
- **Soporte táctil:** `@hello-pangea/dnd` soporta eventos táctiles de forma nativa en versiones modernas; no fue necesario implementar fallback alternativo.

### Flujo de `onDragEnd`

```
onDragEnd(result)
  ├── destination === null → return (no-op)
  ├── misma columna y posición → return (no-op)
  ├── Snapshot del estado actual (previousColumns)
  ├── Actualización optimista → setColumns(newColumns)
  └── PUT /candidates/:candidateId
        ├── OK → estado queda en newColumns
        └── Error → setColumns(previousColumns) + setStageError(mensaje)
```

### Tests implementados

**Archivo:** `frontend/src/__tests__/PositionDetail.test.tsx` — suite `T-03`

| Test | Escenario BDD | Resultado |
|------|---------------|-----------|
| No llama a la API si se suelta en la misma columna y posición | Escenario 2 | ✅ |
| No llama a la API si se suelta fuera de una columna | Escenario 2 | ✅ |
| Llama a `PUT /candidates/:id` con los datos correctos al mover | Escenario 1 | ✅ |
| Mueve la tarjeta optimistamente antes de que responda la API | Escenario 1 | ✅ |
| Revierte la tarjeta a su columna original si la API falla | Escenario 3 | ✅ |

**Estrategia de mock para DnD en tests:** se captura `onDragEnd` vía `global.__capturedOnDragEnd` dentro del mock de `@hello-pangea/dnd`, permitiendo invocar el handler directamente desde los tests sin necesidad de simular eventos de mouse/touch.

**Nota sobre Escenario 4 (táctil):** validado por diseño de la librería (`@hello-pangea/dnd` soporta touch events); no requiere test unitario adicional — se recomienda validación en dispositivo físico o Playwright mobile.
