import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { filter } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import { 
  gridOutline, 
  bagHandleOutline, 
  sparklesOutline, 
  peopleOutline, 
  shieldCheckmarkOutline, 
  logOutOutline,
  personCircleOutline,
  chevronBackOutline,
  chevronForwardOutline,
  menuOutline,
  moonOutline, 
  sunnyOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterModule, IonIcon]
})
export class SidebarComponent implements OnInit {
  private router = inject(Router);


  gridOutline = gridOutline;
  bagHandleOutline = bagHandleOutline;
  sparklesOutline = sparklesOutline;
  peopleOutline = peopleOutline;
  shieldCheckmarkOutline = shieldCheckmarkOutline;
  logOutOutline = logOutOutline;
  personCircleOutline = personCircleOutline;
  chevronBackOutline = chevronBackOutline;
  chevronForwardOutline = chevronForwardOutline;
  menuOutline = menuOutline;
  moonOutline = moonOutline;  
  sunnyOutline = sunnyOutline; 

  usuarioActivo: any = null;
  rutaActual: string = '';
  menuColapsado: boolean = false;

  modoOscuroActivo: boolean = false;

  constructor() {
    addIcons({
      gridOutline,
      bagHandleOutline,
      sparklesOutline,
      peopleOutline,
      shieldCheckmarkOutline,
      logOutOutline,
      personCircleOutline,
      chevronBackOutline,
      chevronForwardOutline,
      menuOutline,
      moonOutline,  
      sunnyOutline 
    });
  }

  ngOnInit() {
    this.cargarSesion();
    this.comprobarTemaGuardado(); 
    
    this.rutaActual = this.router.url;
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.rutaActual = event.urlAfterRedirects;
    });
  }

  cargarSesion() {
    const sesion = localStorage.getItem('usuario_gloss');
    if (sesion) {
      this.usuarioActivo = JSON.parse(sesion);
    }
  }


  comprobarTemaGuardado() {
    const preferencia = localStorage.getItem('modo_oscuro_gloss');
    if (preferencia === 'true') {
      this.modoOscuroActivo = true;
      document.body.classList.add('dark');
    }
  }

  toggleTemaGlobal() {
    this.modoOscuroActivo = !this.modoOscuroActivo;
    console.log("🌙 ¿Modo oscuro activo?:", this.modoOscuroActivo);
    
    if (this.modoOscuroActivo) {
      document.body.classList.add('dark');
      localStorage.setItem('modo_oscuro_gloss', 'true');
      console.log("🖤 Clase 'dark' añadida al body con éxito."); 
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('modo_oscuro_gloss', 'false');
      console.log("☀️ Clase 'dark' removida del body.");
    }
  }

  navegarA(ruta: string) {
    this.router.navigateByUrl(ruta);
  }

  obtenerIniciales(nombre: string): string {
    if (!nombre) return 'G';
    const partes = nombre.trim().split(' ');
    return partes.length > 1 
      ? (partes[0][0] + partes[1][0]).toUpperCase() 
      : partes[0][0].toUpperCase();
  }

  cerrarSesion() {
    localStorage.removeItem('usuario_gloss');
    this.usuarioActivo = null;
    this.router.navigate(['/login'], { replaceUrl: true }).then(() => {
      window.location.reload();
    });
  }
}