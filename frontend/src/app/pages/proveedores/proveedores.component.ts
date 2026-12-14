import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { ProveedorRequest, ProveedorResponse } from '../../models/supermarket.models';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Proveedores</h1>
        <p class="sm-page-subtitle">Directorio de mayoristas y datos fiscales</p>
      </div>
      <button class="btn btn-primary-sm" (click)="abrirNuevo()">
        <i class="bi bi-plus-lg me-1"></i> Nuevo proveedor
      </button>
    </div>

    <div class="row g-4">
      <div class="col-12 col-lg-8">
        <div class="sm-panel">
          @if (cargando()) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">Cargando proveedores...</div>
          } @else if (proveedores().length === 0) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">No hay proveedores registrados</div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>RFC</th>
                    <th>Razón social</th>
                    <th>Contacto</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (prov of proveedores(); track prov.idProveedor) {
                    <tr>
                      <td><span class="sm-code">{{ prov.rfc }}</span></td>
                      <td>
                        <div class="fw-medium">{{ prov.razonSocial }}</div>
                        <div class="small" style="color: var(--ink-muted);">{{ prov.direccion || 'Sin dirección' }}</div>
                      </td>
                      <td class="small" style="color: var(--ink-secondary);">
                        <div class="mono">{{ prov.telefono }}</div>
                        <div>{{ prov.email }}</div>
                      </td>
                      <td class="text-end text-nowrap">
                        <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="editar(prov)" title="Editar">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminar(prov)" title="Eliminar">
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
              {{ editandoId() ? 'Editar proveedor #' + editandoId() : 'Registrar proveedor' }}
            </h2>
          </div>
          <div class="sm-panel-body">
            <form (ngSubmit)="guardar()" #f="ngForm">
              <div class="mb-3">
                <label class="form-label">RFC (12 a 13 caracteres)</label>
                <input
                  type="text"
                  class="form-control mono text-uppercase"
                  name="rfc"
                  [(ngModel)]="form.rfc"
                  required
                  minlength="12"
                  maxlength="13"
                  placeholder="SAB900101ABC"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Razón social</label>
                <input
                  type="text"
                  class="form-control"
                  name="razonSocial"
                  [(ngModel)]="form.razonSocial"
                  required
                  maxlength="100"
                  placeholder="Sabritas S. de R.L. de C.V."
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Teléfono</label>
                <input
                  type="text"
                  class="form-control mono"
                  name="telefono"
                  [(ngModel)]="form.telefono"
                  required
                  maxlength="15"
                  placeholder="5552223344"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Correo electrónico</label>
                <input
                  type="email"
                  class="form-control"
                  name="email"
                  [(ngModel)]="form.email"
                  required
                  maxlength="100"
                  placeholder="pedidos@proveedor.com"
                />
              </div>
              <div class="mb-4">
                <label class="form-label">Dirección</label>
                <input
                  type="text"
                  class="form-control"
                  name="direccion"
                  [(ngModel)]="form.direccion"
                  maxlength="200"
                  placeholder="Av. Industria 450, CDMX"
                />
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary-sm flex-grow-1" [disabled]="f.invalid || guardando()">
                  {{ editandoId() ? 'Guardar cambios' : 'Guardar proveedor' }}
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
export class ProveedoresComponent implements OnInit {
  private readonly api = inject(SupermarketService);

  readonly proveedores = signal<ProveedorResponse[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly editandoId = signal<number | null>(null);

  form: ProveedorRequest = this.emptyForm();

  private emptyForm(): ProveedorRequest {
    return { rfc: '', razonSocial: '', telefono: '', email: '', direccion: '' };
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.api.getProveedores().subscribe({
      next: (data) => {
        this.proveedores.set(data);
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

  editar(prov: ProveedorResponse): void {
    this.editandoId.set(prov.idProveedor);
    this.form = {
      rfc: prov.rfc,
      razonSocial: prov.razonSocial,
      telefono: prov.telefono,
      email: prov.email,
      direccion: prov.direccion ?? '',
    };
  }

  guardar(): void {
    this.guardando.set(true);
    const payload: ProveedorRequest = {
      ...this.form,
      rfc: this.form.rfc.trim().toUpperCase(),
    };
    const id = this.editandoId();
    const obs = id ? this.api.updateProveedor(id, payload) : this.api.createProveedor(payload);

    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        Swal.fire({
          icon: 'success',
          title: id ? 'Proveedor actualizado' : 'Proveedor registrado',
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

  eliminar(prov: ProveedorResponse): void {
    Swal.fire({
      title: `¿Eliminar a "${prov.razonSocial}"?`,
      text: 'No se podrá eliminar si tiene productos asociados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteProveedor(prov.idProveedor).subscribe({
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
