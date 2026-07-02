import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Firestore, collection, collectionData, addDoc, updateDoc, deleteDoc, doc } from '@angular/fire/firestore';
import { IonContent, IonSearchbar, IonIcon } from '@ionic/angular/standalone';
import { Observable } from 'rxjs';
import { addIcons } from 'ionicons';
import { 
  searchOutline, trashOutline, saveOutline, closeOutline, createOutline, 
  cameraOutline, addOutline, archiveOutline, layersOutline, alertCircleOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-inventario',
  templateUrl: './inventario.page.html',
  styleUrls: ['./inventario.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonSearchbar, IonIcon]
})
export class InventarioPage implements OnInit {
  

  searchOutline = searchOutline; trashOutline = trashOutline; saveOutline = saveOutline;
  closeOutline = closeOutline; createOutline = createOutline; cameraOutline = cameraOutline;
  addOutline = addOutline; archiveOutline = archiveOutline; layersOutline = layersOutline;
  alertCircleOutline = alertCircleOutline;

  private firestore = inject(Firestore);

  busqueda: string = '';
  categoriaSeleccionada: string = 'Todos';
  productos: any[] = [];
  productosFiltrados: any[] = [];
  editandoId: string | null = null;
  guardandoId: string | null = null;

  CATEGORIAS = ["Rostro", "SkinCare", "Ojos", "Labios", "Cejas", "Brochas", "Accesorios", "Perfumes", "Uñas", "Cuidado Personal", "Sets/Combos"];

  constructor() {
    addIcons({
      searchOutline, trashOutline, saveOutline, closeOutline, createOutline, 
      cameraOutline, addOutline, archiveOutline, layersOutline, alertCircleOutline
    });
  }

  ngOnInit() {
    this.cargarProductos();
  }

  cargarProductos() {
    const colRef = collection(this.firestore, 'productos');
    (collectionData(colRef, { idField: 'id' }) as Observable<any[]>).subscribe({
      next: (data) => {
        this.productos = data.map(p => ({
          ...p,
          fotos: p.fotos || ['', '', '', ''],
          tonos: p.tonos || 1,
          precio: p.precio || 0,
          precioOferta: p.precioOferta || 0,
          stockMicaela: p.stockMicaela || 0,
          stockPascana: p.stockPascana || 0,
          stockDetalle: p.stockDetalle || {},
          descripcion: p.descripcion || '',
          expanded: false,
          fotoVisualizacion: null 
        }));
        this.filtrarProductos();
      },
      error: (err) => console.error("Error al traer inventario:", err)
    });
  }

  filtrarProductos() {
    const query = this.busqueda.toLowerCase().trim();
    
    this.productosFiltrados = this.productos.filter(p => {
     
      const matchTexto = !query ? true : (
        (p.nombre?.toLowerCase() || '').includes(query) || 
        (p.marca?.toLowerCase() || '').includes(query) ||
        (p.descripcion?.toLowerCase() || '').includes(query) ||
        (p.categoria?.toLowerCase() || '').includes(query)
      );

      
      const matchCategoria = this.categoriaSeleccionada === 'Todos' ? true : p.categoria === this.categoriaSeleccionada;

      return matchTexto && matchCategoria;
    });
  }

  filtrarPorCategoria(cat: string) {
    this.categoriaSeleccionada = cat;
    this.filtrarProductos();
  }

  agregarNuevo() {
    const nuevoId = 'temp-' + Date.now();
    const nuevoProd = {
      id: nuevoId,
      nombre: '', marca: '', categoria: 'Rostro',
      fotos: ['', '', '', ''], precio: 0, precioOferta: 0,
      stockMicaela: 0, stockPascana: 0, tonos: 1,
      stockDetalle: { '1': { micaela: 0, pascana: 0 } },
      descripcion: '', esNuevo: true, expanded: true, fotoVisualizacion: null
    };
    this.productosFiltrados = [nuevoProd, ...this.productosFiltrados];
    this.editandoId = nuevoId;
  }

  cancelarEdicion(prod: any) {
    this.editandoId = null;
    if (prod.esNuevo) {
      this.productosFiltrados = this.productosFiltrados.filter(p => p.id !== prod.id);
    } else {
      this.cargarProductos(); 
    }
  }

  obtenerArrayTonos(cantidad: number): number[] {
    return Array.from({ length: Math.max(1, cantidad) }, (_, i) => i + 1);
  }

  modificarCantidadTonos(prod: any, incremento: number) {
    let nuevosTonos = Math.max(1, (prod.tonos || 1) + incremento);
    prod.tonos = nuevosTonos;

    if (!prod.stockDetalle) prod.stockDetalle = {};
    if (incremento > 0 && !prod.stockDetalle[nuevosTonos]) {
      prod.stockDetalle[nuevosTonos] = { micaela: 0, pascana: 0 };
    }
  }

  calcularTotalGeneral(prod: any): number {
    if (prod.tonos > 1 && prod.stockDetalle) {
      return Object.values(prod.stockDetalle).reduce((acc: number, det: any) => {
        return acc + (Number(det.micaela) || 0) + (Number(det.pascana) || 0);
      }, 0);
    }
    return (Number(prod.stockMicaela) || 0) + (Number(prod.stockPascana) || 0);
  }

  obtenerStockTotalSede(prod: any, sede: 'micaela' | 'pascana'): number {
    if (prod.tonos > 1 && prod.stockDetalle) {
      return Object.values(prod.stockDetalle).reduce((acc: number, det: any) => {
        return acc + (Number(det[sede]) || 0);
      }, 0);
    }
    return sede === 'micaela' ? (Number(prod.stockMicaela) || 0) : (Number(prod.stockPascana) || 0);
  }

  cambiarImagenVisualizacion(prod: any, urlFoto: string) {
    if (urlFoto) prod.fotoVisualizacion = urlFoto;
  }

  restaurarImagenVisualizacion(prod: any) {
    prod.fotoVisualizacion = null;
  }

  esTonoAgotado(prod: any, tonoNum: number): boolean {
    const det = prod.stockDetalle?.[tonoNum];
    if (!det) return true;
    return (Number(det.micaela) || 0) + (Number(det.pascana) || 0) === 0;
  }

  obtenerTextoStockStatus(prod: any): string {
    const total = this.calcularTotalGeneral(prod);
    if (total === 0) return 'Agotado Crítico';
    if (total < 10) return 'Stock Bajo';
    if (total < 30) return 'Stock Medio';
    return 'Stock Saludable';
  }

  obtenerClaseStockStatus(prod: any): string {
    const total = this.calcularTotalGeneral(prod);
    if (total === 0) return 'status-danger';
    if (total < 10) return 'status-warning';
    if (total < 30) return 'status-alert';
    return 'status-success';
  }

  obtenerProductosStockCritico(): number {
    return this.productos.filter(p => this.calcularTotalGeneral(p) < 10).length;
  }

  calcularPorcentajeBarra(unidades: number): number {
   
    return Math.min(100, (unidades / 40) * 100);
  }

  obtenerIconoCategoria(cat: string): string {
    switch (cat) {
      case 'Rostro': return '🎭'; case 'SkinCare': return '✨'; case 'Ojos': return '👁️';
      case 'Labios': return '💄'; case 'Cejas': return '✏️'; case 'Brochas': return '🖌️';
      case 'Accesorios': return '🎀'; case 'Perfumes': return '🌸'; case 'Uñas': return '💅';
      case 'Cuidado Personal': return '🧼'; case 'Sets/Combos': return '🎁';
      default: return '📦';
    }
  }

  async guardar(prod: any, index: number) {
    if (!prod.nombre?.trim() || !prod.marca?.trim()) {
      alert("⚠️ Nombre y Marca son obligatorios.");
      return;
    }

    this.guardandoId = prod.id;
    try {
      let totalMicaela = prod.stockMicaela;
      let totalPascana = prod.stockPascana;

      if (prod.tonos > 1 && prod.stockDetalle) {
        totalMicaela = 0;
        totalPascana = 0;
        Object.values(prod.stockDetalle).forEach((det: any) => {
          totalMicaela += Number(det.micaela) || 0;
          totalPascana += Number(det.pascana) || 0;
        });
      }

      const datosLimpios = {
        nombre: prod.nombre,
        marca: prod.marca,
        categoria: prod.categoria,
        fotos: prod.fotos,
        precio: Math.max(0, Number(prod.precio) || 0),
        precioOferta: Math.max(0, Number(prod.precioOferta) || 0),
        stockMicaela: Math.max(0, totalMicaela),
        stockPascana: Math.max(0, totalPascana),
        stockDetalle: prod.stockDetalle || {},
        tonos: Math.max(1, Number(prod.tonos) || 1),
        descripcion: prod.descripcion || ''
      };

      if (prod.esNuevo) {
        const colRef = collection(this.firestore, 'productos');
        await addDoc(colRef, datosLimpios);
      } else {
        const docRef = doc(this.firestore, 'productos', prod.id);
        await updateDoc(docRef, datosLimpios);
      }

      this.editandoId = null;
      alert("¡Producto guardado correctamente! ✨");
    } catch (err) {
      console.error("Error al guardar:", err);
      alert("❌ Error al guardar en Firebase.");
    } finally {
      this.guardandoId = null;
    }
  }

  async eliminar(prod: any, index: number) {
    if (confirm(`¿Estás segura de eliminar ${prod.nombre || 'este producto'}?`)) {
      if (!prod.esNuevo) {
        const docRef = doc(this.firestore, 'productos', prod.id);
        await deleteDoc(docRef);
      }
      this.productosFiltrados.splice(index, 1);
      this.editandoId = null;
    }
  }

  comprimirImagen(base64Str: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 350; 
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height); 
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png')); 
        } else {
          resolve(base64Str);
        }
      };
    });
  }

  manejarSubidaFoto(event: any, prodIndex: number, fotoIndex: number) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const fotoOptimizada = await this.comprimirImagen(reader.result as string);
      this.productosFiltrados[prodIndex].fotos[fotoIndex] = fotoOptimizada;
    };
    reader.readAsDataURL(file);
  }
}