import { Injectable, inject, Injector, runInInjectionContext } from '@angular/core';
import { Firestore, collection, collectionData, doc, updateDoc } from '@angular/fire/firestore';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  
  private firestore = inject(Firestore);
  private injector = inject(Injector);

  constructor() { }


  getPedidos(): Observable<any[]> {
    return runInInjectionContext(this.injector, () => {
      const pedidosRef = collection(this.firestore, 'pedidos');
      return collectionData(pedidosRef, { idField: 'id' });
    });
  }

 
  getClientes(): Observable<any[]> {
    return runInInjectionContext(this.injector, () => {
      const clientesRef = collection(this.firestore, 'clientes');
      return collectionData(clientesRef, { idField: 'id' });
    });
  }

 
  getProductos(): Observable<any[]> {
    return runInInjectionContext(this.injector, () => {
      const productosRef = collection(this.firestore, 'productos');
      return collectionData(productosRef, { idField: 'id' });
    });
  }

  
  updatePedidoEstado(id: string, nuevoEstado: string): Promise<void> {
    const pedidoDocRef = doc(this.firestore, `pedidos/${id}`);
    return updateDoc(pedidoDocRef, { estado: nuevoEstado });
  }
}