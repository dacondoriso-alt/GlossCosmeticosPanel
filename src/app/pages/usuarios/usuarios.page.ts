import { Component, OnInit, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  createOutline, trashOutline, personAddOutline, searchOutline, mailOutline, 
  shieldOutline, locationOutline, lockClosedOutline, timeOutline, peopleOutline,
  shieldCheckmarkOutline, storefrontOutline, toggleOutline, optionsOutline,
  ellipsisVerticalOutline, eyeOutline, keyOutline, shieldHalfOutline, walletOutline
} from 'ionicons/icons';

import { 
  Firestore, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy, Unsubscribe
} from '@angular/fire/firestore';

@Component({
  selector: 'app-usuarios',
  templateUrl: './usuarios.page.html',
  styleUrls: ['./usuarios.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon]
})
export class UsuariosPage implements OnInit, OnDestroy {
  private router = inject(Router);
  private firestore = inject(Firestore); 

  
  public usuarioLogueado: any = null;

  public usuarios: any[] = [];
  private usuariosSub!: Unsubscribe;


  public busqueda: string = '';
  public filtroSede: string = 'Todas';
  public filtroRol: string = 'Todos';
  public filtroEstado: string = 'Todos';
  public ordenPor: string = 'nombre';

  public modalVisible: boolean = false;
  public modoEdicion: boolean = false;
  public menuAbiertoId: string | null = null;
  
  public usuarioActual: any = {
    nombre: '',
    correo: '',
    password: '',
    rol: 'Vendedor',
    sede: 'Micaela',
    estado: 'Activo',
    ultimaActividad: 'Sin registro',
    ultimoAcceso: 'Sin registro'
  };

  constructor() {
    addIcons({
      createOutline, trashOutline, personAddOutline, searchOutline, mailOutline, 
      shieldOutline, locationOutline, lockClosedOutline, timeOutline, peopleOutline,
      shieldCheckmarkOutline, storefrontOutline, toggleOutline, optionsOutline,
      ellipsisVerticalOutline, eyeOutline, keyOutline, shieldHalfOutline, walletOutline
    });
  }

  ngOnInit() {
    
    const llavesPosibles = ['usuario', 'user', 'usuario_gloss', 'usuarioLogueado', 'sesion', 'auth_user'];
    let datosEncontrados = null;

    for (const llave of llavesPosibles) {
      const data = localStorage.getItem(llave);
      if (data) {
        datosEncontrados = data;
        break;
      }
    }

    if (datosEncontrados) {
      try {
        const objetoPasado = JSON.parse(datosEncontrados);
        
        this.usuarioLogueado = objetoPasado.user || objetoPasado.data || objetoPasado;
        console.log("👤 EMPLEADO REAL DETECTADO:", this.usuarioLogueado);
      } catch (e) {
        console.error("Error leyendo formato de sesión", e);
      }
    }

    const usuariosRef = collection(this.firestore, 'usuarios');
    const q = query(usuariosRef, orderBy('nombre', 'asc'));

    this.usuariosSub = onSnapshot(q, (snapshot) => {
      this.usuarios = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, (error) => {
      console.error("Error cargando personal en tiempo real:", error);
    });
  }

 
  esAdministrador(): boolean {
    if (!this.usuarioLogueado) return false;
    const rol = (this.usuarioLogueado.rol || this.usuarioLogueado.role || '').toString().trim().toLowerCase();
    return rol === 'administrador' || rol === 'admin';
  }

  ngOnDestroy() {
    if (this.usuariosSub) this.usuariosSub();
  }


  get usuariosFiltrados(): any[] {
    let resultado = [...this.usuarios];

    if (this.busqueda.trim()) {
      const queryStr = this.busqueda.toLowerCase().trim();
      resultado = resultado.filter(u => 
        u.nombre?.toLowerCase().includes(queryStr) ||
        u.correo?.toLowerCase().includes(queryStr) ||
        u.email?.toLowerCase().includes(queryStr) ||
        u.rol?.toLowerCase().includes(queryStr) ||
        u.sede?.toLowerCase().includes(queryStr)
      );
    }

    if (this.filtroSede !== 'Todas') resultado = resultado.filter(u => u.sede === this.filtroSede);
    if (this.filtroRol !== 'Todos') resultado = resultado.filter(u => u.rol === this.filtroRol);
    
    if (this.filtroEstado !== 'Todos') {
      resultado = resultado.filter(u => u.estado?.toLowerCase() === this.filtroEstado.toLowerCase());
    }

    resultado.sort((a, b) => {
      if (this.ordenPor === 'nombre') return (a.nombre || '').localeCompare(b.nombre || '');
      if (this.ordenPor === 'ultimoAcceso') return (b.ultimoAcceso || '').localeCompare(a.ultimoAcceso || '');
      if (this.ordenPor === 'reciente') return (b.id || '').localeCompare(a.id || ''); 
      if (this.ordenPor === 'antiguo') return (a.id || '').localeCompare(b.id || '');
      return 0;
    });

    return resultado;
  }


  get totalEmpleados(): number { return this.usuarios.length; }
  get totalAdmins(): number { return this.usuarios.filter(u => u.rol?.toLowerCase() === 'administrador').length; }
  get totalVendedores(): number { return this.usuarios.filter(u => u.rol?.toLowerCase() === 'vendedor').length; }
  get totalCajeros(): number { return this.usuarios.filter(u => u.rol?.toLowerCase() === 'cajero').length; }
  get totalActivos(): number { return this.usuarios.filter(u => u.estado?.toLowerCase() === 'activo').length; }
  get totalSuspendidos(): number { return this.usuarios.filter(u => u.estado?.toLowerCase() === 'suspendido' || u.estado?.toLowerCase() === 'inactivo').length; }


  obtenerIniciales(nombre: string | undefined): string {
    if (!nombre) return 'ST';
    const partes = nombre.trim().split(' ');
    if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
    return partes[0].substring(0, 2).toUpperCase();
  }

  obtenerColorFondoAvatar(nombre: string | undefined): string {
    if (!nombre) return '#FF309A';
    const hashes = nombre.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const coloresPremium = ['#E8A7A1', '#C3AED6', '#86E3CE', '#FFB5B5', '#D4A5A5', '#B5E2FA'];
    return coloresPremium[hashes % coloresPremium.length];
  }

  toggleMenuAcciones(id: string) {
    this.menuAbiertoId = this.menuAbiertoId === id ? null : id;
  }

  abrirModalNuevo() {
    if (!this.esAdministrador()) return;
    this.modoEdicion = false;
    this.usuarioActual = {
      nombre: '',
      correo: '',
      password: '',
      rol: 'Vendedor',
      sede: 'Micaela',
      estado: 'Activo',
      ultimaActividad: 'Hace un momento',
      ultimoAcceso: new Date().toLocaleDateString()
    };
    this.modalVisible = true;
  }

  abrirModalEditar(usuario: any) {
    this.modoEdicion = true;
    this.usuarioActual = { ...usuario };
    this.modalVisible = true;
    this.menuAbiertoId = null;
  }

  async guardarUsuario() {
    if (!this.esAdministrador()) return; 
    try {
      if (this.modoEdicion) {
        const docRef = doc(this.firestore, `usuarios/${this.usuarioActual.id}`);
        const datosActualizar = { ...this.usuarioActual };
        delete datosActualizar.id;
        await updateDoc(docRef, datosActualizar);
      } else {
        const usuariosRef = collection(this.firestore, 'usuarios');
        await addDoc(usuariosRef, this.usuarioActual);
      }
      this.modalVisible = false;
    } catch (error) {
      console.error("Error procesando base de datos de usuarios:", error);
    }
  }

  async cambiarEstadoRapido(usuario: any) {
    if (!this.esAdministrador()) return; 
    this.menuAbiertoId = null;
    const nuevoEstado = usuario.estado === 'Activo' ? 'Suspendido' : 'Activo';
    try {
      const docRef = doc(this.firestore, `usuarios/${usuario.id}`);
      await updateDoc(docRef, { estado: nuevoEstado });
    } catch (error) {
      console.error("Error modificando estado:", error);
    }
  }

  async eliminarUsuario(id: string) {
    if (!this.esAdministrador()) return; 
    this.menuAbiertoId = null;
    if (confirm('¿Estás totalmente segura de dar de baja permanente a este miembro del personal?')) {
      try {
        const docRef = doc(this.firestore, `usuarios/${id}`);
        await deleteDoc(docRef);
      } catch (error) {
        console.error("Error al eliminar cuenta:", error);
      }
    }
  }
}