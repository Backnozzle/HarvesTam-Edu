# Evidencias del proyecto APT

## Proyecto HarvesTam - Edu

- **Integrantes:** Antonia Lizana, Marcelo Valladares
- **Asignatura:** Capstone
- **Fecha:** 25 de agosto, 2026

---

## Despliegue y Ejecución Local con Docker

Por acuerdos de confidencialidad de uso con el propietario de los datos científicos del _Prosopis tamarugo_, este repositorio público contiene exclusivamente el código fuente de la aplicación (Frontend en Astro, API en FastAPI y orquestación Docker/Nginx) junto con su documentación técnica.

El dataset depurado, el notebook de entrenamiento (`harvestam-edu.py`) y el modelo serializado (`modelo_cuantiles.joblib`) se encuentran resguardados en un repositorio aparte en **Codeberg**:

- **Repositorio de Ciencia de Datos (Acceso restringido):** https://codeberg.org/Marcelo_Valladares/HarvesTam-Edu

### Requisitos previos

- Tener instalado **Git**, **Docker** y **Docker Compose**.

---

## Pasos para levantar y usar el sistema

1. **Clonar este repositorio e ingresar a la carpeta del proyecto:**

```bash
git clone https://github.com/Backnozzle/HarvesTam-Edu.git
cd "HarvesTam-Edu/Fase 2/Evidencias proyecto/Evidencias sistema"
```

2. **Crear la carpeta de destino e incorporar el modelo entrenado:**
   Descarga el archivo `modelo_cuantiles.joblib` desde Codeberg y guárdalo dentro de `backend/modelo/`:

```bash
mkdir -p backend/modelo
```

_(Coloca el archivo descargado exactamente en la ruta `backend/modelo/modelo_cuantiles.joblib`)_

3. **Construir y levantar los contenedores en segundo plano:**

```bash
docker compose up -d --build
```

4. **Verificar que ambos servicios estén activos:**

```bash
docker compose ps
```

Deberías ver los contenedores `harvestam-web` (puerto `8080`) y `harvestam-api` (puerto interno `8000`) en estado `Up`.

5. **Acceder y utilizar la plataforma:**

- Abre tu navegador web e ingresa a: **`http://localhost:8080`**
- Inicia sesión o crea una cuenta de usuario en la pantalla de registro.

---

### Comandos útiles de mantenimiento

- **Ver registros (logs) en tiempo real:**

```bash
docker compose logs -f
```

- **Detener el sistema:**

```bash
docker compose down
```
