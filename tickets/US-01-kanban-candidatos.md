# US-01 — Vista Kanban para gestión de candidatos por posición

## Historia de Usuario

Como reclutador responsable de una posición,
quiero visualizar y gestionar los candidatos en un tablero Kanban con las fases del proceso de contratación,
para hacer seguimiento del estado de cada candidato y actualizar su fase arrastrando su tarjeta, sin perder el contexto de la posición.

## Contexto adicional

La página "positions" ya existe y lista las posiciones con un botón "Ver proceso". Al hacer clic, el reclutador navega a `/position/:id`, donde se renderiza un Kanban dinámico cuyas columnas se construyen a partir de las fases reales del proceso (`GET /positions/:id/interviewFlow`). Los candidatos se cargan desde `GET /positions/:id/candidates` y las actualizaciones de fase se persisten via `PUT /candidates/:id/stage`. El diseño debe ser responsive: columnas en horizontal en desktop, apiladas verticalmente en móvil.

## Flujos identificados

- **Flujo 1 — Navegación:** clic en "Ver proceso" lleva a `/position/:id` con título de posición y flecha de retorno al listado
- **Flujo 2 — Visualización:** renderizado del Kanban con columnas por fase y tarjetas de candidatos (nombre completo + puntuación media)
- **Flujo 3 — Interacción:** drag & drop de tarjeta entre columnas dispara `PUT /candidates/:id/stage` y actualiza la UI; en caso de error, la tarjeta regresa a su columna original

## Desglose en tickets

| Ticket | Título | Talla |
|--------|--------|-------|
| [T-01](./T-01-navegacion-detalle-posicion.md) | Navegación a detalle de posición desde el listado | S |
| [T-02](./T-02-renderizado-kanban-candidatos.md) | Renderizado del tablero Kanban con candidatos | M |
| [T-03](./T-03-drag-drop-actualizar-fase.md) | Drag & drop para actualizar fase de candidato | M |

**Orden de implementación sugerido:** T-01 → T-02 → T-03

---

## Estado de implementación

**Estado:** ✅ Completado — 2026-05-09
**Tests:** 21 / 21 ✅ (`react-scripts test --watchAll=false`)

### Resumen de archivos del sprint

| Archivo | Operación | Ticket |
|---------|-----------|--------|
| `frontend/src/components/Positions.tsx` | Modificado | T-01 |
| `frontend/src/App.js` | Modificado | T-01 |
| `frontend/src/components/PositionDetail.tsx` | Creado | T-02 / T-03 |
| `frontend/src/services/positionService.js` | Creado | T-02 / T-03 |
| `frontend/src/__tests__/Positions.test.tsx` | Creado | T-01 |
| `frontend/src/__tests__/PositionDetail.test.tsx` | Creado | T-02 / T-03 |
| `frontend/src/setupTests.ts` | Creado | Infraestructura de tests |
| `frontend/package.json` | Modificado | Dependencia `@hello-pangea/dnd`, script `test` |

### Cobertura de tests por ticket

| Ticket | Tests | Estado |
|--------|-------|--------|
| T-01 — Navegación | 5 tests en `Positions.test.tsx` + 5 en `PositionDetail.test.tsx` | ✅ |
| T-02 — Kanban | 6 tests en `PositionDetail.test.tsx` | ✅ |
| T-03 — Drag & Drop | 5 tests en `PositionDetail.test.tsx` | ✅ |

### Decisión técnica global

El endpoint de actualización de fase del backend es `PUT /candidates/:candidateId` (no `PUT /candidates/:id/stage` como figuraba en el spec original). La firma del cuerpo coincide: `{ applicationId, currentInterviewStep }`. El campo `applicationId` e `id` (candidateId) son devueltos por `GET /positions/:id/candidates`.
