import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, TitleCasePipe } from '@angular/common';
import { DashboardService } from '../../services/dashboard';

import { IonContent, IonIcon, IonSearchbar, IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton } from '@ionic/angular/standalone';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { 
  personOutline, mapOutline, timeOutline, archiveOutline, carOutline, 
  storefrontOutline, checkmarkCircleOutline, cardOutline, receiptOutline, 
  cashOutline, filterOutline, businessOutline, sparklesOutline, alertCircleOutline,
  closeCircleOutline, printOutline, chatbubbleEllipsesOutline, eyeOutline, wifiOutline,
  calendarOutline, layersOutline, closeOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.page.html',
  styleUrls: ['./pedidos.page.scss'],
  standalone: true,
 
  imports: [
    CommonModule, CurrencyPipe, TitleCasePipe, IonContent, IonIcon, 
    IonSearchbar, FormsModule, IonModal, IonHeader, IonToolbar, 
    IonTitle, IonButtons, IonButton
  ]
})
export class PedidosPage implements OnInit {

  private dashboardService = inject(DashboardService);

  // Iconos
  personOutline = personOutline; mapOutline = mapOutline; timeOutline = timeOutline;
  archiveOutline = archiveOutline; carOutline = carOutline; storefrontOutline = storefrontOutline;
  checkmarkCircleOutline = checkmarkCircleOutline; cardOutline = cardOutline; receiptOutline = receiptOutline;
  cashOutline = cashOutline; filterOutline = filterOutline; businessOutline = businessOutline;
  sparklesOutline = sparklesOutline; alertCircleOutline = alertCircleOutline; closeCircleOutline = closeCircleOutline;
  printOutline = printOutline; chatbubbleEllipsesOutline = chatbubbleEllipsesOutline; eyeOutline = eyeOutline;
  wifiOutline = wifiOutline; calendarOutline = calendarOutline; layersOutline = layersOutline;
  closeOutline = closeOutline; // Icono para cerrar el modal

  allPedidos: any[] = [];
  pedidosFiltrados: any[] = [];
  firebaseOnline: boolean = true;

  busqueda: string = '';
  sedeSeleccionada: 'Todas' | 'Micaela' | 'Pascana' = 'Todas';
  estadoSeleccionado: string = 'Todos';
  filtroRapido: 'todos' | 'delivery' | 'recojo' | 'hoy' | 'urgente' = 'todos';

  totalActivosCount = 0; pendienteCount = 0; preparacionCount = 0;
  enCaminoCount = 0; listoRecogerCount = 0; entregadosHoyCount = 0; canceladosCount = 0;

  isModalDetalleOpen = false;
  pedidoSeleccionado: any = null;

  constructor() {
    addIcons({
      personOutline, mapOutline, timeOutline, archiveOutline, carOutline, 
      storefrontOutline, checkmarkCircleOutline, cardOutline, receiptOutline, 
      cashOutline, filterOutline, businessOutline, sparklesOutline, alertCircleOutline,
      closeCircleOutline, printOutline, chatbubbleEllipsesOutline, eyeOutline, wifiOutline,
      calendarOutline, layersOutline, closeOutline
    });
  }

  ngOnInit() { this.cargarPedidos(); }

  cargarPedidos() {
    this.dashboardService.getPedidos().subscribe({
      next: (data: any[]) => {
        this.firebaseOnline = true;
        this.allPedidos = data || [];
        this.calcularEstadisticasRealtime();
        this.filtrarPedidos();
        
        
        if (this.isModalDetalleOpen && this.pedidoSeleccionado) {
          const actualizado = this.allPedidos.find(p => p.id === this.pedidoSeleccionado.id);
          if (actualizado) this.pedidoSeleccionado = actualizado;
        }
      },
      error: () => this.firebaseOnline = false
    });
  }

  calcularEstadisticasRealtime() {
    this.totalActivosCount = 0; this.pendienteCount = 0; this.preparacionCount = 0;
    this.enCaminoCount = 0; this.listoRecogerCount = 0; this.entregadosHoyCount = 0; this.canceladosCount = 0;
    const hoyStr = new Date().toDateString();

    this.allPedidos.forEach(pedido => {
      const estado = this.normalizarEstado(pedido.estado);
      if (estado !== 'Entregado' && estado !== 'Cancelado') this.totalActivosCount++;
      if (estado === 'Pendiente') this.pendienteCount++;
      else if (estado === 'En Preparación') this.preparacionCount++;
      else if (estado === 'En Camino') this.enCaminoCount++;
      else if (estado === 'Listo para Recoger') this.listoRecogerCount++;
      else if (estado === 'Cancelado') this.canceladosCount++;
      else if (estado === 'Entregado') {
        let fechaPedido = pedido.fecha?.seconds ? new Date(pedido.fecha.seconds * 1000) : new Date(pedido.fecha || null);
        if (fechaPedido.toDateString() === hoyStr) this.entregadosHoyCount++;
      }
    });
  }

  buscarPedido(event: any) { this.busqueda = event.target.value ? event.target.value.toLowerCase() : ''; this.filtrarPedidos(); }
  cambiarSedeFiltro(sede: 'Todas' | 'Micaela' | 'Pascana') { this.sedeSeleccionada = sede; this.filtrarPedidos(); }
  cambiarEstadoFiltro(estado: string) { this.estadoSeleccionado = estado; this.filtrarPedidos(); }
  cambiarFiltroRapido(tipo: 'todos' | 'delivery' | 'recojo' | 'hoy' | 'urgente') { this.filtroRapido = tipo; this.filtrarPedidos(); }

  filtrarPedidos() {
    const hoyStr = new Date().toDateString();
    this.pedidosFiltrados = this.allPedidos.filter(pedido => {
      if (this.sedeSeleccionada !== 'Todas') {
        const sedePedido = pedido.sede ? pedido.sede.trim().toLowerCase() : '';
        if (sedePedido !== this.sedeSeleccionada.toLowerCase()) return false;
      }
      if (this.estadoSeleccionado !== 'Todos' && this.normalizarEstado(pedido.estado) !== this.estadoSeleccionado) return false;
      
      const tipoEnvio = pedido.envio ? pedido.envio.toLowerCase() : 'recojo';
      if (this.filtroRapido === 'delivery' && tipoEnvio !== 'delivery') return false;
      if (this.filtroRapido === 'recojo' && tipoEnvio === 'delivery') return false;
      
      let fechaPedido = pedido.fecha?.seconds ? new Date(pedido.fecha.seconds * 1000) : new Date(pedido.fecha || null);
      if (this.filtroRapido === 'hoy' && fechaPedido.toDateString() !== hoyStr) return false;
      
      const minutosTranscurridos = Math.floor((new Date().getTime() - fechaPedido.getTime()) / 60000);
      if (this.filtroRapido === 'urgente' && this.calcularPrioridadDirecta(minutosTranscurridos, pedido.estado) !== 'Urgente') return false;

      if (this.busqueda.trim()) {
        const idMatch = pedido.id && pedido.id.toLowerCase().includes(this.busqueda);
        const clienteMatch = (pedido.clienteNombre || pedido.nombre || '').toLowerCase().includes(this.busqueda);
        const telfMatch = pedido.telefono && pedido.telefono.toString().includes(this.busqueda);
        let prodMatch = false;
        (pedido.items || pedido.productos || []).forEach((p: any) => {
          if ((p.nombre || p.productoNombre || '').toLowerCase().includes(this.busqueda)) prodMatch = true;
        });
        if (!idMatch && !clienteMatch && !telfMatch && !prodMatch) return false;
      }
      return true;
    });

    this.pedidosFiltrados.sort((a, b) => this.obtenerPesoEstado(a.estado) - this.obtenerPesoEstado(b.estado));
  }

  obtenerPesoEstado(estado: string): number {
    const est = this.normalizarEstado(estado);
    if (est === 'Pendiente') return 1; if (est === 'En Preparación') return 2;
    if (est === 'En Camino') return 3; if (est === 'Listo para Recoger') return 4;
    if (est === 'Entregado') return 5; return 6;
  }

  cambiarEstado(pedidoId: string, event: any) {
    const nuevoEstado = (event.target as HTMLSelectElement).value;
    this.dashboardService.updatePedidoEstado(pedidoId, nuevoEstado).catch(err => console.error(err));
  }

  obtenerOpcionesEstado(metodoEnvio: string): string[] {
    return (metodoEnvio && metodoEnvio.toLowerCase() === 'delivery')
      ? ['Pendiente', 'En Preparación', 'En Camino', 'Entregado', 'Cancelado']
      : ['Pendiente', 'En Preparación', 'Listo para Recoger', 'Entregado', 'Cancelado'];
  }

  normalizarEstado(estado: string): string {
    if (!estado) return 'Pendiente';
    if (estado === 'Preparación' || estado === 'En Preparación') return 'En Preparación';
    return estado;
  }

  obtenerClaseEstado(estado: string): string {
    switch (this.normalizarEstado(estado)) {
      case 'Pendiente': return 'status-pendiente'; case 'En Preparación': return 'status-preparacion';
      case 'En Camino': return 'status-camino'; case 'Listo para Recoger': return 'status-recoger';
      case 'Entregado': return 'status-entregado'; case 'Cancelado': return 'status-cancelado';
      default: return 'status-default';
    }
  }

  obtenerIconoEstado(estado: string) {
    switch (this.normalizarEstado(estado)) {
      case 'Pendiente': return this.timeOutline; case 'En Preparación': return this.archiveOutline;
      case 'En Camino': return this.carOutline; case 'Listo para Recoger': return this.storefrontOutline;
      case 'Entregado': return this.checkmarkCircleOutline; case 'Cancelado': return this.closeCircleOutline;
      default: return this.archiveOutline;
    }
  }

  calcularPrioridadDirecta(minutos: number, estado: string): 'Urgente' | 'Normal' | 'Baja' {
    const est = this.normalizarEstado(estado);
    if (est === 'Entregado' || est === 'Cancelado') return 'Baja';
    if (minutos > 45) return 'Urgente'; if (minutos > 20) return 'Normal';
    return 'Baja';
  }

  obtenerTiempoRelativo(fechaInput: any): string {
    if (!fechaInput) return 'Hace unos momentos';
    let dateObj = fechaInput.seconds ? new Date(fechaInput.seconds * 1000) : new Date(fechaInput);
    if (isNaN(dateObj.getTime())) return 'Recientemente';
    const dif = Math.floor((new Date().getTime() - dateObj.getTime()) / 60000);
    if (dif < 1) return 'Hace un instante'; if (dif < 60) return `Hace ${dif} min`;
    const horas = Math.floor(dif / 60); if (horas < 24) return `Hace ${horas} h`;
    return dateObj.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  }

  formatearFechaObjeto(fechaInput: any) {
    if (!fechaInput) return { fecha: 'Hoy', hora: '--:--' };
    let dateObj = fechaInput.seconds ? new Date(fechaInput.seconds * 1000) : new Date(fechaInput);
    if (isNaN(dateObj.getTime())) return { fecha: String(fechaInput), hora: '' };
    const fechaStr = dateObj.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
    let horaStr = dateObj.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });
    return { fecha: fechaStr, hora: horaStr.replace('a. m.', 'AM').replace('p. m.', 'PM') };
  }

obtenerIconoPago(metodo: string) {
  const m = metodo ? metodo.toLowerCase() : '';
  if (m.includes('yape') || m.includes('plin') || m.includes('transferencia')) return this.receiptOutline;
  if (m.includes('tarjeta') || m.includes('visa')) return this.cardOutline;
  return this.cashOutline;
}

  contactarWhatsApp(pedido: any) {
    const telf = pedido.telefono || '999999999';
    window.open(`https://wa.me/51${telf}?text=Hola%20${pedido.clienteNombre || pedido.nombre || 'clienta'}%20te%20saludamos%20de%20G%20Gloss%20Cosmetics%20sobre%20tu%20pedido%20%23${pedido.id}.`, '_blank');
  }

  verDetalleCompleto(id: string) {
    const encontrado = this.allPedidos.find(p => p.id === id);
    if (encontrado) {
      this.pedidoSeleccionado = encontrado;
      this.isModalDetalleOpen = true;
    }
  }

  cerrarModalDetalle() {
    this.isModalDetalleOpen = false;
    this.pedidoSeleccionado = null;
  }


imprimirTicket(id: string) {
  const pedido = this.allPedidos.find(p => p.id === id);
  if (!pedido) return;

  const metodoReal = pedido.metodo || pedido.metodoPago || 'Efectivo';

  const fechaFormato = this.formatearFechaObjeto(pedido.fecha);
  const productosHtml = (pedido.items || pedido.productos || []).map((prod: any) => `
    <tr>
      <td style="padding: 5px 0; font-size: 12px;">
        ${prod.nombre || prod.productoNombre || 'Cosmético'}<br>
        <small style="color:#666;">Tono: ${prod.tono || prod.color || 'Único'} | Marca: ${prod.marca || 'G Gloss'}</small>
      </td>
      <td style="text-align: center; font-size: 12px;">x${prod.cantidad || 1}</td>
      <td style="text-align: right; font-size: 12px;">S/ ${(Number(prod.precio || 0) * Number(prod.cantidad || 1)).toFixed(2)}</td>
    </tr>
  `).join('');

  const ventanaImpresion = window.open('', '_blank', 'width=400,height=600');
  if (ventanaImpresion) {
    ventanaImpresion.document.write(`
      <html>
      <head>
        <title>Ticket - G Gloss Cosmetics</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap');
          body { font-family: 'Courier Prime', monospace; width: 280px; padding: 10px; margin: 0 auto; color: #000; }
          .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; }
          .logo { font-size: 18px; font-weight: bold; color: #000; letter-spacing: 1px; }
          .subtitle { font-size: 10px; text-transform: uppercase; margin-top: 3px; }
          .meta-section { font-size: 11px; padding: 8px 0; border-bottom: 1px dashed #000; line-height: 1.4; }
          .table-prods { width: 100%; border-collapse: collapse; margin: 10px 0; }
          .table-prods th { font-size: 11px; border-bottom: 1px solid #000; padding-bottom: 4px; }
          .totales-box { border-top: 1px dashed #000; padding-top: 6px; font-size: 12px; font-weight: bold; text-align: right; line-height: 1.5; }
          .footer-msg { text-align: center; font-size: 10px; margin-top: 20px; border-top: 1px dashed #000; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">G GLOSS COSMETICS</div>
          <div class="subtitle">¡Resaltando tu Brillo Único!</div>
        </div>
        <div class="meta-section">
          <strong>PEDIDO:</strong> #${pedido.id}<br>
          <strong>FECHA:</strong> ${fechaFormato.fecha} - ${fechaFormato.hora}<br>
          <strong>CLIENTA:</strong> ${pedido.clienteNombre || pedido.nombre || 'Cliente G Gloss'}<br>
          <strong>TELÉFONO:</strong> ${pedido.telefono || '---'}<br>
          <strong>ENTREGA:</strong> ${pedido.envio?.toUpperCase() === 'DELIVERY' ? 'DELIVERY A DOMICILIO' : 'RECOJO EN TIENDA'}<br>
          <strong>SEDE:</strong> Sede ${pedido.sede || 'Principal'}<br>
          ${pedido.envio?.toUpperCase() === 'DELIVERY' ? `<strong>DIR:</strong> ${pedido.direccionEnvio || '---'}` : ''}
        </div>
        <table class="table-prods">
          <thead>
            <tr>
              <th style="text-align: left;">Detalle</th>
              <th>Cant</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${productosHtml}
          </tbody>
        </table>
        <div class="totales-box">
          MÉTODO: ${metodoReal.toUpperCase()}<br>
          TOTAL COBRADO: S/ ${Number(pedido.total || 0).toFixed(2)}
        </div>
        <div class="footer-msg">
          Gracias por tu compra en G Gloss.<br>
          Síguenos en Instagram: @ggloss.cosmetics<br>
          *** CONTROL DE ALMACÉN ***
        </div>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
      </html>
    `);
    ventanaImpresion.document.close();
  }
}
}