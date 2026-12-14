import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiError,
  ArchivoResponse,
  CategoriaRequest,
  CategoriaResponse,
  ClienteRequest,
  ClienteResponse,
  EmailRequest,
  EmailResponse,
  HealthResponse,
  ProductoRequest,
  ProductoResponse,
  ProveedorRequest,
  ProveedorResponse,
  VentaCreateRequest,
  VentaResponse,
} from '../models/supermarket.models';
import { ApiConfigService } from './api-config.service';

@Injectable({ providedIn: 'root' })
export class SupermarketService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfigService);

  private get api(): string {
    return this.config.apiUrl;
  }

  // --- Estado ---
  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.api}/health`);
  }

  // --- Categorías ---
  getCategorias(soloActivas = false): Observable<CategoriaResponse[]> {
    let params = new HttpParams();
    if (soloActivas) {
      params = params.set('soloActivas', 'true');
    }
    return this.http.get<CategoriaResponse[]>(`${this.api}/categorias`, { params });
  }

  createCategoria(req: CategoriaRequest): Observable<CategoriaResponse> {
    return this.http.post<CategoriaResponse>(`${this.api}/categorias`, req);
  }

  updateCategoria(id: number, req: CategoriaRequest): Observable<CategoriaResponse> {
    return this.http.put<CategoriaResponse>(`${this.api}/categorias/${id}`, req);
  }

  deleteCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/categorias/${id}`);
  }

  // --- Proveedores ---
  getProveedores(): Observable<ProveedorResponse[]> {
    return this.http.get<ProveedorResponse[]>(`${this.api}/proveedores`);
  }

  createProveedor(req: ProveedorRequest): Observable<ProveedorResponse> {
    return this.http.post<ProveedorResponse>(`${this.api}/proveedores`, req);
  }

  updateProveedor(id: number, req: ProveedorRequest): Observable<ProveedorResponse> {
    return this.http.put<ProveedorResponse>(`${this.api}/proveedores/${id}`, req);
  }

  deleteProveedor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/proveedores/${id}`);
  }

  // --- Productos ---
  getProductos(filtros?: {
    idCategoria?: number | null;
    idProveedor?: number | null;
    soloStockBajo?: boolean;
  }): Observable<ProductoResponse[]> {
    let params = new HttpParams();
    if (filtros?.idCategoria) {
      params = params.set('idCategoria', String(filtros.idCategoria));
    }
    if (filtros?.idProveedor) {
      params = params.set('idProveedor', String(filtros.idProveedor));
    }
    if (filtros?.soloStockBajo) {
      params = params.set('soloStockBajo', 'true');
    }
    return this.http.get<ProductoResponse[]>(`${this.api}/productos`, { params });
  }

  getProductoByCodigo(codigoBarras: string): Observable<ProductoResponse> {
    return this.http.get<ProductoResponse>(`${this.api}/productos/codigo/${encodeURIComponent(codigoBarras)}`);
  }

  createProducto(req: ProductoRequest): Observable<ProductoResponse> {
    return this.http.post<ProductoResponse>(`${this.api}/productos`, req);
  }

  updateProducto(id: number, req: ProductoRequest): Observable<ProductoResponse> {
    return this.http.put<ProductoResponse>(`${this.api}/productos/${id}`, req);
  }

  adjustStock(id: number, delta: number): Observable<ProductoResponse> {
    return this.http.patch<ProductoResponse>(`${this.api}/productos/${id}/stock`, { delta });
  }

  deleteProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/productos/${id}`);
  }

  // --- Clientes ---
  getClientes(): Observable<ClienteResponse[]> {
    return this.http.get<ClienteResponse[]>(`${this.api}/clientes`);
  }

  createCliente(req: ClienteRequest): Observable<ClienteResponse> {
    return this.http.post<ClienteResponse>(`${this.api}/clientes`, req);
  }

  updateCliente(id: number, req: ClienteRequest): Observable<ClienteResponse> {
    return this.http.put<ClienteResponse>(`${this.api}/clientes/${id}`, req);
  }

  deleteCliente(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/clientes/${id}`);
  }

  // --- Ventas ---
  getVentas(idCliente?: number | null): Observable<VentaResponse[]> {
    let params = new HttpParams();
    if (idCliente) {
      params = params.set('idCliente', String(idCliente));
    }
    return this.http.get<VentaResponse[]>(`${this.api}/ventas`, { params });
  }

  getVentaByFolio(folio: string): Observable<VentaResponse> {
    return this.http.get<VentaResponse>(`${this.api}/ventas/folio/${encodeURIComponent(folio)}`);
  }

  createVenta(req: VentaCreateRequest): Observable<VentaResponse> {
    return this.http.post<VentaResponse>(`${this.api}/ventas`, req);
  }

  deleteVenta(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/ventas/${id}`);
  }

  // --- Archivos ---
  getArchivos(idProducto?: number | null): Observable<ArchivoResponse[]> {
    let params = new HttpParams();
    if (idProducto) {
      params = params.set('idProducto', String(idProducto));
    }
    return this.http.get<ArchivoResponse[]>(`${this.api}/archivos`, { params });
  }

  uploadArchivo(file: File, idProducto?: number | null): Observable<ArchivoResponse> {
    const formData = new FormData();
    formData.append('file', file);
    let params = new HttpParams();
    if (idProducto) {
      params = params.set('idProducto', String(idProducto));
    }
    return this.http.post<ArchivoResponse>(`${this.api}/archivos`, formData, { params });
  }

  getArchivoDownloadUrl(idArchivo: number, attachment = false): string {
    return `${this.api}/archivos/${idArchivo}/descargar?attachment=${attachment}`;
  }

  deleteArchivo(idArchivo: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/archivos/${idArchivo}`);
  }

  // --- Notificaciones ---
  enviarCorreo(req: EmailRequest): Observable<EmailResponse> {
    return this.http.post<EmailResponse>(`${this.api}/notificaciones/correo`, req);
  }

  // --- Helper de errores ---
  extractErrorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'No se pudo conectar con el servidor API. Verifica que el backend esté encendido o cambia entre Local y Render.';
      }
      const body = err.error as ApiError | undefined;
      if (body?.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
        const detalles = Object.entries(body.fieldErrors)
          .map(([campo, msg]) => `• ${campo}: ${msg}`)
          .join('\n');
        return `${body.message ?? 'Error de validación'}\n${detalles}`;
      }
      if (body?.message) {
        return body.message;
      }
      return `Error HTTP ${err.status}: ${err.statusText || 'Solicitud fallida'}`;
    }
    return 'Ocurrió un error inesperado.';
  }
}
