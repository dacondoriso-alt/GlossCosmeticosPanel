import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { mailOutline, lockClosedOutline, arrowForwardOutline } from 'ionicons/icons';


import { Firestore, collection, query, where, getDocs, doc, updateDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonIcon]
})
export class LoginPage implements OnInit, OnDestroy {
  private router = inject(Router);
  private firestore = inject(Firestore); 

  public correo: string = '';
  public contrasena: string = '';

  public currentSlide: number = 0;
  private carouselInterval: any;

  public mailOutline = mailOutline;
  public lockClosedOutline = lockClosedOutline;
  public arrowForwardOutline = arrowForwardOutline;

  constructor() {
    addIcons({
      mailOutline,
      lockClosedOutline,
      arrowForwardOutline
    });
  }

 ngOnInit() {

    this.correo = '';
    this.contrasena = '';
    
    this.startAutoplay();
  }

  ngOnDestroy() {
    this.stopAutoplay();
  }

  private startAutoplay() {
    this.carouselInterval = setInterval(() => {
      this.currentSlide = (this.currentSlide + 1) % 3;
    }, 4500);
  }

  private stopAutoplay() {
    if (this.carouselInterval) {
      clearInterval(this.carouselInterval);
    }
  }

  public setSlide(index: number) {
    this.currentSlide = index;
    this.stopAutoplay();
    this.startAutoplay();
  }

  async login(event: Event) {
    event.preventDefault();

    const emailDigitado = this.correo.trim().toLowerCase();
    const passwordDigitado = this.contrasena.trim();

    if (!emailDigitado || !passwordDigitado) {
      alert('Por favor, ingresa tus credenciales completas.');
      return;
    }

    try {
    
      const usuariosRef = collection(this.firestore, 'usuarios');
      
      
      const q = query(usuariosRef, where('correo', '==', emailDigitado));
      
     
      const querySnapshot = await getDocs(q);

      
      if (querySnapshot.empty) {
        alert('El correo electrónico no se encuentra registrado.');
        return;
      }

      
      const userDoc = querySnapshot.docs[0];
      const usuarioData = userDoc.data();

     
      if (usuarioData['password'] === passwordDigitado) {
        
        
        const opcionesFecha: Intl.DateTimeFormatOptions = { timeZone: 'America/Lima' };
        const ahora = new Date();
        const fechaReal = ahora.toLocaleDateString('es-PE', opcionesFecha);
        const horaReal = ahora.toLocaleTimeString('es-PE', { ...opcionesFecha, hour: '2-digit', minute: '2-digit' });
        const fechaHoraActual = `${fechaReal}, ${horaReal}`;

        
        try {
          const userDocRef = doc(this.firestore, 'usuarios', userDoc.id);
          await updateDoc(userDocRef, {
            ultimoAcceso: fechaHoraActual
          });
        } catch (err) {
          console.error('No se pudo actualizar el ultimoAcceso en Firestore:', err);
        }

        
        const datosUsuario = {
          id: userDoc.id,
          nombre: usuarioData['nombre'],
          correo: usuarioData['correo'],
          rol: usuarioData['rol'],   
          sede: usuarioData['sede'],
          ultimoAcceso: fechaHoraActual
        };

       
        localStorage.setItem('usuario_gloss', JSON.stringify(datosUsuario));
        
       
        this.router.navigate(['/inicio']);

      } else {
        alert('La contraseña ingresada es incorrecta.');
      }

    } catch (error) {
      console.error('Error al intentar autenticar con Firestore:', error);
      alert('Ocurrió un inconveniente al conectar con el servidor. Inténtalo de nuevo.');
    }
  }
}