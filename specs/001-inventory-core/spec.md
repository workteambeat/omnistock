# Feature Specification: Inventario global para cualquier empresa (MVP)

**Feature Branch**: `001-inventory-core`
**Created**: 2026-11-29
**Status**: Draft
**Input**: PLAN_MAESTRO.md Sección 9.2, acotada a hitos M0-M6.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configurar la organización y el primer producto (Priority: P1)
Una empresa nueva se registra, elige moneda, zona horaria, idioma y tipo de negocio, invita a sus usuarios y crea su primer producto con SKU, nombre, categoría, unidad y precios.
**Why this priority**: sin este paso ningún otro flujo tiene contexto ni datos sobre los que operar.
**Independent Test**: registrar una organización, iniciar sesión con el propietario y crear un producto; verificar que aparece en el catálogo con sus datos.
**Acceptance Scenarios**:
1. **Given** una empresa sin cuenta, **When** completa el registro con nombre, moneda, zona horaria, idioma y tipo de negocio, **Then** queda creada con el propietario asignado.
2. **Given** un propietario autenticado, **When** crea un producto con SKU único, **Then** el producto queda activo y visible en el catálogo.
3. **Given** un SKU ya existente en la organización, **When** se intenta crear otro igual, **Then** se rechaza con un mensaje claro.

### User Story 2 - Registrar existencias y consultar el kardex (Priority: P1)
El gerente de almacén da entradas y salidas de productos, consulta el historial inmutable de movimientos y ve el stock disponible y reservado por almacén, ubicación, lote y serie.
**Why this priority**: es el corazón del sistema; el stock mostrado debe coincidir siempre con la suma de movimientos.
**Independent Test**: crear producto y almacén, registrar una entrada y una salida, verificar stock resultante y que el kardex contenga ambos movimientos.
**Acceptance Scenarios**:
1. **Given** un producto con stock cero, **When** se registra una entrada de 10 unidades, **Then** el stock disponible es 10 y el kardex muestra la entrada.
2. **Given** un producto con 10 unidades, **When** se registra una salida de 4, **Then** el stock disponible es 6 y el kardex muestra la salida.
3. **Given** una salida mayor al stock disponible y la organización no permite stock negativo, **When** se intenta registrar, **Then** se rechaza sin crear movimiento ni modificar stock.
4. **Given** dos movimientos registrados, **When** se edita o elimina uno, **Then** la operación no es posible: el kardex es inmutable; se corrige con un ajuste.

### User Story 3 - Transferir entre almacenes (Priority: P2)
El gerente crea una transferencia, la envía en tránsito y la recibe parcial o totalmente; cada cambio genera movimientos coherentes en ambos almacenes.
**Why this priority**: las empresas con varias sucursales necesitan mover existencias sin perder trazabilidad.
**Independent Test**: crear dos almacenes con stock, transferir 5 unidades, recibir 3 y verificar stock en origen y destino más los movimientos generados.
**Acceptance Scenarios**:
1. **Given** una transferencia en borrador, **When** se envía, **Then** pasa a en tránsito y descuenta el stock de origen.
2. **Given** una transferencia en tránsito, **When** se recibe parcialmente, **Then** el destino acredita solo lo recibido y queda pendiente el resto.
3. **Given** una transferencia con cantidades mayores al stock de origen, **When** se envía, **Then** se rechaza.

### User Story 4 - Comprar y despachar ventas (Priority: P2)
El operador registra proveedores y clientes, crea órdenes de compra y de salida, recibe compras que generan entradas y reserva/despacha ventas que generan salidas.
**Why this priority**: cubre los flujos comerciales que originan la mayor parte de los movimientos.
**Independent Test**: crear un proveedor, una orden de compra, recibirla y verificar la entrada generada; crear una orden de salida, reservar y despachar, verificando la salida.
**Acceptance Scenarios**:
1. **Given** una orden de compra en borrador, **When** se recibe totalmente, **Then** su estado cambia a recibida y se crea un movimiento de entrada por la cantidad recibida.
2. **Given** una orden de salida con stock suficiente, **When** se reserva, **Then** el stock disponible baja y el reservado sube, sin crear movimiento aún.
3. **Given** una orden reservada, **When** se despacha, **Then** se crea la salida y el stock reservado vuelve a cero.

### User Story 5 - Contar existencias y ajustar (Priority: P2)
El gerente abre una sesión de conteo, registra cantidades físicas (también desde móvil), compara con el sistema y aprueba ajustes con motivo.
**Why this priority**: corrige divergencias entre sistema y realidad sin romper la inmutabilidad del kardex.
**Independent Test**: crear sesión, contar una cantidad distinta a la esperada, aprobar y verificar el movimiento de ajuste.
**Acceptance Scenarios**:
1. **Given** una sesión abierta con líneas esperadas, **When** se registran cantidades contadas, **Then** se muestra la diferencia por producto.
2. **Given** diferencias pendientes, **When** se aprueba la sesión, **Then** se crean movimientos de ajuste por la diferencia y la sesión queda cerrada.

### User Story 6 - Alertas, dashboard y reportes (Priority: P3)
El propietario ve en un panel el valor del inventario, SKUs activos, productos con bajo stock y movimientos recientes; recibe alertas de reposición y vencimientos y exporta existencias y kardex.
**Why this priority**: convierte los datos registrados en decisiones, pero depende de que los flujos anteriores ya generen datos reales.
**Independent Test**: registrar stock por debajo del mínimo, verificar la alerta y exportar el informe de existencias.
**Acceptance Scenarios**:
1. **Given** un producto con stock por debajo de su mínimo, **When** se abre el panel, **Then** aparece en la lista de bajo stock con la cantidad sugerida a reponer.
2. **Given** existencias en varios almacenes, **When** se exporta el informe, **Then** el archivo contiene una fila por combinación de producto y almacén.

### User Story 7 - Trabajar sin salir de la organización (Priority: P1)
Usuarios de distintas organizaciones acceden solo a sus propios datos; cada acción relevante queda registrada con autor, fecha y valores antes/después.
**Why this priority**: es un requisito de seguridad y confianza transversal a todos los flujos.
**Independent Test**: crear dos organizaciones con productos distintos y verificar que un usuario de la primera no puede listar ni modificar los datos de la segunda.
**Acceptance Scenarios**:
1. **Given** dos organizaciones con datos, **When** un usuario consulta el catálogo, **Then** solo ve los productos de su organización.
2. **Given** un usuario con rol de solo lectura, **When** intenta crear un movimiento, **Then** se deniega la operación.
3. **Given** una operación de stock, **When** se completa, **Then** existe una entrada de auditoría con autor, acción y valores relevantes.

### Edge Cases
- Stock negativo: se rechaza salvo configuración explícita de la organización.
- Productos con lote, serie o vencimiento: el movimiento debe capturar esos atributos cuando el producto los exige.
- Conversión de unidades: una caja equivale a N unidades y el stock se expresa en la unidad base.
- Importación/exportación: formatos inválidos se rechazan con errores por fila antes de aplicar cambios.
- Sesión expirada: se solicita autenticación nueva sin perder los datos ya guardados.
- Concurrentes: dos salidas simultáneas sobre la última unidad no pueden dejar stock negativo.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: El sistema MUST permitir registrar organizaciones con nombre, moneda, zona horaria, idioma y tipo de negocio.
- **FR-002**: El sistema MUST autenticar usuarios por correo y contraseña con hash fuerte y sesiones expirables.
- **FR-003**: El sistema MUST soportar los roles propietario, administrador, gerente de almacén, operador y solo lectura, con permisos por módulo.
- **FR-004**: El sistema MUST registrar auditoría con autor, acción, entidad, fecha y valores antes/después.
- **FR-005**: El sistema MUST permitir productos con SKU único por organización, categoría, marca, unidad de medida, costo, precio, impuestos e imagen.
- **FR-006**: El sistema MUST soportar variantes, kits y conversiones de unidad en el catálogo.
- **FR-007**: El sistema MUST permitir campos personalizados por organización.
- **FR-008**: El sistema MUST capturar lote, número de serie y vencimiento cuando el producto lo requiera.
- **FR-009**: El sistema MUST soportar múltiples almacenes con ubicaciones internas jerárquicas.
- **FR-010**: El sistema MUST registrar entradas, salidas, transferencias y ajustes como movimientos inmutables.
- **FR-011**: El sistema MUST mantener el stock por producto, variante, lote, ubicación y almacén.
- **FR-012**: El sistema MUST distinguir stock disponible y reservado.
- **FR-013**: El sistema MUST valorar el inventario por costo promedio ponderado y permitir configurar FIFO.
- **FR-014**: El sistema MUST rechazar salidas que dejen stock negativo salvo configuración en contrario.
- **FR-015**: El sistema MUST permitir proveedores, clientes, órdenes de compra y órdenes de salida con estados.
- **FR-016**: El sistema MUST permitir sesiones de conteo físico con aprobación que genera ajustes.
- **FR-017**: El sistema MUST generar alertas de bajo stock, sin stock y vencimientos, con sugerencia de reposición.
- **FR-018**: El sistema MUST mostrar un dashboard con valor total, SKUs activos, bajo stock y movimientos recientes.
- **FR-019**: El sistema MUST exportar existencias y kardex en formatos legibles por hoja de cálculo.
- **FR-020**: El sistema MUST importar productos y stock inicial con validación y vista previa antes de aplicar.
- **FR-021**: El sistema MUST ofrecer interfaz responsive, accesible y con modo claro/oscuro.
- **FR-022**: El sistema MUST aislar completamente los datos por organización en todas las operaciones.
- **FR-023**: El sistema MUST ejecutar las operaciones de stock de forma atómica, sin actualizaciones parciales.
- **FR-024**: El sistema MUST exponer un endpoint de verificación de salud.

### Key Entities *(include if feature involves data)*
- **Organización**: identificador, nombre, moneda, zona horaria, idioma, tipo de negocio.
- **Usuario**: correo, nombre, rol, organización, credenciales.
- **Producto**: SKU, nombre, categoría, unidad, costos, precios, flags de lote/serie/vencimiento y umbrales.
- **Variante**: SKU, atributos y producto padre.
- **Almacén / Ubicación**: jerarquía zona > pasillo > estante > bin.
- **Movimiento**: tipo, producto, almacén, cantidad, costo, lote/serie/vencimiento, referencia y autor; inmutable.
- **Saldo de stock**: combinación única de producto, variante, almacén, ubicación y lote con cantidad, reservado y costo promedio.
- **Orden de compra / venta / transferencia**: cabecera con estado y líneas con cantidades pedidas, recibidas/reservadas y despachadas.
- **Sesión de conteo**: líneas con cantidad esperada y contada, estado y aprobación.
- **Alerta**: tipo, producto, almacén, mensaje y estado de reconocimiento.

## Success Criteria *(mandatory)*

### Measurable Outcomes
- **SC-001**: Una empresa nueva configura su organización, crea un producto y registra su primer movimiento en menos de 10 minutos.
- **SC-002**: En el 100% de los casos de prueba, el stock mostrado coincide exactamente con la suma de movimientos del producto.
- **SC-003**: El 100% de las pruebas de aislamiento confirman que un usuario no ve ni modifica datos de otra organización.
- **SC-004**: Ninguna operación de stock concurrente produce stock negativo cuando la organización no lo permite.
- **SC-005**: El 100% de los flujos críticos (login, alta de producto, entrada/salida, transferencia, conteo) pasan las pruebas automatizadas.
- **SC-006**: El arranque y la limpieza funcionan desde cero en ambos modos (sin Docker y con Docker) sin dejar artefactos fuera del proyecto.

## Assumptions
- Los usuarios trabajan con navegadores modernos con conexión estable.
- Las cantidades se expresan en la unidad base del producto.
- El idioma inicial es español y la moneda inicial es EUR, configurables por organización.
- La valoración por costo promedio ponderado es el modo por defecto; FIFO se deja preparado para v2.
- El MVP se ejecuta con datos demo opcionales; no requiere servicios externos de correo.
- Las exportaciones se entregan en formato CSV compatible con hojas de cálculo; XLSX/PDF quedan para v2.
