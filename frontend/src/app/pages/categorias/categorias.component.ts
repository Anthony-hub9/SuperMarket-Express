import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { CategoriaRequest, CategoriaResponse } from '../../models/supermarket.models';
import { SupermarketService } from '../../services/supermarket.service';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sm-page-header">
      <div>
        <h1 class="sm-page-title">Categorías</h1>
        <p class="sm-page-subtitle">Familias y departamentos del catálogo de productos</p>
      </div>
      <div class="d-flex align-items-center gap-3">
        <div class="form-check form-switch mb-0">
          <input
            class="form-check-input"
            type="checkbox"
            id="soloActivasCheck"
            [ngModel]="soloActivas()"
            (ngModelChange)="toggleSoloActivas($event)"
          />
          <label class="form-check-label small" for="soloActivasCheck">Solo activas</label>
        </div>
        <button class="btn btn-primary-sm" (click)="abrirNuevo()">
          <i class="bi bi-plus-lg me-1"></i> Nueva categoría
        </button>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-12 col-lg-8">
        <div class="sm-panel">
          @if (cargando()) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">Cargando categorías...</div>
          } @else if (categorias().length === 0) {
            <div class="text-center py-5 small" style="color: var(--ink-muted);">No hay categorías registradas</div>
          } @else {
            <div class="table-responsive">
              <table class="sm-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th class="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (cat of categorias(); track cat.idCategoria) {
                    <tr>
                      <td class="mono small" style="color: var(--ink-muted);">#{{ cat.idCategoria }}</td>
                      <td class="fw-medium">{{ cat.nombre }}</td>
                      <td class="small" style="color: var(--ink-secondary);">{{ cat.descripcion || '—' }}</td>
                      <td>
                        <span class="sm-tag" [class.sm-tag-ok]="cat.estado">
                          {{ cat.estado ? 'Activa' : 'Inactiva' }}
                        </span>
                      </td>
                      <td class="text-end text-nowrap">
                        <button class="btn btn-ghost-sm btn-icon-sm me-1" (click)="editar(cat)" title="Editar">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-danger-ghost btn-icon-sm" (click)="eliminar(cat)" title="Eliminar">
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
              {{ editandoId() ? 'Editar categoría #' + editandoId() : 'Registrar categoría' }}
            </h2>
          </div>
          <div class="sm-panel-body">
            <form (ngSubmit)="guardar()" #f="ngForm">
              <div class="mb-3">
                <label class="form-label">Nombre</label>
                <input
                  type="text"
                  class="form-control"
                  name="nombre"
                  [(ngModel)]="form.nombre"
                  required
                  maxlength="50"
                  placeholder="Bebidas y jugos"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Descripción</label>
                <textarea
                  class="form-control"
                  name="descripcion"
                  [(ngModel)]="form.descripcion"
                  rows="3"
                  maxlength="255"
                  placeholder="Descripción breve"
                ></textarea>
              </div>
              <div class="form-check form-switch mb-4">
                <input class="form-check-input" type="checkbox" id="catEstado" name="estado" [(ngModel)]="form.estado" />
                <label class="form-check-label small" for="catEstado">Categoría activa</label>
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary-sm flex-grow-1" [disabled]="f.invalid || guardando()">
                  {{ editandoId() ? 'Guardar cambios' : 'Guardar categoría' }}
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
export class CategoriasComponent implements OnInit {
  private readonly api = inject(SupermarketService);

  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly soloActivas = signal(false);
  readonly editandoId = signal<number | null>(null);

  form: CategoriaRequest = { nombre: '', descripcion: '', estado: true };

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.api.getCategorias(this.soloActivas()).subscribe({
      next: (data) => {
        this.categorias.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        Swal.fire('Error', this.api.extractErrorMessage(err), 'error');
      },
    });
  }

  toggleSoloActivas(valor: boolean): void {
    this.soloActivas.set(valor);
    this.cargar();
  }

  abrirNuevo(): void {
    this.editandoId.set(null);
    this.form = { nombre: '', descripcion: '', estado: true };
  }

  editar(cat: CategoriaResponse): void {
    this.editandoId.set(cat.idCategoria);
    this.form = {
      nombre: cat.nombre,
      descripcion: cat.descripcion ?? '',
      estado: cat.estado,
    };
  }

  guardar(): void {
    this.guardando.set(true);
    const id = this.editandoId();
    const obs = id ? this.api.updateCategoria(id, this.form) : this.api.createCategoria(this.form);

    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        Swal.fire({
          icon: 'success',
          title: id ? 'Categoría actualizada' : 'Categoría creada',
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

  eliminar(cat: CategoriaResponse): void {
    Swal.fire({
      title: `¿Eliminar "${cat.nombre}"?`,
      text: 'No se podrá eliminar si tiene productos asociados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#b91c1c',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.deleteCategoria(cat.idCategoria).subscribe({
          next: () => {
            Swal.fire({ icon: 'success', title: 'Eliminada', timer: 1200, showConfirmButton: false });
            this.cargar();
          },
          error: (err) => Swal.fire('No se pudo eliminar', this.api.extractErrorMessage(err), 'error'),
        });
      }
    });
  }
}
