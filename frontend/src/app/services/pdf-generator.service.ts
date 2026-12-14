import { Injectable } from '@angular/core';
import { ProductoResponse, VentaResponse } from '../models/supermarket.models';

/**
 * Generador nativo de documentos PDF 1.4 (sin dependencias externas)
 * con soporte WinAnsiEncoding para acentos y caracteres en español.
 */
@Injectable({ providedIn: 'root' })
export class PdfGeneratorService {
  descargarTicketVenta(venta: VentaResponse): void {
    const ops: string[] = [];
    let y = 780;

    // Encabezado
    ops.push(this.text(50, y, 'SUPERMARKET EXPRESS', 'F2', 16));
    ops.push(this.text(420, y, `FOLIO: ${venta.folio}`, 'F3', 11));
    y -= 18;
    ops.push(this.text(50, y, 'Comprobante de Venta - Sistema de Inventario y Caja', 'F1', 10));
    y -= 14;
    ops.push(this.line(50, y, 545, y));
    y -= 20;

    // Metadatos
    const fecha = this.formatDate(venta.fechaRegistro);
    ops.push(this.text(50, y, `Fecha: ${fecha}`, 'F1', 10));
    ops.push(this.text(320, y, `Metodo de pago: ${venta.metodoPago}`, 'F1', 10));
    y -= 16;
    ops.push(this.text(50, y, `Cliente: ${venta.clienteNombre}`, 'F1', 10));
    ops.push(this.text(320, y, `Correo: ${venta.clienteEmail || 'No registrado'}`, 'F1', 10));
    y -= 22;

    // Encabezado de tabla
    ops.push(this.rectFill(50, y - 6, 495, 20, 0.94, 0.95, 0.94));
    ops.push(this.text(58, y, 'Producto', 'F2', 10));
    ops.push(this.text(310, y, 'Cant.', 'F2', 10));
    ops.push(this.text(370, y, 'P. Unitario', 'F2', 10));
    ops.push(this.text(465, y, 'Importe', 'F2', 10));
    y -= 24;

    // Partidas
    for (const d of venta.detalles) {
      const nombre = this.truncate(d.productoNombre, 42);
      ops.push(this.text(58, y, nombre, 'F1', 10));
      ops.push(this.text(318, y, String(d.cantidad), 'F3', 10));
      ops.push(this.text(372, y, this.money(d.precioUnitario), 'F3', 10));
      ops.push(this.text(465, y, this.money(d.importe), 'F3', 10));
      y -= 18;
      ops.push(this.line(50, y + 6, 545, y + 6, 0.88));
    }

    y -= 12;
    ops.push(this.text(370, y, 'Subtotal:', 'F1', 10));
    ops.push(this.text(465, y, this.money(venta.subtotal), 'F3', 10));
    y -= 16;
    ops.push(this.text(370, y, 'IVA (16%):', 'F1', 10));
    ops.push(this.text(465, y, this.money(venta.iva), 'F3', 10));
    y -= 20;
    ops.push(this.line(365, y + 14, 545, y + 14));
    ops.push(this.text(370, y, 'TOTAL MXN:', 'F2', 12));
    ops.push(this.text(465, y, this.money(venta.total), 'F2', 12));

    // Pie de página
    ops.push(this.line(50, 75, 545, 75, 0.85));
    ops.push(this.text(50, 58, 'Gracias por su compra en SuperMarket Express (IPN - ESCOM).', 'F1', 9));

    const bytes = this.buildSinglePagePdf(ops.join('\n'));
    this.triggerDownload(bytes, `Ticket_${venta.folio}.pdf`);
  }

  descargarReporteInventario(productos: ProductoResponse[]): void {
    const ops: string[] = [];
    let y = 780;
    const hoy = new Date().toLocaleString('es-MX');

    ops.push(this.text(50, y, 'SUPERMARKET EXPRESS - REPORTE DE INVENTARIO', 'F2', 14));
    y -= 16;
    ops.push(this.text(50, y, `Generado: ${hoy}   |   Total de productos: ${productos.length}`, 'F1', 9.5));
    y -= 12;
    ops.push(this.line(50, y, 545, y));
    y -= 22;

    // Tabla
    ops.push(this.rectFill(50, y - 6, 495, 20, 0.94, 0.95, 0.94));
    ops.push(this.text(56, y, 'Codigo', 'F2', 9.5));
    ops.push(this.text(145, y, 'Producto', 'F2', 9.5));
    ops.push(this.text(345, y, 'Categoria', 'F2', 9.5));
    ops.push(this.text(435, y, 'Precio', 'F2', 9.5));
    ops.push(this.text(500, y, 'Stock', 'F2', 9.5));
    y -= 22;

    let valorTotal = 0;
    let alertas = 0;

    for (const p of productos.slice(0, 32)) {
      valorTotal += Number(p.precioUnitario) * p.stockActual;
      if (p.stockBajo) alertas++;

      ops.push(this.text(56, y, this.truncate(p.codigoBarras, 14), 'F3', 8.5));
      ops.push(this.text(145, y, this.truncate(p.nombre, 33), 'F1', 9));
      ops.push(this.text(345, y, this.truncate(p.categoriaNombre, 15), 'F1', 8.5));
      ops.push(this.text(435, y, this.money(p.precioUnitario), 'F3', 9));
      ops.push(this.text(502, y, `${p.stockActual}${p.stockBajo ? ' (!)' : ''}`, 'F3', 9));
      y -= 17;
      ops.push(this.line(50, y + 6, 545, y + 6, 0.9));
    }

    y -= 14;
    ops.push(this.text(50, y, `Productos con stock bajo: ${alertas}`, 'F2', 10));
    ops.push(this.text(330, y, `Valor total inventario: ${this.money(valorTotal)} MXN`, 'F2', 10));

    ops.push(this.line(50, 75, 545, 75, 0.85));
    ops.push(this.text(50, 58, 'Documento generado automaticamente desde SuperMarket Express.', 'F1', 9));

    const bytes = this.buildSinglePagePdf(ops.join('\n'));
    const fechaSlug = new Date().toISOString().slice(0, 10);
    this.triggerDownload(bytes, `Reporte_Inventario_${fechaSlug}.pdf`);
  }

  private text(x: number, y: number, str: string, font: 'F1' | 'F2' | 'F3', size: number): string {
    return `BT /${font} ${size} Tf 0 0 0 rg 1 0 0 1 ${x} ${y} Tm (${this.escapePdfText(str)}) Tj ET`;
  }

  private line(x1: number, y1: number, x2: number, y2: number, gray = 0.7): string {
    return `${gray} G 0.7 w ${x1} ${y1} m ${x2} ${y2} l S 0 G`;
  }

  private rectFill(x: number, y: number, w: number, h: number, r: number, g: number, b: number): string {
    return `${r} ${g} ${b} rg ${x} ${y} ${w} ${h} re f 0 0 0 rg`;
  }

  private escapePdfText(input: string): string {
    // Convierte a WinAnsi (Latin-1 básico) y escapa paréntesis/backslashes
    let out = '';
    for (let i = 0; i < input.length; i++) {
      const code = input.charCodeAt(i);
      if (code === 0x28 || code === 0x29 || code === 0x5c) {
        out += '\\' + input[i];
      } else if (code >= 32 && code <= 126) {
        out += input[i];
      } else if (code >= 160 && code <= 255) {
        out += '\\' + code.toString(8).padStart(3, '0');
      } else {
        out += ' ';
      }
    }
    return out;
  }

  private buildSinglePagePdf(contentStream: string): Uint8Array {
    const encoder = new TextEncoder();
    const objects: string[] = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
      '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n',
      `7 0 obj\n<< /Length ${encoder.encode(contentStream).length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    ];

    const chunks: Uint8Array[] = [];
    const header = encoder.encode('%PDF-1.4\n');
    chunks.push(header);
    let offset = header.length;

    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(offset);
      const bytes = encoder.encode(obj);
      chunks.push(bytes);
      offset += bytes.length;
    }

    const xrefStart = offset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    chunks.push(encoder.encode(xref + trailer));

    const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    const result = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of chunks) {
      result.set(c, pos);
      pos += c.length;
    }
    return result;
  }

  private triggerDownload(bytes: Uint8Array, filename: string): void {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private money(val: number): string {
    return `$${Number(val || 0).toFixed(2)}`;
  }

  private formatDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('es-MX');
  }

  private truncate(str: string, max: number): string {
    if (!str) return '';
    return str.length > max ? str.slice(0, max - 1) + '.' : str;
  }
}
