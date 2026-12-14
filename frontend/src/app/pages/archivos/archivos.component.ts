import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import { ArchivoResponse, EmailRequest, ProductoResponse } from '../../models/supermarket.models';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-archivos',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Archivos y correo</h1>
        <p class="sm-page-subtitle">Respaldo de comprobantes en PostgreSQL y envío de notificaciones por SMTP</p>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-12 col-lg-7 d-flex flex-column gap-4">
        <div class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Subir archivo (hasta 5 MB)</h2>
          </div>
          <div class="sm-panel-body">
            <div class="row g-3 align-items-end">
              <div class="col-12 col-md-6">
                <label class="form-label">Archivo</label>
                <input type="file" class="form-control" (change)="onFileSelected($event)" />
              </div>
              <div class="col-12 col-md-4">
                <label class="form-label">Producto asociado (opcional)</label>
                <select class="form-select" [(ngModel)]="idProductoArchivo">
                  <option [ngValue]="null">Sin producto</option>
                  @for (p of productos(); track p.idProducto) {
                    <option [ngValue]="p.idProducto">{{ p.nombre }}</option>
                  }
                </select>
              </div>
              <div class="col-12 col-md-2">
                <button
                  class="btn btn-primary-sm w-100"
                  [disabled]="!archivoSeleccionado() || subiendo()"
                  (click)="subirArchivo()"
                >
                  {{ subiendo() ? '...' : 'Subir' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Archivos almacenados ({{ archivos().length }})</h2>
            <button class="btn btn-sm btn-ghost-sm" (click)="cargar()">Actualizar</button>
          </div>
          @if (cargando()) {
            <div class="text-center py-4 small" style="color: var(--ink-muted);">Cargando archivos...</div>
          } @else if (archivos().length === 0) {
            <div class="text-center py-4 small" style="color: var(--ink-muted);">
              Aún no se han subido archivos
            </div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>Archivo</th>
                    <th class="text-end">Tamaño</th>
                    <th>Fecha</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of archivos(); track a.idArchivo) {
                    <tr>
                      <td>
                        <div class="fw-medium">{{ a.nombreOriginal }}</div>
                        <div class="small mono" style="color: var(--ink-muted);">{{ a.tipoContenido }}</div>
                      </td>
                      <td class="text-end mono small tabular-nums">{{ formatBytes(a.tamanoBytes) }}</td>
                      <td class="small mono" style="color: var(--ink-secondary);">{{ a.fechaSubida | date:'dd/MM/yy HH:mm' }}</td>
                      <td class="text-end text-nowrap">
                        <a
                          class="btn btn-ghost-sm btn-icon-sm me-1"
                          [href]="api.getArchivoDownloadUrl(a.idArchivo, false)"
                          target="_blank"
                          title="Ver"
                        >
                          <i class="bi bi-eye"></i>
                        </a>
                        <a
                          class="btn btn-ghost-sm btn-icon-sm me-1"
                          [href]="api.getArchivoDownloadUrl(a.idArchivo, true)"
                          title="Descargar"
                        >
                          <i class="bi bi-download"></i>
                        </a>
                        <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminarArchivo(a)" title="Eliminar">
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

      <div class="col-12 col-lg-5">
        <div class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">Enviar correo por SMTP</h2>
          </div>
          <div class="sm-panel-body">
            <form (ngSubmit)="enviarCorreo()" #f="ngForm">
              <div class="mb-3">
                <label class="form-label">Destinatario</label>
                <input
                  type="email"
                  class="form-control"
                  name="para"
                  [(ngModel)]="emailForm.para"
                  required
                  placeholder="cliente@gmail.com"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Asunto</label>
                <input
                  type="text"
                  class="form-control"
                  name="asunto"
                  [(ngModel)]="emailForm.asunto"
                  required
                  placeholder="Comprobante SuperMarket Express"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Mensaje</label>
                <textarea
                  class="form-control"
                  name="mensaje"
                  [(ngModel)]="emailForm.mensaje"
                  rows="5"
                  required
                  placeholder="Escribe el contenido del correo"
                ></textarea>
              </div>
              <button type="submit" class="btn btn-primary-sm w-100" [disabled]="f.invalid || enviandoCorreo()">
                {{ enviandoCorreo() ? 'Enviando...' : 'Enviar correo' }}
              </button>
            </form>
            <div class="small mt-3 p-3 rounded" style="background: var(--bg-canvas); border: 1px solid var(--border-hairline); color: var(--ink-secondary);">
              Para envíos reales con Gmail SMTP configura <code>MAIL_ENABLED=true</code>, <code>MAIL_USER</code> y <code>MAIL_PASS</code> en <code>backend/.env</code>.
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ArchivosComponent implements OnInit {
  readonly api = inject(SupermarketService);

  readonly archivos = signal<ArchivoResponse[]>([]);
  readonly productos = signal<ProductoResponse[]>([]);
  readonly cargando = signal(false);
  readonly subiendo = signal(false);
  readonly enviandoCorreo = signal(false);
  readonly archivoSeleccionado = signal<File | null>(null);

  idProductoArchivo: number | null = null;
  emailForm: EmailRequest = {
    para: '',
    asunto: 'Notificación SuperMarket Express',
    mensaje: 'Gracias por su compra en SuperMarket Express.',
  };

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    forkJoin({
      archivos: this.api.getArchivos(),
      productos: this.api.getProductos(),
    }).subscribe({
      next: (res) => {
        this.archivos.set(res.archivos);
        this.productos.set(res.productos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.archivoSeleccionado.set(file);
  }

  subirArchivo(): void {
    const file = this.archivoSeleccionado();
    if (!file) return;
    this.subiendo.set(true);
    this.api.uploadArchivo(file, this.idProductoArchivo).subscribe({
      next: () => {
        this.subiendo.set(false);
        this.archivoSeleccionado.set(null);
        Swal.fire({ icon: 'success', title: 'Archivo subido', timer: 1400, showConfirmButton: false });
        this.cargar();
      },
      error: (err) => {
        this.subiendo.set(false);
        Swal.fire('Error al subir', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  eliminarArchivo(a: ArchivoResponse): void {
    Swal.fire({
      title: `¿Eliminar "${a.nombreOriginal}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteArchivo(a.idArchivo).subscribe({
          next: () => {
            Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1200, showConfirmButton: false });
            this.cargar();
          },
          error: (err) => Swal.fire('Error', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }

  enviarCorreo(): void {
    this.enviandoCorreo.set(true);
    this.api.enviarCorreo(this.emailForm).subscribe({
      next: (res) => {
        this.enviandoCorreo.set(false);
        Swal.fire('Correo enviado', res.detalle, 'success');
      },
      error: (err) => {
        this.enviandoCorreo.set(false);
        Swal.fire('Error al enviar correo', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
