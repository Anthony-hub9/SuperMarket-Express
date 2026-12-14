import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { ClienteRequest, ClienteResponse } from '../../models/supermarket.models';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Clientes</h1>
        <p class="sm-page-subtitle">Padrón de clientes para facturación y tickets digitales</p>
      </div>
      <button class="btn btn-primary-sm" (click)="abrirNuevo()">
        <i class="bi bi-plus-lg me-1"></i> Nuevo cliente
      </button>
    </div>

    <div class="row g-4">
      <div class="col-12 col-lg-8">
        <div class="sm-panel">
          @if (cargando()) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">Cargando clientes...</div>
          } @else if (clientes().length === 0) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">No hay clientes registrados</div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>RFC / CURP</th>
                    <th>Nombre completo</th>
                    <th>Contacto</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of clientes(); track c.idCliente) {
                    <tr>
                      <td><span class="sm-code">{{ c.rfcOCurp }}</span></td>
                      <td class="fw-medium">
                        {{ c.nombre }} {{ c.apellidoPaterno }} {{ c.apellidoMaterno || '' }}
                      </td>
                      <td class="small" style="color: var(--ink-secondary);">
                        <div class="mono">{{ c.telefono || '—' }}</div>
                        <div>{{ c.email || '—' }}</div>
                      </td>
                      <td class="text-end text-nowrap">
                        <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="editar(c)" title="Editar">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminar(c)" title="Eliminar">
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

      <div class="col-12 col-lg-4">
        <div class="sm-panel">
          <div class="sm-panel-header">
            <h2 class="sm-panel-title">
              {{ editandoId() ? 'Editar cliente #' + editandoId() : 'Registrar cliente' }}
            </h2>
          </div>
          <div class="sm-panel-body">
            <form (ngSubmit)="guardar()" #f="ngForm">
              <div class="mb-3">
                <label class="form-label">RFC o CURP</label>
                <input
                  type="text"
                  class="form-control mono text-uppercase"
                  name="rfcOCurp"
                  [(ngModel)]="form.rfcOCurp"
                  required
                  maxlength="18"
                  placeholder="LOPE950312HDF"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Nombre(s)</label>
                <input type="text" class="form-control" name="nombre" [(ngModel)]="form.nombre" required maxlength="60" />
              </div>
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label class="form-label">Apellido paterno</label>
                  <input
                    type="text"
                    class="form-control"
                    name="apellidoPaterno"
                    [(ngModel)]="form.apellidoPaterno"
                    required
                    maxlength="60"
                  />
                </div>
                <div class="col-6">
                  <label class="form-label">Apellido materno</label>
                  <input
                    type="text"
                    class="form-control"
                    name="apellidoMaterno"
                    [(ngModel)]="form.apellidoMaterno"
                    maxlength="60"
                  />
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label">Teléfono</label>
                <input type="text" class="form-control mono" name="telefono" [(ngModel)]="form.telefono" maxlength="15" />
              </div>
              <div class="mb-4">
                <label class="form-label">Correo electrónico</label>
                <input
                  type="email"
                  class="form-control"
                  name="email"
                  [(ngModel)]="form.email"
                  maxlength="100"
                  placeholder="cliente@correo.com"
                />
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary-sm flex-grow-1" [disabled]="f.invalid || guardando()">
                  {{ editandoId() ? 'Guardar cambios' : 'Guardar cliente' }}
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
export class ClientesComponent implements OnInit {
  private readonly api = inject(SupermarketService);

  readonly clientes = signal<ClienteResponse[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly editandoId = signal<number | null>(null);

  form: ClienteRequest = this.emptyForm();

  private emptyForm(): ClienteRequest {
    return {
      rfcOCurp: '',
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      telefono: '',
      email: '',
    };
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.api.getClientes().subscribe({
      next: (data) => {
        this.clientes.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  abrirNuevo(): void {
    this.editandoId.set(null);
    this.form = this.emptyForm();
  }

  editar(c: ClienteResponse): void {
    this.editandoId.set(c.idCliente);
    this.form = {
      rfcOCurp: c.rfcOCurp,
      nombre: c.nombre,
      apellidoPaterno: c.apellidoPaterno,
      apellidoMaterno: c.apellidoMaterno ?? '',
      telefono: c.telefono ?? '',
      email: c.email ?? '',
    };
  }

  guardar(): void {
    this.guardando.set(true);
    const payload: ClienteRequest = {
      rfcOCurp: this.form.rfcOCurp.trim().toUpperCase(),
      nombre: this.form.nombre.trim(),
      apellidoPaterno: this.form.apellidoPaterno.trim(),
      apellidoMaterno: this.form.apellidoMaterno?.trim() || null,
      telefono: this.form.telefono?.trim() || null,
      email: this.form.email?.trim() || null,
    };
    const id = this.editandoId();
    const obs = id ? this.api.updateCliente(id, payload) : this.api.createCliente(payload);

    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        Swal.fire({
          icon: 'success',
          title: id ? 'Cliente actualizado' : 'Cliente registrado',
          timer: 1400,
          showConfirmButton: false,
        });
        this.abrirNuevo();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  eliminar(c: ClienteResponse): void {
    Swal.fire({
      title: `¿Eliminar a "${c.nombre} ${c.apellidoPaterno}"?`,
      text: 'No se podrá eliminar si tiene ventas registradas.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteCliente(c.idCliente).subscribe({
          next: () => {
            Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1200, showConfirmButton: false });
            this.cargar();
          },
          error: (err) => Swal.fire('No se pudo eliminar', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }
}
