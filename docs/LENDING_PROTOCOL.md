# DOP Lending Protocol

**Versión:** 1.0.0  
**Fecha:** Enero 2025  
**Arquitectura:** Compound III Style

---

## 1. Visión General

El protocolo de préstamos DOP (DOP Lend) es una plataforma DeFi que permite a los usuarios:
- Depositar activos como colateral
- Pedir prestado USDT contra su colateral
- Ganar intereses sobre sus depósitos
- Liquidar posiciones underwater

### 1.1 Características Principales

| Característica | Descripción |
|---|---|
| Activo Base | USDT (único activo que se puede tomar prestado) |
| Colaterales | DOP, ETH, BNB, TRX y otros activos soportados |
| Modelo de Tasa | Jump Interest Rate Model con kink |
| Liquidaciones | Automatizadas con incentivo del 8% |
| Factor de Cierre | 50% máximo de liquidación por transacción |

---

## 2. Arquitectura del Sistema

### 2.1 Diagrama de Contratos

```
┌──────────────────────────────────────────────────────────────────┐
│                     DOP Lending Protocol                          │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────────┐      ┌─────────────────┐                   │
│  │  DOPComptroller │◄────►│ DOPLendingPool  │                   │
│  │                 │      │                 │                   │
│  │ - Gestión de    │      │ - Depósitos     │                   │
│  │   mercados      │      │ - Préstamos     │                   │
│  │ - Factores de   │      │ - Liquidaciones │                   │
│  │   colateral     │      │ - Intereses     │                   │
│  └────────┬────────┘      └────────┬────────┘                   │
│           │                        │                             │
│           ▼                        ▼                             │
│  ┌─────────────────┐      ┌─────────────────┐                   │
│  │ DOPPriceOracle  │      │ DOPMintableLToken│                   │
│  │                 │      │                 │                   │
│  │ - Precios       │      │ - lDOP, lUSDT   │                   │
│  │ - Chainlink     │      │ - lETH, lBNB    │                   │
│  │ - Fallback      │      │ - Exchange Rate │                   │
│  └─────────────────┘      └─────────────────┘                   │
│                                    ▲                             │
│                                    │                             │
│                           ┌─────────────────┐                   │
│                           │ DOPInterestRate │                   │
│                           │    Model        │                   │
│                           │                 │                   │
│                           │ - Jump Model    │                   │
│                           │ - Kink: 80%     │                   │
│                           └─────────────────┘                   │
└──────────────────────────────────────────────────────────────────┘
```

### 2.2 Contratos Principales

#### DOPComptroller
El controlador central que gestiona:
- Lista de mercados de colateral
- Factores de colateral por activo
- Umbrales de liquidación
- Verificación de liquidez de cuentas

#### DOPLendingPoolV2
El pool de préstamos que maneja:
- Depósitos de colateral
- Préstamos de USDT
- Repagos de deuda
- Liquidaciones
- Acumulación de intereses

#### DOPMintableLToken
Tokens de liquidez que representan depósitos:
- lDOP, lUSDT, lETH, lBNB, lTRX
- Tasa de cambio creciente (acumula intereses)
- ERC-20 compatible

#### DOPPriceOracle
Oráculo de precios:
- Integración con Chainlink
- Precios manuales como fallback
- Actualización de DOP/USD

#### DOPInterestRateModel
Modelo de tasas de interés:
- Base rate: 2% anual
- Multiplier: 10%
- Jump multiplier: 200%
- Kink: 80% utilización

---

## 3. Flujo de Operaciones

### 3.1 Depositar Colateral (Supply)

```
Usuario tiene 10,000 DOP
    │
    ▼
┌─────────────────────────────────────┐
│ 1. Aprobar DOP → LendingPool        │
│    approve(pool, 10000 * 1e6)       │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ 2. Depositar en el pool             │
│    depositCollateral(DOP, 10000)    │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ 3. Comptroller registra colateral   │
│    - Actualiza totalCollateral      │
│    - Emite evento Deposit           │
└─────────────────────────────────────┘
                  │
                  ▼
Usuario tiene 10,000 DOP como colateral
Valor USD: $166.67 (a tasa 60 DOP/USD)
```

### 3.2 Pedir Prestado (Borrow)

```
Usuario con $166.67 de colateral
    │
    ▼
┌─────────────────────────────────────┐
│ Calcular capacidad de préstamo:     │
│ - Factor de colateral DOP: 60%      │
│ - Máximo: $166.67 × 0.60 = $100     │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ Usuario solicita $50 USDT           │
│ borrow(50 * 1e6)                    │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ Verificaciones:                     │
│ ✓ Liquidez suficiente en pool       │
│ ✓ $50 ≤ $100 (límite)               │
│ ✓ Factor de salud > 1               │
└─────────────────┬───────────────────┘
                  │
                  ▼
Usuario recibe 50 USDT
Deuda: $50 + intereses acumulados
```

### 3.3 Liquidación

```
Posición underwater (Factor de Salud < 1)
    │
    ▼
┌─────────────────────────────────────┐
│ Condiciones de liquidación:         │
│ - Health Factor < 1.0               │
│ - Máximo 50% de deuda (close factor)│
│ - Incentivo: 8% bonus               │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ Ejemplo:                            │
│ - Deuda: $100                       │
│ - Colateral: $90 DOP                │
│ - Health Factor: 0.9                │
└─────────────────┬───────────────────┘
                  │
                  ▼
┌─────────────────────────────────────┐
│ Liquidador paga $50 USDT            │
│ Recibe: $50 × 1.08 = $54 en DOP     │
│ Profit: $4 (8% de bonus)            │
└─────────────────────────────────────┘
```

---

## 4. Modelo de Tasas de Interés

### 4.1 Jump Rate Model

```
Tasa de Préstamo
    │
    │         ▲
    │        /│  Jump Multiplier (200%)
    │       / │
    │      /  │
    │     /   │
    2%───●────●─── Kink (80% utilización)
    │   /     │
    │  /      │
    │ /       │
    │/        │
    └─────────┼──────────────────────────
              Utilización
              
Antes del Kink: rate = base + utilization × multiplier
Después del Kink: rate = base + kink × multiplier + (util - kink) × jump
```

### 4.2 Parámetros por Defecto

| Parámetro | Valor | Descripción |
|---|---|---|
| Base Rate | 2% | Tasa mínima cuando utilización = 0 |
| Multiplier | 10% | Pendiente antes del kink |
| Jump Multiplier | 200% | Pendiente después del kink |
| Kink | 80% | Punto de inflexión |
| Reserve Factor | 10% | Porcentaje de intereses para reservas |

### 4.3 Ejemplo de Cálculo

```
Utilización: 50%
Tasa = 2% + (50% × 10%) = 2% + 5% = 7% APY

Utilización: 90%
Normal = 2% + (80% × 10%) = 10%
Excess = (90% - 80%) × 200% = 20%
Tasa = 10% + 20% = 30% APY
```

---

## 5. Factores de Colateral

### 5.1 Configuración por Activo

| Activo | Factor de Colateral | Umbral de Liquidación | LTV Efectivo |
|---|---|---|---|
| DOP | 60% | 75% | 60% |
| USDT | 80% | 85% | 80% |
| ETH | 70% | 80% | 70% |
| BNB | 70% | 80% | 70% |
| TRX | 65% | 75% | 65% |

### 5.2 Cálculo de Factor de Salud

```
Health Factor = (Σ collateral × price × liquidationThreshold) / totalBorrow

Ejemplo:
- Colateral: 10,000 DOP @ $0.01667 = $166.67
- Deuda: $50 USDT
- Umbral: 75%

HF = ($166.67 × 0.75) / $50 = $125 / $50 = 2.5

Interpretación:
- HF >= 2: Posición saludable ✅
- HF 1.5-2: Precaución ⚠️
- HF 1-1.5: Riesgo de liquidación 🔴
- HF < 1: Puede ser liquidada ❌
```

---

## 6. Integración con DOP Existente

### 6.1 Uso de Reservas USDT

El protocolo de lending puede utilizar las reservas de USDT del contrato DOP existente:

```solidity
// Opción A: Usar reservas del contrato DOP
function setUseDOPReserves(bool enabled) external onlyAdmin {
    useDOPReserves = enabled;
}

// El lending pool puede solicitar USDT del contrato DOP
function borrowFromDOPReserves(uint256 amount) internal {
    if (useDOPReserves) {
        IDOPContract(dopToken).withdrawReserves(address(this), amount);
    }
}
```

### 6.2 Beneficios de la Integración

1. **Liquidez Inicial**: Las reservas de USDT del DOP proporcionan liquidez inicial
2. **Rendimiento**: Los USDT reservados generan intereses en lugar de estar inactivos
3. **Circular Economy**: Los usuarios pueden:
   - Mint DOP con USDT
   - Depositar DOP como colateral
   - Pedir prestado USDT
   - Usar USDT para más mint

---

## 7. Seguridad

### 7.1 Medidas Implementadas

| Medida | Implementación |
|---|---|
| Reentrancy | ReentrancyGuard en todas las funciones críticas |
| Pausable | Pausa de emergencia por ADMIN_ROLE |
| Access Control | OpenZeppelin AccessControl con roles específicos |
| SafeERC20 | Transferencias seguras de tokens |
| Overflow | Solidity 0.8+ con verificación nativa |

### 7.2 Roles del Sistema

| Rol | Permisos |
|---|---|
| DEFAULT_ADMIN | Gestión de roles, configuración crítica |
| ADMIN_ROLE | Añadir mercados, cambiar parámetros |
| ORACLE_ROLE | Actualizar precios |
| LIQUIDATOR_ROLE | Ejecutar liquidaciones |
| PAUSER_ROLE | Pausar/reanudar contrato |

### 7.3 Vectores de Ataque Mitigados

1. **Flash Loan Attack**: No hay dependencia de precios de AMM
2. **Oracle Manipulation**: Chainlink con heartbeat y fallback manual
3. **Liquidation Cascade**: Close factor limita liquidaciones parciales
4. **Interest Rate Manipulation**: Modelo predecible y auditado

---

## 8. API Endpoints

### 8.1 Markets

```typescript
GET /api/lending/markets?chainId=1

Response:
{
  "chainId": 1,
  "markets": [
    {
      "id": "dop",
      "symbol": "DOP",
      "collateralFactor": 60,
      "supplyAPY": 3.2,
      "borrowAPY": 5.5,
      ...
    }
  ],
  "stats": {
    "totalValueLocked": 10400000,
    "totalBorrowed": 4850000
  }
}
```

### 8.2 Position

```typescript
GET /api/lending/position/{address}?chainId=1

Response:
{
  "totalCollateralUSD": 166.67,
  "totalBorrowedUSD": 50,
  "healthFactor": 2.5,
  "availableToBorrow": 50,
  "positions": [...]
}
```

### 8.3 Operations

```typescript
POST /api/lending/position/{address}

Body:
{
  "operation": "supply",
  "marketId": "dop",
  "amount": "10000",
  "chainId": 1
}
```

---

## 9. Frontend

### 9.1 Componentes Principales

- **MarketsTable**: Lista de mercados con APY, LTV, liquidez
- **PositionCard**: Muestra colateral, deuda, health factor
- **OperationPanel**: Panel para supply/withdraw/borrow/repay
- **RiskIndicator**: Visualización del nivel de riesgo

### 9.2 Flujo de Usuario

1. Conectar wallet (MetaMask, WalletConnect, etc.)
2. Ver mercados disponibles
3. Seleccionar activo y operación
4. Aprobar token (si es necesario)
5. Ejecutar transacción
6. Ver posición actualizada

---

## 10. Roadmap

### Phase 1: MVP ✅
- [x] Contratos base (Comptroller, Pool, Oracle)
- [x] Frontend básico
- [x] API endpoints

### Phase 2: Testing
- [ ] Testnet deployment
- [ ] Security audit
- [ ] Bug bounty

### Phase 3: Mainnet
- [ ] Mainnet deployment
- [ ] Liquidity mining
- [ ] Governance token

### Phase 4: Features
- [ ] Flash loans
- [ ] Cross-chain lending
- [ ] Leveraged positions

---

## 11. Contacto

Para preguntas sobre el protocolo, contactar al equipo de desarrollo.

**Documentación adicional:**
- [Contratos Inteligentes](/contracts/)
- [API Reference](/api/)
- [Guía de Integración](/docs/integration.md)
