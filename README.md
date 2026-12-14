# SuperMarket Express — Proyecto Completo (Backend Spring Boot + Frontend Angular)

Sistema web de **Gestión de Inventario y Ventas para Supermercado** (IPN – ESCOM, Grupo 7CM2).

## Estructura del Proyecto

- `backend/` — API REST en **Java 21 + Spring Boot 3.5.7** con JPA/Hibernate, OpenAPI/Swagger UI, almacenamiento binario de archivos (`BYTEA`) y correo Gmail SMTP.
- `frontend/` — Aplicación web en **Angular + Bootstrap 5 + Bootstrap Icons + SweetAlert2** conectada a todos los endpoints del backend.
- `schema_and_data_postgres.sql` — Esquema PostgreSQL (7 tablas) y datos iniciales de prueba.
- `docker-compose.yml` — Levanta PostgreSQL local (ya poblado) + Backend Spring Boot en `http://localhost:8080` con un solo comando.
- `Avance2-Informe.pdf` — Documentación del proyecto.

---

## Cómo correrlo en tu laptop (Paso a paso)

### 1. Abrir en IntelliJ IDEA
Abre directamente la carpeta `D:\Pruebas\IDEA\Proyecto_final` en IntelliJ IDEA (**File → Open**).

### 2. Levantar el Backend + Base de Datos (con Docker Desktop)
Abre la terminal integrada de IntelliJ IDEA en la raíz `Proyecto_final` y ejecuta:

```powershell
docker compose up -d --build
```

Espera ~15–30 segundos y verifica que el backend responda en:
- Healthcheck: `http://localhost:8080/api/health`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`

> **Nota:** Si prefieres usar el backend desplegado en la nube (Render), en la barra superior del frontend hay un botón para cambiar entre **Local (8080)** y **Render (Nube)** en un clic.

### 3. Levantar el Frontend Angular
En otra pestaña de terminal de IntelliJ IDEA:

```powershell
cd frontend
npm start
```

Abre en tu navegador: **`http://localhost:4200`**

---

## Qué puedes demostrar en la presentación

1. **Panel General (`/dashboard`):** KPIs en tiempo real (ingresos totales, productos, alertas de stock bajo, clientes) y reabastecimiento rápido `+10`.
2. **Punto de Venta y Historial (`/ventas`):** Carrito de compras, selección de cliente y método de pago (`EFECTIVO`, `TARJETA`, `TRANSFERENCIA`), cálculo automático de Subtotal + IVA 16% + Total, generación de folio `V-2026-XXXX`, descuento automático de stock y visor de ticket.
3. **Productos e Inventario (`/productos`):** Alta, edición, baja, filtros por categoría/proveedor/stock bajo, buscador por nombre o código de barras y ajuste rápido de stock (`PATCH`).
4. **Categorías (`/categorias`), Proveedores (`/proveedores`) y Clientes (`/clientes`):** CRUD completo con validaciones de RFC/CURP y correo.
5. **Archivos y Correos (`/archivos`):** Subida de imágenes/PDFs a PostgreSQL (`BYTEA`), vista previa/descarga y envío de correos HTML.
