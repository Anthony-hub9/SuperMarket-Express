export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export interface ApiError {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export interface CategoriaRequest {
  nombre: string;
  descripcion?: string | null;
  estado: boolean;
}

export interface CategoriaResponse {
  idCategoria: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface ProveedorRequest {
  rfc: string;
  razonSocial: string;
  telefono: string;
  email: string;
  direccion?: string | null;
}

export interface ProveedorResponse {
  idProveedor: number;
  rfc: string;
  razonSocial: string;
  telefono: string;
  email: string;
  direccion: string | null;
}

export interface ProductoRequest {
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
  stockActual: number;
  stockMinimo: number;
  idCategoria: number;
  idProveedor: number;
}

export interface ProductoResponse {
  idProducto: number;
  codigoBarras: string;
  nombre: string;
  precioUnitario: number;
  stockActual: number;
  stockMinimo: number;
  stockBajo: boolean;
  idCategoria: number;
  categoriaNombre: string;
  idProveedor: number;
  proveedorRazonSocial: string;
}

export interface ClienteRequest {
  rfcOCurp: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  telefono?: string | null;
  email?: string | null;
}

export interface ClienteResponse {
  idCliente: number;
  rfcOCurp: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  telefono: string | null;
  email: string | null;
}

export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';

export interface VentaItemRequest {
  idProducto: number;
  cantidad: number;
}

export interface VentaCreateRequest {
  idCliente: number;
  metodoPago: MetodoPago;
  detalles: VentaItemRequest[];
}

export interface VentaDetalleResponse {
  idDetalle: number;
  idProducto: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  importe: number;
}

export interface VentaResponse {
  idVenta: number;
  folio: string;
  fechaRegistro: string;
  subtotal: number;
  iva: number;
  total: number;
  metodoPago: MetodoPago;
  idCliente: number;
  clienteNombre: string;
  clienteEmail: string | null;
  correoEnviado: boolean;
  detalles: VentaDetalleResponse[];
}

export interface ArchivoResponse {
  idArchivo: number;
  nombreOriginal: string;
  tipoContenido: string;
  tamanoBytes: number;
  fechaSubida: string;
  idProducto: number | null;
  urlDescarga: string;
}

export interface EmailRequest {
  para: string;
  asunto: string;
  mensaje: string;
}

export interface EmailResponse {
  enviado: boolean;
  destinatario: string;
  detalle: string;
}
