# DominicanPeso (DOP) — Paquete de Auditoría v2.0.0

## Estructura del Repositorio

```
dominican-peso-audit/
├── contracts/
│   ├── token/
│   │   ├── DominicanPeso_ERC20_Mainnet.sol    ← Token en Ethereum
│   │   ├── DominicanPeso_BEP20_Mainnet.sol    ← Token en BNB Chain
│   │   └── DominicanPeso_TRC20_Mainnet.sol    ← Token en Tron
│   ├── bridge/
│   │   ├── DominicanPesoBridge_Mainnet.sol    ← Bridge EVM (ETH↔BSC↔Tron)
│   │   └── DominicanPesoBridge_TRC20_Mainnet.sol ← Bridge Tron
│   └── mocks/
│       └── MockERC20.sol                      ← Solo para tests
├── test/
│   ├── DominicanPeso.test.js                  ← 53 tests del token
│   ├── DominicanPesoBridge.test.js            ← 27 tests del bridge
│   └── address-utils.test.js                  ← 37 tests de address utils
├── docs/
│   ├── ARCHITECTURE.md                        ← Flujo completo del sistema
│   ├── ATTACK-VECTORS.md                      ← Vectores y mitigaciones
│   ├── ROLES.md                               ← Sistema de permisos
│   └── AUDIT-SCOPE.md                         ← Scope y áreas de enfoque
├── reports/                                   ← Agregar Slither + coverage
├── scripts/                                   ← Scripts de deploy
├── hardhat.config.js
├── package.json
└── .env.example
```

## Setup Rápido

```bash
npm install
npx hardhat compile
npx hardhat test
```

## Ejecutar Tests con Cobertura

```bash
npx hardhat coverage
```

## Ejecutar Tests con Gas Report

```bash
REPORT_GAS=true npx hardhat test
```

## Documentación para Auditores

| Documento | Contenido |
|---|---|
| `docs/ARCHITECTURE.md` | Flujo completo: mint, redeem, bridge, foundation |
| `docs/ATTACK-VECTORS.md` | 14 vectores de ataque con mitigaciones y preguntas para el auditor |
| `docs/ROLES.md` | Todos los roles, qué habilitan y recomendaciones de configuración |
| `docs/AUDIT-SCOPE.md` | Archivos en scope, prioridades, áreas de enfoque |

## Cambio Crítico v2.0.0

**Nonce Collision Fix en ambos contratos bridge:**

```solidity
// ANTES (v1.x.x) — vulnerable:
mapping(uint256 => mapping(uint256 => bool)) processedNonces;
// processedNonces[sourceChain][nonce]

// AHORA (v2.0.0) — corregido:
mapping(uint256 => mapping(uint256 => mapping(uint256 => bool))) processedNonces;
// processedNonces[sourceChain][destChain][nonce]
```

Ver `docs/ATTACK-VECTORS.md` sección V-09 para el análisis completo.
