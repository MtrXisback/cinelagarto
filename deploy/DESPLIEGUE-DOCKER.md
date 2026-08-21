# Despliegue Cine Lagarto — Docker Compose + Google Cloud

## Arquitectura

```
Internet → nip.io :80
              ↓
         nginx (Angular + proxy)
              ↓
         ms-cine-gateway :8080
              ↓
    Eureka + 5 microservicios + MySQL
```

Un solo comando levanta todo. La VM solo necesita **Docker** (16 GB RAM recomendado).

---

## 1. En tu PC (Windows)

```powershell
cd E:\DSW-2-Proyecto
.\deploy\preparar-despliegue.ps1 -Docker
```

Eso:
- Exporta las 5 bases a `database-dumps\FECHA\`
- Compila el frontend (opcional para validar; Docker lo vuelve a compilar)
- Copia los `.sql` a `docker\mysql\init\` para el primer arranque de MySQL

Sube el proyecto a la VM (git, SCP o ZIP) **incluyendo** `docker\mysql\init\*.sql`.

---

## 2. Crear VM en Google Cloud

| Campo | Valor |
|-------|-------|
| SO | Ubuntu 22.04 LTS |
| Tipo | **e2-standard-4** (4 vCPU, **16 GB**) |
| Disco | 50 GB SSD |
| Firewall | ✅ Allow HTTP traffic |

Anota la **IP externa** → dominio: `http://cinelagarto.TU_IP.nip.io`

---

## 3. En la VM (primera vez)

```bash
cd ~/DSW-2-Proyecto
chmod +x deploy/*.sh

# Instalar Docker
sudo ./deploy/docker-setup-vm.sh
```

Cierra sesión SSH y vuelve a entrar (grupo `docker`).

```bash
cd ~/DSW-2-Proyecto

# Variables de entorno
cp .env.example .env
nano .env
```

Ejemplo `.env`:

```env
VM_IP=34.56.78.90
CINE_HOST=cinelagarto.34.56.78.90.nip.io
HTTP_PORT=80
MYSQL_ROOT_PASSWORD=mysql
JWT_SECRET=UnSecretLargoYSeguro2026
SPRING_PROFILES_ACTIVE=prod
```

Si **no** copiaste los SQL antes, prepáralos ahora:

```bash
./deploy/docker-prepare-init.sh database-dumps/20260621-1200
```

Levanta todo (primera vez tarda ~15–25 min por los builds Maven):

```bash
docker compose up -d --build
```

Sigue el progreso:

```bash
docker compose ps
docker compose logs -f ms-cine-gateway
```

Abre: **http://cinelagarto.TU_IP.nip.io**

---

## 4. Credenciales demo

| Rol | Email | Password |
|-----|-------|----------|
| Admin | admin@cinelagarto.com | admin123 |

---

## 5. Comandos útiles

| Acción | Comando |
|--------|---------|
| Ver estado | `docker compose ps` |
| Logs gateway | `docker compose logs -f ms-cine-gateway` |
| Logs de un servicio | `docker compose logs -f ms-cine-funciones` |
| Parar todo | `docker compose down` |
| Parar y borrar BD | `docker compose down -v` |
| Rebuild tras cambios | `docker compose up -d --build` |
| Reiniciar un servicio | `docker compose restart ms-cine-gateway` |
| Importar BD (volumen ya creado) | `./deploy/docker-import-bd.sh database-dumps/FECHA` |

---

## 6. Servicios internos

| Contenedor | Puerto interno | BD |
|------------|----------------|-----|
| cine-mysql | 3306 | 5 bases |
| cine-discovery | 8761 | — |
| cine-pelicula | 8081 | cine_pelicula_db |
| cine-infraestructura | 8082 | cine_db |
| cine-funciones | 8083 | cine_funciones_db |
| cine-reservas | 8084 | cine_reservas_db |
| cine-usuarios | 8085 | cine_usuarios_db |
| cine-gateway | 8080 | — |
| cine-nginx | 80 → host | — |

Solo **nginx** expone puerto al exterior (80).

---

## 7. Checklist expo

- [ ] VM e2-standard-4 (16 GB)
- [ ] Firewall GCP puerto 80
- [ ] `.env` con IP y nip.io
- [ ] SQL en `docker/mysql/init/` **antes** del primer `up` (o importar después)
- [ ] `docker compose ps` → todos healthy
- [ ] Probar login, reserva, checkout, QR y control de acceso

---

## 8. Problemas frecuentes

**Build muy lento** — Normal la primera vez (7 builds Maven). Siguientes builds usan caché de capas.

**502 o página sin datos** — Espera a que todos los contenedores estén `healthy`:
```bash
docker compose ps
```

**MySQL sin datos** — Los `.sql` solo se importan al **crear el volumen por primera vez**. Si ya corriste `up` sin SQL:
```bash
./deploy/docker-import-bd.sh database-dumps/FECHA
docker compose restart ms-cine-pelicula ms-cine-infrestructura ms-cine-funciones ms-cine-reservas ms-cine-usuarios
```

**Funciones vacías tras reinicio** — Verifica `SEED_FUNCIONES_RESET_ON_STARTUP=false` en compose (ya viene así).

**Permiso denied docker** — Sal y vuelve a entrar por SSH tras `docker-setup-vm.sh`.

---

## 9. Desarrollo local con Docker (opcional)

En tu PC con Docker Desktop:

```powershell
cd E:\DSW-2-Proyecto
.\deploy\preparar-despliegue.ps1 -Docker
docker compose up -d --build
```

Sitio local: **http://localhost**

---

## 10. Activar HTTPS (Let's Encrypt gratis)

Funciona con tu dominio **nip.io** si el puerto **80** está abierto (validación ACME).

### Requisitos

- [ ] El sitio ya abre en HTTP: `http://cinelagarto.TU_IP.nip.io`
- [ ] Firewall GCP: puertos **80** y **443** abiertos
- [ ] Archivos HTTPS del repo en la VM (`docker/nginx/`, `docker-compose.yml`, `deploy/docker-enable-https.sh`)

### En la VM

1. Agrega tu correo al `.env`:

```bash
nano ~/DSW-2-Proyecto/.env
```

```env
CERTBOT_EMAIL=tu-correo@gmail.com
HTTPS_PORT=443
```

2. Recrea nginx con los volúmenes de certbot:

```bash
cd ~/DSW-2-Proyecto
chmod +x deploy/docker-enable-https.sh
docker compose up -d nginx certbot
```

3. Obtén el certificado y activa HTTPS:

```bash
./deploy/docker-enable-https.sh
```

4. Abre:

```
https://cinelagarto.TU_IP.nip.io
```

El contenedor `certbot` renueva el certificado automáticamente cada 12 h (si hace falta).

### Si falla la validación

- Confirma que `http://TU_CINE_HOST` responde desde internet
- Revisa: `docker compose logs certbot`
- El dominio en `.env` (`CINE_HOST`) debe coincidir **exacto** con el que usas en el navegador