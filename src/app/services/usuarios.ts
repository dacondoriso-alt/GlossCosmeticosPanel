import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from '@angular/fire/firestore';
import { Observable } from 'rxjs';

export interface Usuario {
  id?: string | null;
  nombre: string;
  correo: string;
  password?: string;
  rol: 'Vendedor' | 'Cajero' | 'Administrador';
  sede: 'Micaela' | 'Pascana' | 'Todas';
  ultimoAcceso?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  constructor(private firestore: Firestore) {}


  obtenerUsuarios(): Observable<Usuario[]> {
    const usuariosRef = collection(this.firestore, 'usuarios');
    const q = query(usuariosRef, orderBy('nombre', 'asc'));
    return collectionData(q, { idField: 'id' }) as Observable<Usuario[]>;
  }

  crearUsuario(usuario: Omit<Usuario, 'id'>): Promise<any> {
    const usuariosRef = collection(this.firestore, 'usuarios');
    return addDoc(usuariosRef, usuario);
  }

  actualizarUsuario(id: string, usuario: Partial<Usuario>): Promise<void> {
    const userDocRef = doc(this.firestore, `usuarios/${id}`);
    return updateDoc(userDocRef, usuario);
  }

  eliminarUsuario(id: string): Promise<void> {
    const userDocRef = doc(this.firestore, `usuarios/${id}`);
    return deleteDoc(userDocRef);
  }
}