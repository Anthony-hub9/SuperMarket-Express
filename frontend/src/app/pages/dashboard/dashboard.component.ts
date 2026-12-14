import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import {
  CategoriaResponse,
  ClienteResponse,
  ProductoResponse,
  ProveedorResponse,
  VentaResponse,
} from '../../models/supermarket.models';
import { ApiConfigService } from '../../services/api-config.service';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe, DatePipe],
  styles: [`
    .kpi-ledger {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-panel);
      margin-bottom: 24px;
      overflow: hidden;
    }
    .kpi-cell {
      padding: 20px 24px;
      border-right: 1px solid var(--border-hairline);
    }
    .kpi-cell:last-child {
      border-right: none;
    }
    .kpi-label {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--ink-muted);
      margin-bottom: 6px;
    }
    .kpi-value {
      font-size: 26px;
      font-weight: 600;
      color: var(--ink-primary);
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }
    .kpi-value.accent {
      color: var(--accent);
    }
    .kpi-sub {
      font-size: 12.5px;
      color: var(--ink-secondary);
      margin-top: 6px;
    }
    .stock-bar-row {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(0, 2fr) 68px;
      align-items: center;
      gap: 16px;
      padding: 10px 0;
      border-bottom: 1px solid var(--border-hairline);
    }
    .stock-bar-row:last-child {
      border-bottom: none;
    }
    .bar-track {
      height: 8px;
      background: var(--bg-subtle);
      border-radius: 4px;
      overflow: hidden;
      position: relative;
    }
    .bar-fill {
      height: 100%;
      border-radius: 4px;
      background: var(--accent);
      transition: width 250ms var(--ease);
    }
    .bar-fill.low {
      background: var(--sem-warn);
    }
    @media (max-width: 991.98px) {
      .kpi-ledger {
        grid-template-columns: repeat(2, 1fr);
      }
      .kpi-cell:nth-child(2) {
        border-right: none;
      }
      .kpi-cell:nth-child(1),
      .kpi-cell:nth-child(2) {
        border-bottom: 1px solid var(--border-hairline);
      }
    }
    @media (max-width: 575.98px) {
      .kpi-ledger {
        grid-template-columns: 1fr;
      }
      .kpi-cell {
        border-right: none;
        border-bottom: 1px solid var(--border-hairline);
      }
      .kpi-cell:last-child {
        border-bottom: none;
      }
    }
  `],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Resumen de tienda</h1>
        <p class="sm-page-subtitle">Estado actual de caja, existencias y movimientos recientes</p>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-ghost-sm" (click)="cargarTodo()" [disabled]="cargando()">
          <i class="bi bi-arrow-clockwise me-1"></i> Actualizar
        </button>
        <a routerLink="/ventas" class="btn btn-primary-sm">
          <i class="bi bi-plus-lg me-1"></i> Nueva venta
        </a>
      </div>
    </div>

    @if (errorConexion()) {
      <div class="sm-panel mb-4 p-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
           style="background: var(--sem-danger-bg); border-color: #fecaca;">
        <div class="small" style="color: var(--sem-danger);">
          <strong>Sin conexión con el backend:</strong> {{ errorConexion() }}
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-sm btn-ghost-sm" (click)="cambiarALocal()">Probar Local 8081</button>
          <button class="btn btn-sm btn-ghost-sm" (click)="cambiarARender()">Probar Render</button>
        </div>
      </div>
    }

    <!-- KPI Ledger Strip -->
    <section class="kpi-ledger" aria-label="Indicadores principales">
      <div class="kpi-cell">
        <div class="kpi-label">Ingresos registrados</div>
        <div class="kpi-value accent">{{ totalIngresos() | currency:'MXN':'symbol-narrow':'1.2-2' }}</div>
        <div class="kpi-sub">{{ ventas().length }} ventas acumuladas</div>
      </div>

      <div class="kpi-cell">
        <div class="kpi-label">Productos en catálogo</div>
        <div class="kpi-value">{{ productos().length }}</div>
        <div class="kpi-sub">{{ categorias().length }} categorías activas</div>
      </div>

      <div class="kpi-cell">
        <div class="kpi-label">Alertas de anaquel</div>
        <div class="kpi-value" [style.color]="productosStockBajo().length > 0 ? 'var(--sem-warn)' : 'var(--ink-primary)'">
          {{ productosStockBajo().length }}
        </div>
        <div class="kpi-sub">En o debajo del mínimo</div>
      </div>

      <div class="kpi-cell">
        <div class="kpi-label">Clientes y proveedores</div>
        <div class="kpi-value">{{ clientes().length }}</div>
        <div class="kpi-sub">{{ proveedores().length }} proveedores dados de alta</div>
      </div>
    </section>

    <!-- Asymmetric 7 / 5 Layout -->
    <div class="row g-4">
      <div class="col-12 col-lg-7 d-flex flex-column gap-4">
        <!-- Moment 1: Stock Levels Chart -->
        <section class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Existencias por producto</h2>
            <a routerLink="/productos" class="btn btn-sm btn-ghost-sm">Ver inventario</a>
          </div>
          <div class="sm-panel-body">
            @if (cargando()) {
              <div class="text-center py-4 small" style="color: var(--ink-muted);">Cargando inventario...</div>
            } @else if (productos().length === 0) {
              <div class="text-center py-4 small" style="color: var(--ink-muted);">Sin productos registrados</div>
            } @else {
              @for (p of productosOrdenadosPorStock(); track p.idProducto) {
                <div class="stock-bar-row">
                  <div class="text-truncate">
                    <div class="fw-medium text-truncate" [title]="p.nombre">{{ p.nombre }}</div>
                    <div class="small" style="color: var(--ink-muted);">{{ p.categoriaNombre }}</div>
                  </div>
                  <div class="bar-track" [title]="'Stock: ' + p.stockActual + ' / Mínimo: ' + p.stockMinimo">
                    <div
                      class="bar-fill"
                      [class.low]="p.stockBajo"
                      [style.width.%]="porcentajeStock(p.stockActual)"
                    ></div>
                  </div>
                  <div class="text-end mono tabular-nums small">
                    <span [style.color]="p.stockBajo ? 'var(--sem-warn)' : 'var(--ink-primary)'" class="fw-medium">
                      {{ p.stockActual }}
                    </span>
                    <span style="color: var(--ink-muted);"> u.</span>
                  </div>
                </div>
              }
            }
          </div>
        </section>

        <!-- Recent Sales -->
        <section class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Últimas ventas</h2>
            <a routerLink="/ventas" class="btn btn-sm btn-ghost-sm">Historial completo</a>
          </div>
          @if (cargando()) {
            <div class="text-center py-4 small" style="color: var(--ink-muted);">Cargando ventas...</div>
          } @else if (ultimasVentas().length === 0) {
            <div class="text-center py-4 small" style="color: var(--ink-muted);">Todavía no se registran ventas</div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Cliente</th>
                    <th>Pago</th>
                    <th class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (v of ultimasVentas(); track v.idVenta) {
                    <tr>
                      <td>
                        <span class="sm-code">{{ v.folio }}</span>
                        <div class="small mt-1" style="color: var(--ink-muted);">
                          {{ v.fechaRegistro | date:'dd/MM/yy HH:mm' }}
                        </div>
                      </td>
                      <td>{{ v.clienteNombre }}</td>
                      <td><span class="sm-tag">{{ v.metodoPago }}</span></td>
                      <td class="text-end mono tabular-nums fw-medium">
                        {{ v.total | currency:'MXN':'symbol-narrow':'1.2-2' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>

      <!-- Right column: Shelf Alerts + Quick Catalog links -->
      <div class="col-12 col-lg-5 d-flex flex-column gap-4">
        <section class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Reabastecimiento pendiente</h2>
            <span class="sm-tag" [class.sm-tag-warn]="productosStockBajo().length > 0" [class.sm-tag-ok]="productosStockBajo().length === 0">
              {{ productosStockBajo().length === 0 ? 'Al día' : productosStockBajo().length + ' alertas' }}
            </span>
          </div>
          @if (cargando()) {
            <div class="text-center py-4 small" style="color: var(--ink-muted);">Revisando anaqueles...</div>
          } @else if (productosStockBajo().length === 0) {
            <div class="sm-panel-body text-center py-4">
              <div class="fw-medium mb-1">Existencias saludables</div>
              <div class="small" style="color: var(--ink-muted);">
                Todos los productos están por encima de su umbral mínimo
              </div>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th class="text-end">Actual</th>
                    <th class="text-end">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of productosStockBajo(); track p.idProducto) {
                    <tr>
                      <td>
                        <div class="fw-medium">{{ p.nombre }}</div>
                        <div class="small mono" style="color: var(--ink-muted);">Mín. {{ p.stockMinimo }}</div>
                      </td>
                      <td class="text-end mono tabular-nums" style="color: var(--sem-warn);">
                        {{ p.stockActual }}
                      </td>
                      <td class="text-end">
                        <button class="btn btn-sm btn-ghost-sm" (click)="reabastecerRapido(p)">
                          +10 u.
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <section class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Accesos rápidos</h2>
          </div>
          <div class="sm-panel-body d-flex flex-column gap-2">
            <a routerLink="/ventas" class="d-flex align-items-center justify-content-between text-decoration-none p-2 rounded"
               style="border: 1px solid var(--border-hairline); color: var(--ink-primary);">
              <span><i class="bi bi-receipt me-2" style="color: var(--ink-muted);"></i>Abrir caja registradora</span>
              <i class="bi bi-chevron-right small" style="color: var(--ink-muted);"></i>
            </a>
            <a routerLink="/productos" class="d-flex align-items-center justify-content-between text-decoration-none p-2 rounded"
               style="border: 1px solid var(--border-hairline); color: var(--ink-primary);">
              <span><i class="bi bi-box-seam me-2" style="color: var(--ink-muted);"></i>Registrar o ajustar producto</span>
              <i class="bi bi-chevron-right small" style="color: var(--ink-muted);"></i>
            </a>
            <a routerLink="/archivos" class="d-flex align-items-center justify-content-between text-decoration-none p-2 rounded"
               style="border: 1px solid var(--border-hairline); color: var(--ink-primary);">
              <span><i class="bi bi-folder2 me-2" style="color: var(--ink-muted);"></i>Subir comprobante o enviar correo</span>
              <i class="bi bi-chevron-right small" style="color: var(--ink-muted);"></i>
            </a>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(SupermarketService);
  readonly config = inject(ApiConfigService);

  readonly cargando = signal(false);
  readonly errorConexion = signal<string | null>(null);

  readonly productos = signal<ProductoResponse[]>([]);
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly proveedores = signal<ProveedorResponse[]>([]);
  readonly clientes = signal<ClienteResponse[]>([]);
  readonly ventas = signal<VentaResponse[]>([]);

  readonly productosStockBajo = computed(() => this.productos().filter((p) => p.stockBajo));
  readonly ultimasVentas = computed(() => this.ventas().slice(0, 5));
  readonly totalIngresos = computed(() =>
    this.ventas().reduce((acc, v) => acc + Number(v.total || 0), 0)
  );
  readonly productosOrdenadosPorStock = computed(() =>
    [...this.productos()].sort((a, b) => b.stockActual - a.stockActual).slice(0, 6)
  );
  readonly maxStock = computed(() => {
    const max = Math.max(...this.productos().map((p) => p.stockActual), 1);
    return max;
  });

  ngOnInit(): void {
    this.cargarTodo();
  }

  porcentajeStock(stock: number): number {
    return Math.max(4, Math.min(100, Math.round((stock / this.maxStock()) * 100)));
  }

  cargarTodo(): void {
    this.cargando.set(true);
    this.errorConexion.set(null);

    forkJoin({
      productos: this.api.getProductos(),
      categorias: this.api.getCategorias(),
      proveedores: this.api.getProveedores(),
      clientes: this.api.getClientes(),
      ventas: this.api.getVentas(),
    }).subscribe({
      next: (res) => {
        this.productos.set(res.productos);
        this.categorias.set(res.categorias);
        this.proveedores.set(res.proveedores);
        this.clientes.set(res.clientes);
        this.ventas.set(res.ventas);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorConexion.set(this.api.extractErrorMessage(err));
        this.cargando.set(false);
      },
    });
  }

  reabastecerRapido(producto: ProductoResponse): void {
    this.api.adjustStock(producto.idProducto, 10).subscribe({
      next: (actualizado) => {
        Swal.fire({
          icon: 'success',
          title: 'Stock actualizado',
          text: `${actualizado.nombre} ahora tiene ${actualizado.stockActual} unidades.`,
          timer: 1600,
          showConfirmButton: false,
        });
        this.cargarTodo();
      },
      error: (err) => {
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  cambiarARender(): void {
    this.config.useRender();
    this.cargarTodo();
  }

  cambiarALocal(): void {
    this.config.useLocal();
    this.cargarTodo();
  }
}
