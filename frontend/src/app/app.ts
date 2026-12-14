import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiConfigService } from './services/api-config.service';
import { SupermarketService } from './services/supermarket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly config = inject(ApiConfigService);
  private readonly api = inject(SupermarketService);

  readonly apiEstado = signal<'checking' | 'up' | 'down'>('checking');
  readonly menuMovilAbierto = signal(false);

  ngOnInit(): void {
    this.verificarConexion();
  }

  verificarConexion(): void {
    this.apiEstado.set('checking');
    this.api.getHealth().subscribe({
      next: () => this.apiEstado.set('up'),
      error: () => this.apiEstado.set('down'),
    });
  }

  usarLocal(): void {
    this.config.useLocal();
    this.verificarConexion();
  }

  usarRender(): void {
    this.config.useRender();
    this.verificarConexion();
  }

  cerrarMenuMovil(): void {
    this.menuMovilAbierto.set(false);
  }
}
