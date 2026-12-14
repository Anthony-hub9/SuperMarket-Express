import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import {
  ClienteResponse,
  MetodoPago,
  ProductoResponse,
  VentaResponse,
} from '../../models/supermarket.models';
import { PdfGeneratorService } from '../../services/pdf-generator.service';
import { SupermarketService } from '../../services/supermarket.service';

interface CartItem {
  producto: ProductoResponse;
  cantidad: number;
}

@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe],
  styles: [`
    .receipt-panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-panel);
      overflow: hidden;
    }
    .receipt-head {
      padding: 16px 20px;
      background: var(--bg-canvas);
      border-bottom: 1px dashed var(--border-strong);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .receipt-divider {
      border: 0;
      border-top: 1px dashed var(--border-strong);
      margin: 16px 0;
    }
    .receipt-totals {
      background: var(--bg-canvas);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-control);
      padding: 14px 16px;
    }
    .qty-stepper {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--border-hairline);
      border-radius: 6px;
      overflow: hidden;
      background: var(--bg-surface);
    }
    .qty-stepper button {
      border: none;
      background: transparent;
      width: 26px;
      height: 26px;
      font-size: 13px;
      color: var(--ink-secondary);
      cursor: pointer;
    }
    .qty-stepper button:hover {
      background: var(--bg-subtle);
      color: var(--ink-primary);
    }
    .qty-stepper span {
      min-width: 26px;
      text-align: center;
      font-size: 12.5px;
      font-family: 'JetBrains Mono', monospace;
    }
  `],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Caja y ventas</h1>
        <p class="sm-page-subtitle">Registro de cobros con cálculo de IVA 16% y descuento automático de inventario</p>
      </div>
      <div class="sm-segmented" role="tablist">
        <button type="button" [class.active]="vista() === 'pos'" (click)="vista.set('pos')">
          Caja registradora
        </button>
        <button type="button" [class.active]="vista() === 'historial'" (click)="vista.set('historial')">
          Historial ({{ ventas().length }})
        </button>
      </div>
    </div>

    @if (vista() === 'pos') {
      <div class="row g-4">
        <!-- Product picker -->
        <div class="col-12 col-lg-7">
          <div class="sm-panel">
            <div class="sm-panel-header">
              <div class="input-group">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Buscar por nombre o código de barras"
                  [ngModel]="busquedaProd()"
                  (ngModelChange)="busquedaProd.set($event)"
                />
              </div>
            </div>
            <div style="max-height: 540px; overflow-y: auto;">
              @if (cargando()) {
                <div class="text-center py-5 small" style="color: var(--ink-muted);">Cargando productos...</div>
              } @else {
                <table class="sm-table">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th class="text-end">Precio</th>
                      <th class="text-end">Disp.</th>
                      <th class="text-end"></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (p of productosFiltrados(); track p.idProducto) {
                      <tr>
                        <td>
                          <div class="fw-medium">{{ p.nombre }}</div>
                          <div class="small mt-1 d-flex align-items-center gap-2">
                            <span class="sm-code">{{ p.codigoBarras }}</span>
                            <span style="color: var(--ink-muted);">{{ p.categoriaNombre }}</span>
                          </div>
                        </td>
                        <td class="text-end mono tabular-nums fw-medium">
                          {{ p.precioUnitario | currency:'MXN':'symbol-narrow':'1.2-2' }}
                        </td>
                        <td class="text-end">
                          <span
                            class="sm-tag mono tabular-nums"
                            [class.sm-tag-danger]="p.stockActual === 0"
                            [class.sm-tag-warn]="p.stockActual > 0 && p.stockBajo"
                            [class.sm-tag-ok]="!p.stockBajo"
                          >
                            {{ p.stockActual }}
                          </span>
                        </td>
                        <td class="text-end">
                          <button
                            class="btn btn-sm btn-ghost-sm"
                            [disabled]="p.stockActual <= 0"
                            (click)="agregarAlCarrito(p)"
                            title="Agregar al ticket"
                          >
                            <i class="bi bi-plus-lg"></i>
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          </div>
        </div>

        <!-- Moment 2: Tactile Thermal Receipt -->
        <div class="col-12 col-lg-5">
          <div class="receipt-panel">
            <div class="receipt-head">
              <div>
                <div class="mono fw-medium" style="font-size: 13px;">TICKET DE CAJA</div>
                <div class="small" style="color: var(--ink-muted);">SuperMarket Express</div>
              </div>
              @if (carrito().length > 0) {
                <button class="btn btn-sm btn-danger-ghost" (click)="limpiarCarrito()">Vaciar</button>
              }
            </div>

            <div class="sm-panel-body">
              <div class="mb-3">
                <label class="form-label">Cliente</label>
                <select class="form-select" [(ngModel)]="idClienteSeleccionado">
                  @for (c of clientes(); track c.idCliente) {
                    <option [ngValue]="c.idCliente">
                      {{ c.nombre }} {{ c.apellidoPaterno }} ({{ c.rfcOCurp }})
                    </option>
                  }
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label d-block">Método de pago</label>
                <div class="sm-segmented w-100 d-flex">
                  @for (m of metodosPago; track m) {
                    <button
                      type="button"
                      class="flex-grow-1"
                      [class.active]="metodoPago === m"
                      (click)="metodoPago = m"
                    >
                      {{ m === 'EFECTIVO' ? 'Efectivo' : m === 'TARJETA' ? 'Tarjeta' : 'Transferencia' }}
                    </button>
                  }
                </div>
              </div>

              <hr class="receipt-divider" />

              @if (carrito().length === 0) {
                <div class="text-center py-4 small" style="color: var(--ink-muted);">
                  Selecciona productos de la lista para armar el ticket
                </div>
              } @else {
                <div class="d-flex flex-column gap-3 mb-3" style="max-height: 240px; overflow-y: auto;">
                  @for (item of carrito(); track item.producto.idProducto) {
                    <div class="d-flex align-items-center justify-content-between gap-2">
                      <div class="flex-grow-1 min-w-0">
                        <div class="fw-medium text-truncate" style="font-size: 13px;">{{ item.producto.nombre }}</div>
                        <div class="mono small" style="color: var(--ink-muted);">
                          {{ item.producto.precioUnitario | currency:'MXN':'symbol-narrow':'1.2-2' }} c/u
                        </div>
                      </div>
                      <div class="qty-stepper">
                        <button type="button" (click)="cambiarCantidad(item, -1)">−</button>
                        <span>{{ item.cantidad }}</span>
                        <button type="button" (click)="cambiarCantidad(item, 1)">+</button>
                      </div>
                      <div class="mono tabular-nums fw-medium text-end" style="width: 72px; font-size: 13px;">
                        {{ item.producto.precioUnitario * item.cantidad | currency:'MXN':'symbol-narrow':'1.2-2' }}
                      </div>
                      <button
                        type="button"
                        class="btn btn-danger-ghost btn-icon-sm"
                        (click)="quitarDelCarrito(item.producto.idProducto)"
                        title="Quitar"
                      >
                        <i class="bi bi-x"></i>
                      </button>
                    </div>
                  }
                </div>
              }

              <div class="receipt-totals mb-3">
                <div class="d-flex justify-content-between small mb-1" style="color: var(--ink-secondary);">
                  <span>Subtotal</span>
                  <span class="mono tabular-nums">{{ subtotal() | currency:'MXN':'symbol-narrow':'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between small mb-2" style="color: var(--ink-secondary);">
                  <span>IVA (16%)</span>
                  <span class="mono tabular-nums">{{ iva() | currency:'MXN':'symbol-narrow':'1.2-2' }}</span>
                </div>
                <div class="d-flex justify-content-between align-items-baseline pt-2"
                     style="border-top: 1px dashed var(--border-strong);">
                  <span class="fw-semibold">Total a cobrar</span>
                  <span class="mono tabular-nums fw-semibold" style="font-size: 20px; color: var(--accent);">
                    {{ total() | currency:'MXN':'symbol-narrow':'1.2-2' }}
                  </span>
                </div>
              </div>

              <button
                class="btn btn-primary-sm w-100 py-2"
                [disabled]="carrito().length === 0 || !idClienteSeleccionado || procesando()"
                (click)="registrarVenta()"
              >
                @if (procesando()) {
                  Procesando venta...
                } @else {
                  Cobrar y registrar venta
                }
              </button>
            </div>
          </div>
        </div>
      </div>
    } @else {
      <!-- Sales History -->
      <div class="sm-panel mb-4">
        <div class="sm-panel-body">
          <div class="row g-3 align-items-end">
            <div class="col-12 col-md-5">
              <label class="form-label">Buscar por folio o cliente</label>
              <input
                type="text"
                class="form-control"
                placeholder="Ej. V-2026-0001"
                [ngModel]="busquedaFolio()"
                (ngModelChange)="busquedaFolio.set($event)"
              />
            </div>
            <div class="col-12 col-md-5">
              <label class="form-label">Filtrar por cliente</label>
              <select
                class="form-select"
                [ngModel]="filtroCliente()"
                (ngModelChange)="cambiarFiltroCliente($event)"
              >
                <option [ngValue]="null">Todos los clientes</option>
                @for (c of clientes(); track c.idCliente) {
                  <option [ngValue]="c.idCliente">{{ c.nombre }} {{ c.apellidoPaterno }}</option>
                }
              </select>
            </div>
            <div class="col-12 col-md-2">
              <button class="btn btn-ghost-sm w-100" (click)="cargarDatos()">Actualizar</button>
            </div>
          </div>
        </div>
      </div>

      <div class="sm-panel">
        @if (ventasFiltradas().length === 0) {
          <div class="text-center py-5 small" style="color: var(--ink-muted);">
            No hay ventas que coincidan con el filtro
          </div>
        } @else {
          <div class="table-responsive">
            <table class="sm-table">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Pago</th>
                  <th class="text-end">Subtotal</th>
                  <th class="text-end">IVA</th>
                  <th class="text-end">Total</th>
                  <th class="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (v of ventasFiltradas(); track v.idVenta) {
                  <tr>
                    <td><span class="sm-code">{{ v.folio }}</span></td>
                    <td class="small mono tabular-nums" style="color: var(--ink-secondary);">
                      {{ v.fechaRegistro | date:'dd/MM/yy HH:mm' }}
                    </td>
                    <td>
                      <div class="fw-medium">{{ v.clienteNombre }}</div>
                      <div class="small" style="color: var(--ink-muted);">{{ v.clienteEmail || 'Sin correo' }}</div>
                    </td>
                    <td><span class="sm-tag">{{ v.metodoPago }}</span></td>
                    <td class="text-end mono tabular-nums">{{ v.subtotal | currency:'MXN':'symbol-narrow':'1.2-2' }}</td>
                    <td class="text-end mono tabular-nums" style="color: var(--ink-muted);">{{ v.iva | currency:'MXN':'symbol-narrow':'1.2-2' }}</td>
                    <td class="text-end mono tabular-nums fw-semibold" style="color: var(--accent);">
                      {{ v.total | currency:'MXN':'symbol-narrow':'1.2-2' }}
                    </td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="verDetalle(v)" title="Ver ticket">
                        <i class="bi bi-receipt"></i>
                      </button>
                      <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="descargarPdf(v)" title="Descargar PDF">
                        <i class="bi bi-file-earmark-pdf"></i>
                      </button>
                      <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminarVenta(v)" title="Eliminar">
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
    }

    <!-- Ticket Detail Modal -->
    @if (ventaSeleccionada(); as vs) {
      <div class="modal d-block" style="background: rgba(24, 24, 27, 0.45);" (click)="ventaSeleccionada.set(null)">
        <div class="modal-dialog modal-lg modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content border-0 shadow-lg" style="border-radius: var(--radius-panel); overflow: hidden;">
            <div class="sm-panel-header" style="background: var(--bg-canvas);">
              <div>
                <h5 class="sm-panel-title">Ticket {{ vs.folio }}</h5>
                <div class="small mono" style="color: var(--ink-muted);">
                  {{ vs.fechaRegistro | date:'dd/MM/yyyy HH:mm:ss' }}
                </div>
              </div>
              <button type="button" class="btn-close" (click)="ventaSeleccionada.set(null)"></button>
            </div>
            <div class="sm-panel-body">
              <div class="row g-2 small mb-3">
                <div class="col-6"><span style="color: var(--ink-muted);">Cliente:</span> {{ vs.clienteNombre }}</div>
                <div class="col-6"><span style="color: var(--ink-muted);">Pago:</span> {{ vs.metodoPago }}</div>
                <div class="col-12"><span style="color: var(--ink-muted);">Correo:</span> {{ vs.clienteEmail || 'No registrado' }}</div>
              </div>
              <table class="sm-table mb-3" style="border: 1px solid var(--border-hairline); border-radius: 8px;">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th class="text-end">Cant.</th>
                    <th class="text-end">Precio unit.</th>
                    <th class="text-end">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  @for (d of vs.detalles; track d.idDetalle) {
                    <tr>
                      <td>{{ d.productoNombre }}</td>
                      <td class="text-end mono tabular-nums">{{ d.cantidad }}</td>
                      <td class="text-end mono tabular-nums">{{ d.precioUnitario | currency:'MXN':'symbol-narrow':'1.2-2' }}</td>
                      <td class="text-end mono tabular-nums fw-medium">{{ d.importe | currency:'MXN':'symbol-narrow':'1.2-2' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
              <div class="d-flex flex-column align-items-end gap-1 small">
                <div>Subtotal: <span class="mono tabular-nums fw-medium">{{ vs.subtotal | currency:'MXN':'symbol-narrow':'1.2-2' }}</span></div>
                <div>IVA (16%): <span class="mono tabular-nums fw-medium">{{ vs.iva | currency:'MXN':'symbol-narrow':'1.2-2' }}</span></div>
                <div class="fs-6 mt-1">
                  Total: <span class="mono tabular-nums fw-semibold" style="color: var(--accent);">{{ vs.total | currency:'MXN':'symbol-narrow':'1.2-2' }}</span>
                </div>
              </div>
            </div>
            <div class="p-3 d-flex justify-content-end gap-2" style="border-top: 1px solid var(--border-hairline);">
              <button class="btn btn-primary-sm" (click)="descargarPdf(vs)">
                <i class="bi bi-file-earmark-pdf me-1"></i> Descargar PDF
              </button>
              <button class="btn btn-ghost-sm" (click)="ventaSeleccionada.set(null)">Cerrar</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class VentasComponent implements OnInit {
  private readonly api = inject(SupermarketService);
  private readonly pdf = inject(PdfGeneratorService);

  readonly vista = signal<'pos' | 'historial'>('pos');
  readonly cargando = signal(false);
  readonly procesando = signal(false);

  readonly productos = signal<ProductoResponse[]>([]);
  readonly clientes = signal<ClienteResponse[]>([]);
  readonly ventas = signal<VentaResponse[]>([]);
  readonly carrito = signal<CartItem[]>([]);
  readonly ventaSeleccionada = signal<VentaResponse | null>(null);

  readonly busquedaProd = signal('');
  readonly busquedaFolio = signal('');
  readonly filtroCliente = signal<number | null>(null);

  readonly metodosPago: MetodoPago[] = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'];
  idClienteSeleccionado = 0;
  metodoPago: MetodoPago = 'EFECTIVO';

  readonly productosFiltrados = computed(() => {
    const q = this.busquedaProd().trim().toLowerCase();
    if (!q) return this.productos();
    return this.productos().filter(
      (p) => p.nombre.toLowerCase().includes(q) || p.codigoBarras.toLowerCase().includes(q)
    );
  });

  readonly ventasFiltradas = computed(() => {
    const q = this.busquedaFolio().trim().toLowerCase();
    if (!q) return this.ventas();
    return this.ventas().filter(
      (v) => v.folio.toLowerCase().includes(q) || v.clienteNombre.toLowerCase().includes(q)
    );
  });

  readonly subtotal = computed(() =>
    this.carrito().reduce((acc, item) => acc + Number(item.producto.precioUnitario) * item.cantidad, 0)
  );
  readonly iva = computed(() => Number((this.subtotal() * 0.16).toFixed(2)));
  readonly total = computed(() => Number((this.subtotal() + this.iva()).toFixed(2)));

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    forkJoin({
      productos: this.api.getProductos(),
      clientes: this.api.getClientes(),
      ventas: this.api.getVentas(this.filtroCliente()),
    }).subscribe({
      next: (res) => {
        this.productos.set(res.productos);
        this.clientes.set(res.clientes);
        this.ventas.set(res.ventas);
        if (!this.idClienteSeleccionado && res.clientes.length > 0) {
          this.idClienteSeleccionado = res.clientes[0].idCliente;
        }
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  cambiarFiltroCliente(val: number | null): void {
    this.filtroCliente.set(val);
    this.api.getVentas(val).subscribe({
      next: (data) => this.ventas.set(data),
      error: (err) => Swal.fire('Error', this.api.extractErrorMessage(err), 'error'),
    });
  }

  agregarAlCarrito(p: ProductoResponse): void {
    const actual = [...this.carrito()];
    const idx = actual.findIndex((i) => i.producto.idProducto === p.idProducto);
    if (idx >= 0) {
      if (actual[idx].cantidad >= p.stockActual) {
        Swal.fire('Stock insuficiente', `Solo hay ${p.stockActual} unidades disponibles de ${p.nombre}.`, 'warning');
        return;
      }
      actual[idx] = { ...actual[idx], cantidad: actual[idx].cantidad + 1 };
    } else {
      actual.push({ producto: p, cantidad: 1 });
    }
    this.carrito.set(actual);
  }

  cambiarCantidad(item: CartItem, delta: number): void {
    const nueva = item.cantidad + delta;
    if (nueva <= 0) {
      this.quitarDelCarrito(item.producto.idProducto);
      return;
    }
    if (nueva > item.producto.stockActual) {
      Swal.fire('Stock insuficiente', `Máximo disponible: ${item.producto.stockActual}.`, 'warning');
      return;
    }
    this.carrito.set(
      this.carrito().map((i) =>
        i.producto.idProducto === item.producto.idProducto ? { ...i, cantidad: nueva } : i
      )
    );
  }

  quitarDelCarrito(idProducto: number): void {
    this.carrito.set(this.carrito().filter((i) => i.producto.idProducto !== idProducto));
  }

  limpiarCarrito(): void {
    this.carrito.set([]);
  }

  registrarVenta(): void {
    if (!this.idClienteSeleccionado || this.carrito().length === 0) return;

    this.procesando.set(true);
    this.api
      .createVenta({
        idCliente: this.idClienteSeleccionado,
        metodoPago: this.metodoPago,
        detalles: this.carrito().map((i) => ({
          idProducto: i.producto.idProducto,
          cantidad: i.cantidad,
        })),
      })
      .subscribe({
        next: (venta) => {
          this.procesando.set(false);
          this.limpiarCarrito();
          Swal.fire({
            icon: 'success',
            title: `Venta ${venta.folio} registrada`,
            html: `Total cobrado: <strong>$${Number(venta.total).toFixed(2)} MXN</strong><br>
                   <small>${venta.correoEnviado ? 'Ticket enviado por correo al cliente.' : 'Venta guardada en base de datos.'}</small>`,
          });
          this.cargarDatos();
        },
        error: (err) => {
          this.procesando.set(false);
          Swal.fire('No se pudo registrar la venta', this.api.extractErrorMessage(err), 'error');
        },
      });
  }

  verDetalle(v: VentaResponse): void {
    this.ventaSeleccionada.set(v);
  }

  descargarPdf(v: VentaResponse): void {
    this.pdf.descargarTicketVenta(v);
  }

  eliminarVenta(v: VentaResponse): void {
    Swal.fire({
      title: `¿Eliminar la venta ${v.folio}?`,
      text: 'Se eliminarán también sus partidas asociadas.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteVenta(v.idVenta).subscribe({
          next: () => {
            Swal.fire({ icon: 'success', title: 'Venta eliminada', timer: 1300, showConfirmButton: false });
            this.cargarDatos();
          },
          error: (err) => Swal.fire('Error', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }
}
