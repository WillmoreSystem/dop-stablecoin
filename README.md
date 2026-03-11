# 🇩🇴 DOP Stablecoin DApp

<div align="center">
  <img src="public/images/logo-dop.png" alt="DOP Logo" width="120" height="120">
  
  **Dominican Peso Stablecoin - Multi-chain DeFi Platform**
  
  [![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
  [![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
</div>

---

## 📋 Descripción

DOP es una stablecoin respaldada 1:1 con USDT, diseñada para proporcionar estabilidad de precios en el ecosistema DeFi. La plataforma permite mintear, redimir, transferir entre cadenas y participar en protocolos de préstamos.

### Características Principales

- 🪙 **Mint/Redeem**: Intercambia USDT por DOP y viceversa
- 🌉 **Bridge**: Transferencias cross-chain entre Ethereum, BSC y Tron
- 💸 **Remesas**: Envía DOP a números de teléfono
- 💰 **Lending**: Protocolo de préstamos estilo Compound III
- 📊 **Dashboard**: Visualización de balances y transacciones

---

## 🛠️ Stack Tecnológico

| Categoría | Tecnología |
|-----------|------------|
| **Framework** | Next.js 16 (App Router) |
| **Lenguaje** | TypeScript 5 |
| **Estilos** | Tailwind CSS 4 |
| **Componentes** | shadcn/ui + Radix UI |
| **Web3** | wagmi v3 + viem v2 + Web3Modal |
| **Estado** | Zustand + TanStack Query |
| **Base de Datos** | Prisma + SQLite |

---

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js 18+ o Bun
- Git
- Una wallet (MetaMask, WalletConnect, etc.)

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/TU_USUARIO/dop-stablecoin-dapp.git
cd dop-stablecoin-dapp

# Instalar dependencias
npm install
# o con bun
bun install

# Iniciar servidor de desarrollo
npm run dev
# o con bun
bun run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

---

## 📁 Estructura del Proyecto

```
src/
├── app/                    # Next.js App Router
│   ├── page.tsx           # Dashboard principal
│   ├── mint/              # Módulo de minteo
│   ├── redeem/            # Módulo de redención
│   ├── bridge/            # Bridge cross-chain
│   ├── remittance/        # Sistema de remesas
│   ├── lending/           # Protocolo de préstamos
│   └── api/               # API routes
├── components/
│   ├── ui/                # Componentes shadcn/ui
│   └── sections/          # Secciones de la landing
├── hooks/                 # Custom hooks
│   ├── useWallet.ts       # Conexión de wallet
│   ├── useDOPBalance.ts   # Balances multi-chain
│   ├── useMint.ts         # Lógica de minteo
│   ├── useRedeem.ts       # Lógica de redención
│   ├── useBridge.ts       # Lógica de bridge
│   └── useLending.ts      # Lógica de préstamos
├── contracts/
│   ├── abis/              # ABIs de contratos
│   └── addresses.ts       # Direcciones por red
├── context/               # React contexts
│   └── LanguageContext.tsx # i18n (EN/ES)
└── config/
    ├── chains.ts          # Configuración de redes
    └── wagmi.ts           # Configuración Web3
```

---

## 🔗 Redes Soportadas

| Red | Chain ID | DOP Address | Bridge Address |
|-----|----------|-------------|----------------|
| **Ethereum** | 1 | `0x1234...` | `0x3456...` |
| **BSC** | 56 | `0x1234...` | `0x3456...` |
| **Tron** | - | `TXYZ...` | `TABC...` |

---

## 💰 Comisiones

| Operación | Fee |
|-----------|-----|
| Mint | 0.10% |
| Redeem | 0.15% |
| Bridge | 0.20% |

---

## 🌐 Despliegue en Vercel

### Opción 1: Desde GitHub (Recomendado)

1. Sube el código a GitHub
2. Ve a [vercel.com](https://vercel.com)
3. Click en "New Project"
4. Importa tu repositorio
5. Click en "Deploy"

### Opción 2: Con Vercel CLI

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel
```

---

## 🔐 Variables de Entorno

Crear archivo `.env.local`:

```env
# WalletConnect Project ID
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=tu_project_id

# Contratos (opcional, hay defaults)
NEXT_PUBLIC_DOP_ADDRESS=0x...
NEXT_PUBLIC_BRIDGE_ADDRESS=0x...
```

---

## 📝 Scripts Disponibles

```bash
npm run dev      # Servidor de desarrollo
npm run build    # Build de producción
npm run start    # Servidor de producción
npm run lint     # Linting con ESLint
```

---

## 🤝 Contribuir

1. Fork del repositorio
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit de cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abrir Pull Request

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver [LICENSE](LICENSE) para más detalles.

---

<div align="center">
  Hecho con ❤️ para la comunidad Dominicana 🇩🇴
</div>
