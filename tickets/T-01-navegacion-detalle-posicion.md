# T-01 — Navegación a detalle de posición desde el listado

## Historia de Usuario

Como reclutador que revisa posiciones abiertas,
quiero hacer clic en "Ver proceso" en una tarjeta del listado y llegar a la página de detalle de esa posición,
para acceder al Kanban de candidatos sin perder la referencia de qué posición estoy gestionando.

## Criterios de Aceptación (BDD)

**Escenario 1:** Navegación exitosa al detalle de posición
- **Dado que** el reclutador está en la página `/positions` y visualiza al menos una tarjeta de posición
- **Cuando** hace clic en el botón "Ver proceso" de cualquier tarjeta
- **Entonces** el sistema navega a `/position/:id` donde `:id` corresponde al id de la posición seleccionada, y la página muestra el título de la posición en la parte superior obtenido desde `GET /positions/:id/interviewFlow`

**Escenario 2:** Retorno al listado mediante la flecha
- **Dado que** el reclutador está en la página `/position/:id`
- **Cuando** hace clic en la flecha de retorno ubicada a la izquierda del título
- **Entonces** el sistema navega de vuelta a `/positions` sin perder los filtros activos previamente aplicados

**Escenario 3:** Error al obtener el nombre de la posición
- **Dado que** el reclutador navega a `/position/:id` y el endpoint `GET /positions/:id/interviewFlow` falla
- **Cuando** la página intenta renderizarse
- **Entonces** el sistema muestra un mensaje de error amigable ("No se pudo cargar la posición") y la flecha de retorno sigue siendo funcional

## Estimación de Complejidad

**Talla:** S

**Justificación:** Requiere configurar una nueva ruta en react-router-dom v6, conectar el botón "Ver proceso" existente, una llamada a la API para obtener `positionName`, y renderizar el encabezado con título y flecha. No hay lógica de negocio compleja ni dependencias de otros equipos. Estimado en menos de 2 días.

| Talla | Criterio |
|-------|----------|
| S | Cambio acotado, bajo riesgo, sin dependencias externas, menos de 2 días |
| M | Complejidad moderada, alguna incertidumbre o dependencia, 2–5 días |
| L | Alta complejidad, múltiples dependencias o incertidumbre técnica, más de 5 días |

## Evaluación INVEST

| Criterio | Cumple | Observación |
|----------|--------|-------------|
| **I**ndependiente | ✅ | No depende de ningún otro ticket; la ruta y la llamada a la API son autocontenidas |
| **N**egociable | ✅ | La implementación del header (componente, estilos) es flexible; el qué (navegar y mostrar título) está fijo |
| **V**aliosa | ✅ | Sin esta pieza el reclutador no puede acceder al Kanban; es el punto de entrada del flujo completo |
| **E**stimable | ✅ | Routing en react-router-dom v6 y fetch simple; el equipo puede estimar con confianza |
| **S**mall (pequeña) | ✅ | Cabe holgadamente en un sprint; estimado en menos de 2 días |
| **T**esteable | ✅ | Los escenarios BDD son objetivos y verificables con react-testing-library y mocks de la API |

**Resumen INVEST:** Ticket listo para sprint. Todos los criterios se cumplen sin restricciones. Puede comenzarse de inmediato sin bloqueos externos.

---

## Estado de implementación

**Estado:** ✅ Completado — 2026-05-09

### Archivos modificados

| Archivo | Tipo | Cambio |
|---------|------|--------|
| `frontend/src/components/Positions.tsx` | Modificado | Agregado campo `id: number` al tipo `Position` y a los 3 registros mock; importado `useNavigate`; botón "Ver proceso" llama a `navigate('/position/${position.id}')` |
| `frontend/src/App.js` | Modificado | Agregada ruta `<Route path="/position/:id" element={<PositionDetail />} />` e importación del nuevo componente |

### Decisiones de implementación

- Se usó `useNavigate` de `react-router-dom v6` (ya instalado) para la navegación programática en lugar de `<Link>` para mantener consistencia con el patrón del botón Bootstrap existente.
- El título de la posición se obtiene dentro de `PositionDetail` (T-02) al cargar, no en `Positions`; esto evita llamadas API extras desde el listado.
- La flecha de retorno usa `ArrowLeft` de `react-bootstrap-icons` (ya disponible en el proyecto).

### Tests implementados

**Archivo:** `frontend/src/__tests__/Positions.test.tsx`

| Test | Escenario BDD | Resultado |
|------|---------------|-----------|
| Renderiza listado con título | — | ✅ |
| Muestra tarjetas con datos de posiciones | — | ✅ |
| Botón "Ver proceso" navega a `/position/1` | Escenario 1 | ✅ |
| Cada posición navega con su id correcto (2, 3) | Escenario 1 | ✅ |
| Renderiza los filtros de búsqueda | — | ✅ |

**Cobertura BDD:** Escenario 1 cubierto. Escenarios 2 y 3 cubiertos en `PositionDetail.test.tsx` (comportamiento de retorno y error pertenecen al componente destino).
