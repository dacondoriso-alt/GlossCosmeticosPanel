import { Component, OnDestroy, inject, OnInit } from '@angular/core'; 
import { CommonModule, CurrencyPipe, TitleCasePipe } from '@angular/common';
import { Router } from '@angular/router';
import { DashboardService } from '../../services/dashboard';
import { IonContent, IonIcon, IonModal, IonItem, IonInput, IonButton, IonCheckbox } from '@ionic/angular/standalone'; 
import { Chart, registerables } from 'chart.js';
import { take } from 'rxjs/operators';
import { addIcons } from 'ionicons'; 
import { FormsModule } from '@angular/forms';


import { Firestore, collection, getDocs, doc, setDoc, deleteDoc } from '@angular/fire/firestore';

import { 
  walletOutline, cartOutline, alertCircleOutline, peopleOutline,
  bicycleOutline, storefrontOutline, businessOutline, logOutOutline,
  pricetagOutline, sparklesOutline, cubeOutline, timeOutline,
  checkmarkCircleOutline, calendarOutline, wifiOutline, addOutline, closeOutline
} from 'ionicons/icons';

Chart.register(...registerables);

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    CurrencyPipe, 
    TitleCasePipe, 
    IonContent, 
    IonIcon,
    IonModal,
    IonItem,
    IonInput,
    IonButton,
    IonCheckbox,
    FormsModule
  ]
})
export class InicioPage implements OnInit, OnDestroy {
  
  private dashboardService = inject(DashboardService);
  private firestore = inject(Firestore);
  private router = inject(Router);

  
  walletOutline = walletOutline;
  cartOutline = cartOutline;
  alertCircleOutline = alertCircleOutline;
  peopleOutline = peopleOutline;
  bicycleOutline = bicycleOutline;
  storefrontOutline = storefrontOutline;
  businessOutline = businessOutline;
  logOutOutline = logOutOutline; 
  pricetagOutline = pricetagOutline;
  sparklesOutline = sparklesOutline;
  cubeOutline = cubeOutline;
  timeOutline = timeOutline;
  checkmarkCircleOutline = checkmarkCircleOutline;
  calendarOutline = calendarOutline;
  wifiOutline = wifiOutline;
  addOutline = addOutline;
  closeOutline = closeOutline;

  
  usuarioActivo: any = null;
  fechaFormateada: string = '';
  saludoHora: string = '¡Buen día!';
  firebaseOnline: boolean = true;
  isModalOpen = false;

 
  nuevoCodigo: string = '';
  nuevoPorcentaje: number = 10;
  nuevoActivo: boolean = true;
  nuevaFechaExpiracion: string = '2026-06-30';

  
  ventaTotal = 0;
  pedidosNuevos = 0;
  stockCritico = 0;
  usuariosActivos = 0;
  totalProductos = 0;
  deliverysCount = 0;
  pascanaCount = 0;
  micaelaCount = 0;

 
  listaCupones: any[] = [];
  cuponesActivosCount = 0;
  cuponesExpiradosCount = 0;
  descuentoPromedio = 0;
  cuponDestacado: any = null;

  
  productosMasVendidos: any[] = [];
  productosStockCritico: any[] = [];
  ultimosPedidos: any[] = [];

  periodo: 'dia' | 'mes' | 'año' = 'mes';
  salesChart: any = null;
  categoryChart: any = null;
  allPedidos: any[] = [];
  
 
  categoriasDataificadas: { labels: string[], data: number[] } = { labels: [], data: [] };

  constructor() {
    addIcons({
      walletOutline, cartOutline, alertCircleOutline, peopleOutline,
      bicycleOutline, storefrontOutline, businessOutline, logOutOutline,
      pricetagOutline, sparklesOutline, cubeOutline, timeOutline,
      checkmarkCircleOutline, calendarOutline, wifiOutline, addOutline, closeOutline
    });
  }

  ngOnInit() {
    this.inicializarCabeceraTemporal();
  }

  ionViewDidEnter() {
    this.verificarYObtenerSesion();
    this.cargarDatosDesdeFirebase();
    this.cargarCuponesRealDesdeFirestore();
  }

  ionViewWillLeave() { this.destruirGraficos(); }
  ngOnDestroy() { this.destruirGraficos(); }

  inicializarCabeceraTemporal() {
    const ahora = new Date();
    const opciones: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
    this.fechaFormateada = ahora.toLocaleDateString('es-PE', opciones);
    
    const hora = ahora.getHours();
    if (hora >= 6 && hora < 12) this.saludoHora = '¡Buen día!';
    else if (hora >= 12 && hora < 19) this.saludoHora = '¡Buenas tardes!';
    else this.saludoHora = '¡Buenas noches!';
  }

  verificarYObtenerSesion() {
    const sesion = localStorage.getItem('usuario_gloss');
    if (sesion) this.usuarioActivo = JSON.parse(sesion);
    else this.router.navigate(['/login']);
  }

  async cargarCuponesRealDesdeFirestore() {
    try {
      const cuponesRef = collection(this.firestore, 'cupones');
      const snapshot = await getDocs(cuponesRef);
      
      let sumaPorcentaje = 0;
      this.listaCupones = [];
      this.cuponesActivosCount = 0;
      this.cuponesExpiradosCount = 0;

      snapshot.docs.forEach(doc => {
        const data = doc.data();
        let estaActivoRefeal = data['activo'] ?? false;
        
        if (estaActivoRefeal && data['fechaExpiracion']) {
          const limite = new Date(data['fechaExpiracion']);
          if (limite < new Date()) estaActivoRefeal = false; 
        }

        const cupon = {
          codigo: doc.id, 
          activo: estaActivoRefeal,
          porcentaje: data['porcentaje'] ?? 0,
          fechaExpiracion: data['fechaExpiracion'] || 'Sin límite'
        };
        
        this.listaCupones.push(cupon);
        if (cupon.activo) this.cuponesActivosCount++;
        else this.cuponesExpiradosCount++;

        sumaPorcentaje += Number(cupon.porcentaje);
      });

      this.descuentoPromedio = this.listaCupones.length > 0 ? Math.round(sumaPorcentaje / this.listaCupones.length) : 0;
      if (this.listaCupones.length > 0) {
        this.cuponDestacado = this.listaCupones.reduce((prev, current) => (prev.porcentaje > current.porcentaje) ? prev : current);
      }
    } catch (error) {
      console.error('Error cargando cupones:', error);
      this.firebaseOnline = false;
    }
  }

  async guardarCuponFirebase() {
    if (!this.nuevoCodigo || this.nuevoPorcentaje <= 0) {
      alert('Por favor ingresa un código válido y un porcentaje mayor a 0.');
      return;
    }
    const codigoLimpio = this.nuevoCodigo.toUpperCase().trim();
    try {
      const cuponDocRef = doc(this.firestore, 'cupones', codigoLimpio);
      await setDoc(cuponDocRef, {
        porcentaje: Number(this.nuevoPorcentaje),
        activo: this.nuevoActivo,
        fechaExpiracion: this.nuevaFechaExpiracion
      });
      this.setOpenModal(false);
      this.resetFormularioCupon();
      await this.cargarCuponesRealDesdeFirestore();
    } catch (error) {
      alert('Error al guardar en Firebase.');
    }
  }

  async eliminarCuponFirebase(codigo: string) {
    const confirmar = confirm(`¿Estás segura de que deseas eliminar permanentemente el cupón ${codigo}?`);
    if (!confirmar) return;
    try {
      await deleteDoc(doc(this.firestore, 'cupones', codigo));
      await this.cargarCuponesRealDesdeFirestore();
    } catch (error) {
      alert('No se pudo eliminar.');
    }
  }

  async alternarEstadoCupon(cupon: any) {
    try {
      await setDoc(doc(this.firestore, 'cupones', cupon.codigo), { activo: !cupon.activo }, { merge: true });
      await this.cargarCuponesRealDesdeFirestore();
    } catch (error) {
      console.error(error);
    }
  }

  setOpenModal(isOpen: boolean) { this.isModalOpen = isOpen; }
  resetFormularioCupon() { this.nuevoCodigo = ''; this.nuevoPorcentaje = 10; this.nuevoActivo = true; this.nuevaFechaExpiracion = '2026-06-30'; }


  cargarDatosDesdeFirebase() {
    this.firebaseOnline = true;
    

    this.dashboardService.getPedidos().pipe(take(1)).subscribe({
      next: (pedidos: any[]) => {
        if (!pedidos) return;
        this.allPedidos = pedidos;
        
        let acumuladorVentas = 0; 
        let acumuladorNuevos = 0;
        let acumuladorDelivery = 0; 
        let acumuladorPascana = 0; 
        let acumuladorMicaela = 0;

      
        const conteoProductos: { [key: string]: { nombre: string, conteo: number, imagen: string } } = {};
        const conteoCategorias: { [key: string]: number } = {};

        pedidos.forEach((pedido: any) => {
          if (pedido.total) acumuladorVentas += Number(pedido.total);
          if (pedido.estado === 'Preparación' || pedido.estado === 'Pendiente') acumuladorNuevos++;
          if (pedido.envio === 'delivery') acumuladorDelivery++;
          
          const sedeNormalizada = String(pedido.sede || '').toLowerCase();
          if (sedeNormalizada === 'pascana') acumuladorPascana++;
          else if (sedeNormalizada === 'micaela') acumuladorMicaela++;

          
          const itemsPedido = pedido.items || pedido.productos || [];
          itemsPedido.forEach((item: any) => {
            const prodId = item.id || item.nombre || 'desconocido';
            const nombreProd = item.nombre || 'Producto G Gloss';
            const cantidad = Number(item.cantidad || 1);
            const imgProd = item.imagen || 'assets/img/logo.png';
            const catProd = item.categoria || 'Otros';

            
            if (!conteoProductos[prodId]) {
              conteoProductos[prodId] = { nombre: nombreProd, conteo: 0, imagen: imgProd };
            }
            conteoProductos[prodId].conteo += cantidad;

           
            if (!conteoCategorias[catProd]) conteoCategorias[catProd] = 0;
            conteoCategorias[catProd] += cantidad;
          });
        });

        this.ventaTotal = acumuladorVentas;
        this.pedidosNuevos = acumuladorNuevos;
        this.deliverysCount = acumuladorDelivery;
        this.pascanaCount = acumuladorPascana;
        this.micaelaCount = acumuladorMicaela;

       
        this.ultimosPedidos = pedidos.slice(0, 7).map(p => ({
          numero: p.id || 'GL-982', 
          cliente: p.nombre || p.clienteNombre || p.usuarioNombre || 'Cliente Anónimo', 
          estado: p.estado || 'Pendiente',
          monto: p.total || 0
        }));

      
        const arrayOrdenadoProductos = Object.values(conteoProductos)
          .sort((a, b) => b.conteo - a.conteo)
          .slice(0, 3); 

        this.productosMasVendidos = arrayOrdenadoProductos.map((p, index) => ({
          nombre: p.nombre,
          imagen: p.imagen,
          vendidos: p.conteo,
          crecimiento: Math.max(5, 25 - (index * 7))
        }));

    
        const catLabels = Object.keys(conteoCategorias);
        const catValues = Object.values(conteoCategorias);


        this.categoriasDataificadas = {
          labels: catLabels.length > 0 ? catLabels : ['Maquillaje', 'Facial', 'Accesorios'],
          data: catValues.length > 0 ? catValues : [1, 1, 1]
        };

        this.inicializarOGraficar();
      }
    });

  
    this.dashboardService.getClientes().pipe(take(1)).subscribe({
      next: (clientes: any[]) => this.usuariosActivos = clientes ? clientes.length : 0
    });


    this.dashboardService.getProductos().pipe(take(1)).subscribe({
      next: (productos: any[]) => {
        if (!productos) return;
        this.totalProductos = productos.length;
        
        const criticos: any[] = [];

        productos.forEach((p: any) => {
       
          const totalStock = Number(p.stockMicaela || 0) + Number(p.stockPascana || 0);

          
          if (totalStock >= 0 && totalStock <= 3) {
            criticos.push({
              ...p,
              stock: totalStock 
            });
          }
        });

        this.stockCritico = criticos.length;
        
        
        this.productosStockCritico = criticos
          .sort((a, b) => a.stock - b.stock)
          .slice(0, 3);
      }
    });
  }

  cambiarPeriodo(nuevoPeriodo: 'dia' | 'mes' | 'año') {
    this.periodo = nuevoPeriodo;
    this.inicializarOGraficar();
  }

  destruirGraficos() {
    if (this.salesChart) { this.salesChart.destroy(); this.salesChart = null; }
    if (this.categoryChart) { this.categoryChart.destroy(); this.categoryChart = null; }
  }

  inicializarOGraficar() {
    this.destruirGraficos();
    setTimeout(() => {
      const ctxSales = document.getElementById('salesChart') as HTMLCanvasElement;
      const ctxCategory = document.getElementById('categoryChart') as HTMLCanvasElement;
      
      if (ctxSales) {
        this.salesChart = new Chart(ctxSales, {
          type: 'line',
          data: {
            labels: ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4'],
            datasets: [{
              label: 'Ingresos S/',
              data: [this.ventaTotal * 0.2, this.ventaTotal * 0.25, this.ventaTotal * 0.3, this.ventaTotal * 0.25],
              borderColor: '#FF309A',
              backgroundColor: 'rgba(255, 48, 154, 0.01)',
              fill: true, tension: 0.4, borderWidth: 2.5, pointBackgroundColor: '#FF309A'
            }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
      }
      
      if (ctxCategory) {
        this.categoryChart = new Chart(ctxCategory, {
          type: 'doughnut',
          data: {
            labels: this.categoriasDataificadas.labels, 
            datasets: [{ 
              data: this.categoriasDataificadas.data,   
              backgroundColor: ['#FF309A', '#FF7BBB', '#FCECF2', '#A38591', '#D4AF37'], 
              borderWidth: 0 
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }
    }, 120);
  }
}