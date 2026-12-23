<div align="center">

<img src="apps/web/public/favicon.svg" width="72" alt="" />

# AlDía

**Tus gastos, al día.**

Un organizador de finanzas personales pensado para Argentina: registrás lo que entra y lo que sale, ponés topes por categoría y descubrís en qué se te va la plata.

![Vue 3](https://img.shields.io/badge/Vue_3-42b883?logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ed?logo=docker&logoColor=white)
[![CI](https://github.com/TanoBatistella/AlDia/actions/workflows/ci.yml/badge.svg)](https://github.com/TanoBatistella/AlDia/actions/workflows/ci.yml)

### [Ver la app online →](https://aldia-ipf4.onrender.com)

<sub>Usa un plan gratuito: si estaba dormida, la primera carga puede tardar cerca de un minuto.</sub>

Entrá con la cuenta de ejemplo, que ya trae un año de movimientos: `tiziano@aldia.test` / `Yerba-Mate-7351`

<img src="docs/panel.png" alt="Panel de inicio con el resumen del mes, el gasto mensual y la dona por categoría" />

</div>

## Qué hace

- **Panel del mes.** Cuánto gastaste, cuánto te queda, tu categoría principal y la evolución del año.
- **Movimientos.** Ingresos y gastos con búsqueda, filtros y montos escritos como acá: `12.500,50`.
- **Presupuestos.** Un tope mensual por categoría, con aviso antes de pasarte.
- **En qué se va la plata.** Compara con el mes anterior, proyecta el cierre y detecta gastos recurrentes, gastos hormiga y categorías que vienen creciendo.
- **Categorías a tu gusto.** Nombre, color e ícono.
- **Privado.** Cada persona ve únicamente sus propios datos.

| En qué se va la plata | Presupuestos |
| --- | --- |
| ![Comparación de gastos contra el mes anterior](docs/analisis.png) | ![Presupuestos por categoría con su avance](docs/presupuestos.png) |

<div align="center">

**También en el celular**

<img src="docs/celular.png" width="280" alt="AlDía en un celular" />

</div>

## Con qué está hecho

| | |
| --- | --- |
| **Frontend** | Vue 3, TypeScript, Vite, Pinia, Vue Router y Chart.js |
| **Backend** | Node.js, Fastify, TypeScript y Zod |
| **Base de datos** | PostgreSQL, con SQL directo y migraciones versionadas |
| **Calidad** | Vitest, ESLint y GitHub Actions |
| **Infraestructura** | Docker: un solo contenedor sirve la API y la web |

## Probalo en tu computadora

Necesitás Node.js 22 o superior y Docker.

```bash
git clone https://github.com/TanoBatistella/AlDia.git
cd AlDia
npm run setup
npm run dev
```

Abrí <http://localhost:5180> e ingresá con la misma cuenta de ejemplo.

---

<div align="center">

Hecho por [Tiziano Batistella](https://github.com/TanoBatistella)

</div>
