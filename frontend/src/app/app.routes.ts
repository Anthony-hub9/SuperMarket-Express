import { Routes } from '@angular/router';
import { ArchivosComponent } from './pages/archivos/archivos.component';
import { CategoriasComponent } from './pages/categorias/categorias.component';
import { ClientesComponent } from './pages/clientes/clientes.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProductosComponent } from './pages/productos/productos.component';
import { ProveedoresComponent } from './pages/proveedores/proveedores.component';
import { VentasComponent } from './pages/ventas/ventas.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, title: 'Panel General | SuperMarket Express' },
  { path: 'ventas', component: VentasComponent, title: 'Ventas (POS) | SuperMarket Express' },
  { path: 'productos', component: ProductosComponent, title: 'Productos | SuperMarket Express' },
  { path: 'categorias', component: CategoriasComponent, title: 'Categorías | SuperMarket Express' },
  { path: 'proveedores', component: ProveedoresComponent, title: 'Proveedores | SuperMarket Express' },
  { path: 'clientes', component: ClientesComponent, title: 'Clientes | SuperMarket Express' },
  { path: 'archivos', component: ArchivosComponent, title: 'Archivos y Correos | SuperMarket Express' },
  { path: '**', redirectTo: 'dashboard' },
];
