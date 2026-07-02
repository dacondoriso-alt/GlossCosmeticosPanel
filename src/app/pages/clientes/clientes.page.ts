import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ClientesService, Cliente } from '../../services/clientes'; 
import { DashboardService } from '../../services/dashboard'; 
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { Subscription, combineLatest } from 'rxjs';
import { addIcons } from 'ionicons';
import { 
  personOutline, mailOutline, callOutline, businessOutline, calendarOutline, 
  searchOutline, ellipsisVerticalOutline, eyeOutline, swapHorizontalOutline, 
  shieldHalfOutline, peopleOutline, diamondOutline, sparklesOutline, walletOutline,
  analyticsOutline, heartOutline, timeOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-clientes',
  templateUrl: './clientes.page.html',
  styleUrls: ['./clientes.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon, CurrencyPipe]
})
export class ClientesPage implements OnInit, OnDestroy {

  private clientesService = inject(ClientesService);
  private dashboardService = inject(DashboardService); 

  busqueda: string = '';
  clientes: any[] = []; 
  clienteSeleccionado: any = null;
  menuAbiertoId: string | null = null; 
  private datosSub!: Subscription;

  constructor() {
    addIcons({
      personOutline, mailOutline, callOutline, businessOutline, calendarOutline,
      searchOutline, ellipsisVerticalOutline, eyeOutline, swapHorizontalOutline,
      shieldHalfOutline, peopleOutline, diamondOutline, sparklesOutline, walletOutline,
      analyticsOutline, heartOutline, timeOutline
    });
  }

ngOnInit() {
   
    this.datosSub = combineLatest([
      this.clientesService.obtenerClientes(), 
      this.dashboardService.getPedidos()      
    ]).subscribe({
      next: ([listaClientes, listaPedidos]: [any[], any[]]) => {
        const pedidosSeguros = Array.isArray(listaPedidos) ? listaPedidos : [];

        this.clientes = (listaClientes || []).map((cliente: any) => {
    
          const correoClienteLimpio = (cliente.email || cliente.correo || '').toLowerCase().trim();

          const pedidosDelCliente = pedidosSeguros.filter((p: any) => {
            const correoPedido = (p.clienteEmail || '').toLowerCase().trim();
            
            return correoPedido === correoClienteLimpio && correoClienteLimpio !== '';
          });

          return {
            ...cliente,
            compras: pedidosDelCliente.length, 
            historialPedidos: pedidosDelCliente.slice(0, 3) 
          };
        });

        if (this.clienteSeleccionado) {
          const actualizado = this.clientes.find(c => c.id === this.clienteSeleccionado.id);
          if (actualizado) this.clienteSeleccionado = actualizado;
        }
      },
      error: (err) => console.error('Error al procesar el cruce de datos exacto en el CRM:', err)
    });
  }
  ngOnDestroy() {
    if (this.datosSub) this.datosSub.unsubscribe();
  }

  get clientesFiltrados(): any[] {
    return this.clientes.filter(cliente => {
      const query = this.busqueda.toLowerCase().trim();
      if (!query) return true;

      const coincideNombre = cliente.nombre?.toLowerCase().includes(query) || false;
      const coincideCorreo = cliente.correo?.toLowerCase().includes(query) || false;
      const coincideTelefono = cliente.telefono?.toLowerCase().includes(query) || false;

      return coincideNombre || coincideCorreo || coincideTelefono;
    });
  }

  obtenerIniciales(nombre: string | undefined): string {
    if (!nombre) return 'AG';
    const partes = nombre.trim().split(' ');
    if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
    return partes[0].substring(0, 2).toUpperCase();
  }

  obtenerColorFondoAvatar(nombre: string | undefined): string {
    if (!nombre) return '#FF309A';
    const hashes = nombre.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const coloresLux = ['#FF69B4', '#FF85A2', '#DDA0DD', '#FFB6C1', '#F48FB1', '#CE93D8'];
    return coloresLux[hashes % coloresLux.length];
  }

  toggleMenuAcciones(id: string) {
    this.menuAbiertoId = this.menuAbiertoId === id ? null : id;
  }

  verDetalle(cliente: any) {
    this.clienteSeleccionado = cliente;
    this.menuAbiertoId = null;
  }

  async toggleEstadoCliente(id: string) {
    const target = this.clientes.find((c: any) => c.id === id);
    if (!target) return;

    const proximoEstado: 'Activo' | 'Inactivo' = target.estado === 'Activo' ? 'Inactivo' : 'Activo';

    try {
      await this.clientesService.actualizarEstadoCliente(id, proximoEstado);
    } catch (err) {
      console.error('Error al actualizar estado:', err);
    }
  }

  obtenerClaseEstado(estado: string | undefined): string {
    const est = estado?.toLowerCase().trim() || 'activo';
    if (est === 'activo') return 'status-active';
    return 'status-suspended'; 
  }

  obtenerContadorVIP(): number {
    return this.clientes.filter(c => (c.totalComprado || 0) >= 500).length;
  }

  obtenerContadorNuevos(): number {
    return Math.max(2, Math.floor(this.clientes.length * 0.12)); 
  }

  calcularInversionTotalGeneral(): number {
    return this.clientes.reduce((acc, c) => acc + (c.totalComprado || 0), 0);
  }
}