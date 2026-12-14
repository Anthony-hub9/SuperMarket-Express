import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import {
  CategoriaResponse,
  ProductoRequest,
  ProductoResponse,
  ProveedorResponse,
} from '../../models/supermarket.models';
import { PdfGeneratorService } from '../../services/pdf-generator.service';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Inventario de productos</h1>
        <p class="sm-page-subtitle">Catálogo, precios unitarios, existencias y alertas de stock mínimo</p>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-ghost-sm" (click)="exportarPdf()" [disabled]="productosFiltrados().length === 0">
          <i class="bi bi-file-earmark-pdf me-1"></i> Exportar PDF
        </button>
        <button class="btn btn-primary-sm" (click)="abrirNuevo()">
          <i class="bi bi-plus-lg me-1"></i> Nuevo producto
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="sm-panel mb-4">
      <div class="sm-panel-body">
        <div class="row g-3 align-items-end">
          <div class="col-12 col-md-4">
            <label class="form-label">Buscar</label>
            <div class="input-group">
              <span class="input-group-text"><i class="bi bi-search"></i></span>
              <input
                type="text"
                class="form-control"
                placeholder="Nombre o código de barras"
                [ngModel]="busqueda()"
                (ngModelChange)="busqueda.set($event)"
              />
            </div>
          </div>
          <div class="col-6 col-md-3">
            <label class="form-label">Categoría</label>
            <select
              class="form-select"
              [ngModel]="filtroCategoria()"
              (ngModelChange)="cambiarFiltroCategoria($event)"
            >
              <option [ngValue]="null">Todas</option>
              @for (cat of categorias(); track cat.idCategoria) {
                <option [ngValue]="cat.idCategoria">{{ cat.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-3">
            <label class="form-label">Proveedor</label>
            <select
              class="form-select"
              [ngModel]="filtroProveedor()"
              (ngModelChange)="cambiarFiltroProveedor($event)"
            >
              <option [ngValue]="null">Todos</option>
              @for (prov of proveedores(); track prov.idProveedor) {
                <option [ngValue]="prov.idProveedor">{{ prov.razonSocial }}</option>
              }
            </select>
          </div>
          <div class="col-12 col-md-2">
            <div class="form-check form-switch mb-2">
              <input
                class="form-check-input"
                type="checkbox"
                id="stockBajoCheck"
                [ngModel]="soloStockBajo()"
                (ngModelChange)="cambiarStockBajo($event)"
              />
              <label class="form-check-label small" for="stockBajoCheck">Solo stock bajo</label>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-12 col-xl-8">
        <div class="sm-panel">
          @if (cargando()) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">Cargando inventario...</div>
          } @else if (productosFiltrados().length === 0) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">
              No se encontraron productos con los filtros actuales
            </div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría y proveedor</th>
                    <th class="text-end">Precio</th>
                    <th class="text-end">Existencia</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of productosFiltrados(); track p.idProducto) {
                    <tr>
                      <td>
                        <div class="fw-medium">{{ p.nombre }}</div>
                        <span class="sm-code mt-1 d-inline-block">{{ p.codigoBarras }}</span>
                      </td>
                      <td class="small">
                        <span class="sm-tag">{{ p.categoriaNombre }}</span>
                        <div class="mt-1" style="color: var(--ink-muted);">{{ p.proveedorRazonSocial }}</div>
                      </td>
                      <td class="text-end mono tabular-nums fw-medium">
                        {{ p.precioUnitario | currency:'MXN':'symbol-narrow':'1.2-2' }}
                      </td>
                      <td class="text-end">
                        <span
                          class="sm-tag mono tabular-nums"
                          [class.sm-tag-warn]="p.stockBajo"
                          [class.sm-tag-ok]="!p.stockBajo"
                        >
                          {{ p.stockActual }} u.
                        </span>
                        <div class="small mono mt-1" style="color: var(--ink-muted);">mín. {{ p.stockMinimo }}</div>
                      </td>
                      <td class="text-end text-nowrap">
                        <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="ajustarStock(p)" title="Ajustar stock">
                          <i class="bi bi-plus-slash-minus"></i>
                        </button>
                        <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="editar(p)" title="Editar">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminar(p)" title="Eliminar">
                          <i class="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>

      <!-- Form -->
      <div class="col-12 col-xl-4">
        <div class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">
              {{ editandoId() ? 'Editar producto #' + editandoId() : 'Registrar producto' }}
            </h2>
          </div>
          <div class="sm-panel-body">
            <form (ngSubmit)="guardar()" #f="ngForm">
              <div class="mb-3">
                <label class="form-label">Código de barras</label>
                <input
                  type="text"
                  class="form-control mono"
                  name="codigoBarras"
                  [(ngModel)]="form.codigoBarras"
                  required
                  maxlength="30"
                  placeholder="7501055300075"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input
                  type="text"
                  class="form-control"
                  name="nombre"
                  [(ngModel)]="form.nombre"
                  required
                  maxlength="100"
                  placeholder="Yogurt natural 1 kg"
                />
              </div>
              <div class="row g-2 mb-3">
                <div class="col-4">
                  <label class="form-label">Precio</label>
                  <input
                    type="number"
                    class="form-control mono"
                    name="precioUnitario"
                    [(ngModel)]="form.precioUnitario"
                    required
                    min="0.01"
                    step="0.01"
                  />
                </div>
                <div class="col-4">
                  <label class="form-label">Stock</label>
                  <input
                    type="number"
                    class="form-control mono"
                    name="stockActual"
                    [(ngModel)]="form.stockActual"
                    required
                    min="0"
                  />
                </div>
                <div class="col-4">
                  <label class="form-label">Mínimo</label>
                  <input
                    type="number"
                    class="form-control mono"
                    name="stockMinimo"
                    [(ngModel)]="form.stockMinimo"
                    required
                    min="0"
                  />
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Categoría</label>
                <select class="form-select" name="idCategoria" [(ngModel)]="form.idCategoria" required>
                  <option [ngValue]="0" disabled>Selecciona una categoría</option>
                  @for (cat of categorias(); track cat.idCategoria) {
                    <option [ngValue]="cat.idCategoria">{{ cat.nombre }}</option>
                  }
                </select>
              </div>
              <div class="mb-4">
                <label class="form-label">Proveedor</label>
                <select class="form-select" name="idProveedor" [(ngModel)]="form.idProveedor" required>
                  <option [ngValue]="0" disabled>Selecciona un proveedor</option>
                  @for (prov of proveedores(); track prov.idProveedor) {
                    <option [ngValue]="prov.idProveedor">{{ prov.razonSocial }}</option>
                  }
                </select>
              </div>
              <div class="d-flex gap-2">
                <button
                  type="submit"
                  class="btn btn-primary-sm flex-grow-1"
                  [disabled]="f.invalid || !form.idCategoria || !form.idProveedor || guardando()"
                >
                  {{ editandoId() ? 'Guardar cambios' : 'Guardar producto' }}
                </button>
                @if (editandoId()) {
                  <button type="button" class="btn btn-ghost-sm" (click)="abrirNuevo()">Cancelar</button>
                }
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ProductosComponent implements OnInit {
  private readonly api = inject(SupermarketService);
  private readonly pdf = inject(PdfGeneratorService);

  readonly productos = signal<ProductoResponse[]>([]);
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly proveedores = signal<ProveedorResponse[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly editandoId = signal<number | null>(null);

  readonly busqueda = signal('');
  readonly filtroCategoria = signal<number | null>(null);
  readonly filtroProveedor = signal<number | null>(null);
  readonly soloStockBajo = signal(false);

  readonly productosFiltrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.productos();
    return this.productos().filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.codigoBarras.toLowerCase().includes(q)
    );
  });

  form: ProductoRequest = this.emptyForm();

  private emptyForm(): ProductoRequest {
    return {
      codigoBarras: '',
      nombre: '',
      precioUnitario: 10,
      stockActual: 20,
      stockMinimo: 5,
      idCategoria: 0,
      idProveedor: 0,
    };
  }

  ngOnInit(): void {
    this.cargarCatalogosYProductos();
  }

  cargarCatalogosYProductos(): void {
    this.cargando.set(true);
    forkJoin({
      categorias: this.api.getCategorias(),
      proveedores: this.api.getProveedores(),
      productos: this.api.getProductos({
        idCategoria: this.filtroCategoria(),
        idProveedor: this.filtroProveedor(),
        soloStockBajo: this.soloStockBajo(),
      }),
    }).subscribe({
      next: (res) => {
        this.categorias.set(res.categorias);
        this.proveedores.set(res.proveedores);
        this.productos.set(res.productos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  cargarProductos(): void {
    this.cargando.set(true);
    this.api
      .getProductos({
        idCategoria: this.filtroCategoria(),
        idProveedor: this.filtroProveedor(),
        soloStockBajo: this.soloStockBajo(),
      })
      .subscribe({
        next: (data) => {
          this.productos.set(data);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
        },
      });
  }

  cambiarFiltroCategoria(val: number | null): void {
    this.filtroCategoria.set(val);
    this.cargarProductos();
  }

  cambiarFiltroProveedor(val: number | null): void {
    this.filtroProveedor.set(val);
    this.cargarProductos();
  }

  cambiarStockBajo(val: boolean): void {
    this.soloStockBajo.set(val);
    this.cargarProductos();
  }

  abrirNuevo(): void {
    this.editandoId.set(null);
    this.form = this.emptyForm();
  }

  exportarPdf(): void {
    this.pdf.descargarReporteInventario(this.productosFiltrados());
  }

  editar(p: ProductoResponse): void {
    this.editandoId.set(p.idProducto);
    this.form = {
      codigoBarras: p.codigoBarras,
      nombre: p.nombre,
      precioUnitario: Number(p.precioUnitario),
      stockActual: p.stockActual,
      stockMinimo: p.stockMinimo,
      idCategoria: p.idCategoria,
      idProveedor: p.idProveedor,
    };
  }

  guardar(): void {
    this.guardando.set(true);
    const id = this.editandoId();
    const obs = id ? this.api.updateProducto(id, this.form) : this.api.createProducto(this.form);

    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        Swal.fire({
          icon: 'success',
          title: id ? 'Producto actualizado' : 'Producto registrado',
          timer: 1400,
          showConfirmButton: false,
        });
        this.abrirNuevo();
        this.cargarProductos();
      },
      error: (err) => {
        this.guardando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  ajustarStock(p: ProductoResponse): void {
    Swal.fire({
      title: `Ajustar stock: ${p.nombre}`,
      text: `Existencia actual: ${p.stockActual}. Ingresa un número positivo para sumar o negativo para restar.`,
      input: 'number',
      inputValue: 10,
      showCancelButton: true,
      confirmButtonColor: '#166534',
      confirmButtonText: 'Aplicar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed && result.value !== '') {
        const delta = Number(result.value);
        if (Number.isNaN(delta) || delta === 0) return;
        this.api.adjustStock(p.idProducto, delta).subscribe({
          next: (act) => {
            Swal.fire({
              icon: 'success',
              title: 'Stock actualizado',
              text: `Nueva existencia: ${act.stockActual} unidades.`,
              timer: 1400,
              showConfirmButton: false,
            });
            this.cargarProductos();
          },
          error: (err) => Swal.fire('Error', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }

  eliminar(p: ProductoResponse): void {
    Swal.fire({
      title: `¿Eliminar "${p.nombre}"?`,
      text: 'Si el producto tiene ventas históricas, el sistema rechazará la eliminación.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteProducto(p.idProducto).subscribe({
          next: () => {
            Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1200, showConfirmButton: false });
            this.cargarProductos();
          },
          error: (err) => Swal.fire('No se pudo eliminar', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }
}
