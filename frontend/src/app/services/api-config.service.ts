import { Injectable, signal } from '@angular/core';

export const RENDER_BASE_URL = 'https://avance-proyecto-bbok.onrender.com';
export const LOCAL_BASE_URL = 'http://localhost:8081';
const STORAGE_KEY = 'supermarket_api_base_url';

@Injectable({ providedIn: 'root' })
export class ApiConfigService {
  private readonly _baseUrl = signal<string>(this.loadInitialUrl());
  readonly baseUrl = this._baseUrl.asReadonly();

  private loadInitialUrl(): string {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && saved.trim()) {
        return saved.replace(/\/+$/, '');
      }
      if (
        typeof window !== 'undefined' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        return RENDER_BASE_URL;
      }
    } catch {
      // Ignore storage access errors
    }
    return LOCAL_BASE_URL;
  }

  get apiUrl(): string {
    return `${this._baseUrl()}/api`;
  }

  get swaggerUrl(): string {
    return `${this._baseUrl()}/swagger-ui/index.html`;
  }

  setBaseUrl(url: string): void {
    const clean = url.trim().replace(/\/+$/, '');
    this._baseUrl.set(clean);
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch {
      // Ignore storage access errors
    }
  }

  useLocal(): void {
    this.setBaseUrl(LOCAL_BASE_URL);
  }

  useRender(): void {
    this.setBaseUrl(RENDER_BASE_URL);
  }

  isLocal(): boolean {
    return this._baseUrl().includes('localhost') || this._baseUrl().includes('127.0.0.1');
  }
}
