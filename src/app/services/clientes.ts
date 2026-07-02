import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, updateDoc } from '@angular/fire/firestore';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Cliente {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  sedeFrecuente: string;
  totalComprado: number;
  pedidosTotales: number;
  estado: 'Activo' | 'Inactivo';
  fechaRegistro: string;
  ultimaCompra: string;
  direccionPrincipal: string;
  pedidosContador?: number;
  compras?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ClientesService {

  constructor(private firestore: Firestore) {}

  obtenerClientes(): Observable<Cliente[]> {
    const clientesRef = collection(this.firestore, 'clientes');
    const pedidosRef = collection(this.firestore, 'pedidos');

    const clientes$ = collectionData(clientesRef, { idField: 'id' }) as Observable<any[]>;
    const pedidos$ = collectionData(pedidosRef, { idField: 'id' }) as Observable<any[]>;

    return combineLatest([clientes$, pedidos$]).pipe(
      map(([clientesFB, pedidosFB]) => {
        return clientesFB.map(cliente => {
          
         
          const pedidosDelCliente = pedidosFB.filter(pedido => pedido.clienteId === cliente.id);

          const totalComprado = pedidosDelCliente.reduce((acc, pedido) => acc + Number(pedido.total || 0), 0);

          const pedidosTotales = pedidosDelCliente.length;

          let ultimaCompraFormateada = 'Nunca';
          if (pedidosDelCliente.length > 0) {
            const pedidosOrdenados = pedidosDelCliente.sort((a, b) => {
           
              const fechaA = a.fecha?.toDate ? a.fecha.toDate().getTime() : 0;
              const fechaB = b.fecha?.toDate ? b.fecha.toDate().getTime() : 0;
              return fechaB - fechaA; 
            });
            
            const ultimoPedido = pedidosOrdenados[0];
          
if (ultimoPedido && ultimoPedido.fecha?.toDate) {
  const date = ultimoPedido.fecha.toDate();
  
 
  const fechaTexto = date.toLocaleDateString('es-PE');
  let horaTexto = date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  
  
  horaTexto = horaTexto.replace('a. m.', 'AM').replace('p. m.', 'PM');
  
  ultimaCompraFormateada = `${fechaTexto} - ${horaTexto}`; 
}
          }

        
          let sedeFrecuente = 'Ninguna';
          if (pedidosDelCliente.length > 0) {
            const conteoSedes: { [key: string]: number } = {};
            pedidosDelCliente.forEach(p => {
              if (p.sede) {
                const sedeNormalizada = p.sede.charAt(0).toUpperCase() + p.sede.slice(1).toLowerCase();
                conteoSedes[sedeNormalizada] = (conteoSedes[sedeNormalizada] || 0) + 1;
              }
            });
            sedeFrecuente = Object.keys(conteoSedes).reduce((a, b) => conteoSedes[a] > conteoSedes[b] ? a : b, 'Micaela');
          }

          
          let fechaRegFormateada = 'No registrada';
          if (cliente.fechaRegistro) {
            const dateReg = new Date(cliente.fechaRegistro);
            fechaRegFormateada = dateReg.toLocaleDateString('es-PE');
          }

          let direccionPrincipal = 'Dirección no registrada';
          if (cliente.direcciones && cliente.direcciones.length > 0 && cliente.direcciones[0].texto) {
            direccionPrincipal = cliente.direcciones[0].texto;
          }

          return {
            id: cliente.id,
            nombre: cliente.nombre || 'Sin nombre',
            correo: cliente.email || 'Sin correo', 
            telefono: cliente.telefono || 'Sin teléfono',
            estado: cliente.estado === 'Inactivo' ? 'Inactivo' : 'Activo',
            totalComprado: totalComprado,
            pedidosTotales: pedidosTotales,
            ultimaCompra: ultimaCompraFormateada,
            sedeFrecuente: sedeFrecuente,
            fechaRegistro: fechaRegFormateada,
            direccionPrincipal: direccionPrincipal
          };
        });
      })
    );
  }

  actualizarEstadoCliente(id: string, nuevoEstado: 'Activo' | 'Inactivo'): Promise<void> {
    const clienteDocRef = doc(this.firestore, `clientes/${id}`);
    return updateDoc(clienteDocRef, { estado: nuevoEstado });
  }
}