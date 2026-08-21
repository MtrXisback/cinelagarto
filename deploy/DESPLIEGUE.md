# Despliegue Cine Lagarto — Google Cloud VM + nip.io

> **Recomendado:** despliegue con Docker → ver **[DESPLIEGUE-DOCKER.md](./DESPLIEGUE-DOCKER.md)** (`docker compose up -d --build`).

Este documento describe el despliegue **sin Docker** (Java/Maven/Nginx en la VM).

## Arquitectura en la VM

```
Internet → nip.io (puerto 80)
              ↓
           Nginx
         /     \
   Angular    /cine/* → Gateway :8080 → microservicios
   (estático)              ↓
                        Eureka :8761
                        MySQL (5 bases)
```

El frontend llama a `/cine/...` en el **mismo dominio** (sin CORS). Nginx hace de proxy.

---

## 1. En tu PC (antes de subir)

```powershell
cd E:\DSW-2-Proyecto
.\deploy\preparar-despliegue.ps1
```

Eso exporta las 5 bases a `database-dumps\FECHA\` y compila el frontend en modo producción.

Sube el proyecto a la VM (git clone, SCP, ZIP, etc.) incluyendo `database-dumps`.

---

## 2. Crear la VM en Google Cloud

1. **Compute Engine → Create VM**
   - SO: **Ubuntu 22.04 LTS**
   - Tipo: `e2-standard-2` (2 vCPU, 8 GB) recomendado para demo
   - Disco: 30 GB+
   - Marca **Allow HTTP traffic**

2. **VPC → Firewall** (si no abriste HTTP al crear la VM):
   - Regla entrante: TCP **80** desde `0.0.0.0/0`

3. Anota la **IP externa** (ej. `34.56.78.90`).

4. Tu dominio nip.io será:
   ```
   cinelagarto.34.56.78.90.nip.io
   ```
   (cualquier prefijo + IP + `.nip.io` resuelve a esa IP)

---

## 3. En la VM (primera vez)

```bash
cd ~/DSW-2-Proyecto
chmod +x deploy/*.sh

# Instalar Java, Maven, Node, MySQL, Nginx
sudo ./deploy/setup-vm.sh
```

Edita `deploy/.env`:

```bash
nano deploy/.env
```

```env
VM_IP=34.56.78.90
CINE_HOST=cinelagarto.34.56.78.90.nip.io
PROJECT_DIR=/home/TU_USUARIO/DSW-2-Proyecto
MYSQL_ROOT_PASSWORD=mysql
JWT_SECRET=UnSecretLargoYSeguro2026
SPRING_PROFILES_ACTIVE=prod
```

Configura MySQL (si pide contraseña):

```bash
sudo mysql -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'mysql'; FLUSH PRIVILEGES;"
```

Nginx:

```bash
./deploy/configurar-nginx.sh
```

Importa datos:

```bash
./deploy/importar-bd.sh database-dumps/20260621-1200
```

Compila todo:

```bash
./deploy/build-proyecto.sh
```

Levanta servicios:

```bash
./deploy/stop-servicios.sh   # por si acaso
./deploy/start-servicios.sh
```

Abre en el navegador: **http://cinelagarto.TU_IP.nip.io**

---

## 4. Credenciales de demo

| Rol | Email | Password |
|-----|-------|----------|
| Admin | admin@cinelagarto.com | admin123 |
| Cliente | (tu usuario de prueba) | — |

---

## 5. Comandos útiles

| Acción | Comando |
|--------|---------|
| Ver logs | `tail -f deploy/logs/gateway.log` |
| Parar todo | `./deploy/stop-servicios.sh` |
| Reiniciar | `./deploy/stop-servicios.sh && ./deploy/start-servicios.sh` |
| Reexportar BD en VM | `./deploy/exportar-bd.sh` |
| Recargar nginx | `sudo systemctl reload nginx` |

---

## 6. Checklist expo

- [ ] `seed.funciones.reset-on-startup=false` (perfil `prod` ya lo hace)
- [ ] BD importada con cartelera y funciones
- [ ] Firewall GCP puerto 80 abierto
- [ ] `deploy/.env` con IP y nip.io correctos
- [ ] Probar login, reserva, checkout, QR y control de acceso

---

## 7. Problemas frecuentes

**502 en /cine/** — Gateway no levantó. Revisa `deploy/logs/gateway.log` y que Eureka esté arriba.

**Página en blanco** — Falta build del frontend o ruta nginx incorrecta en `PROJECT_DIR`.

**Funciones vacías tras reinicio** — No importaste BD o `reset-on-startup` sigue en `true` (usa perfil `prod`).

**Cámara QR en móvil** — Usa HTTPS o demo con laptop escaneando el celular del cliente.