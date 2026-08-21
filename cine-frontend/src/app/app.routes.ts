import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { clienteGuard } from './core/guards/cliente.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'cartelera', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'registro',
    loadComponent: () => import('./pages/registro/registro.component').then(m => m.RegistroComponent)
  },
  {
    path: 'cartelera',
    loadComponent: () => import('./pages/cartelera/cartelera.component').then(m => m.CarteleraComponent)
  },
  {
    path: 'peliculas/:id',
    loadComponent: () => import('./pages/pelicula-detalle/pelicula-detalle.component').then(m => m.PeliculaDetalleComponent)
  },
  {
    path: 'funciones/:id/asientos',
    loadComponent: () => import('./pages/seleccion-asientos/seleccion-asientos.component').then(m => m.SeleccionAsientosComponent),
    canActivate: [authGuard]
  },
  {
    path: 'checkout/:idCompra',
    loadComponent: () => import('./pages/checkout/checkout.component').then(m => m.CheckoutComponent),
    canActivate: [authGuard]
  },
  {
    path: 'mis-reservas',
    loadComponent: () => import('./pages/mis-reservas/mis-reservas.component').then(m => m.MisReservasComponent),
    canActivate: [clienteGuard]
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/admin/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'peliculas',
        loadComponent: () => import('./pages/admin/admin-peliculas.component').then(m => m.AdminPeliculasComponent)
      },
      {
        path: 'destacados',
        loadComponent: () => import('./pages/admin/admin-destacados.component').then(m => m.AdminDestacadosComponent)
      },
      {
        path: 'infraestructura',
        loadComponent: () => import('./pages/admin/admin-infraestructura.component').then(m => m.AdminInfraestructuraComponent)
      },
      {
        path: 'funciones',
        loadComponent: () => import('./pages/admin/admin-funciones.component').then(m => m.AdminFuncionesComponent)
      },
      {
        path: 'reservas',
        loadComponent: () => import('./pages/admin/admin-reservas.component').then(m => m.AdminReservasComponent)
      },
      {
        path: 'control-acceso',
        loadComponent: () => import('./pages/admin/admin-control-acceso.component').then(m => m.AdminControlAccesoComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'cartelera' }
];