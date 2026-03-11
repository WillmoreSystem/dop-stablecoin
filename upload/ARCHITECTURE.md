# DominicanPeso (DOP) — Arquitectura del Sistema

**Versión:** 2.0.0  
**Fecha:** Marzo 2026  
**Redes:** Ethereum Mainnet (1) · BNB Chain (56) · Tron (728126428)

---

## 1. Visión General

DominicanPeso es una stablecoin colateralizada 1:1 con USDT que representa el Peso Dominicano en cadenas de bloques públicas. El sistema tiene dos componentes independientes:

1. **Token DOP** — contrato de stablecoin en cada red (ERC-20 / BEP-20 / TRC-20)
2. **Bridge** — protocolo de transferencia cross-chain con confirmación de umbral

El sistema opera sin custodio central. El colateral (USDT) vive dentro del contrato de token. Los relayers del bridge son wallets independientes que no pueden crear DOP por sí solos — necesitan alcanzar el threshold de confirmaciones.

---

## 2. Contratos en Scope

| Contrato | Red | Líneas | Rol |
|---|---|---|---|
| `DominicanPeso_ERC20_Mainnet.sol` | Ethereum | 660 | Token principal ETH |
| `DominicanPeso_BEP20_Mainnet.sol` | BNB Chain | 450 | Token principal BSC |
| `DominicanPeso_TRC20_Mainnet.sol` | Tron | 540 | Token principal Tron |
| `DominicanPesoBridge_Mainnet.sol` | ETH + BSC | 390 | Bridge lado EVM |
| `DominicanPesoBridge_TRC20_Mainnet.sol` | Tron | 380 | Bridge lado Tron |

---

## 3. Mecánica de Colateral (Token)

### 3.1 Mint (USDT → DOP)

```
Usuario deposita X USDT
  ↓
Contrato consulta tasa DOP/USD (Chainlink o manualRate)
  ↓
grossDOP = X_USDT * rate / RATE_PRECISION
fee_DOP  = grossDOP * mintFeeBps / 10_000      (default: 0.10%)
netDOP   = grossDOP - fee_DOP
  ↓
Contrato acuña netDOP → usuario
Contrato acuña fee_DOP → feeCollector
USDT queda bloqueado en el contrato (colateral)
```

**Invariante garantizada:** `totalUsdtReserves >= totalSupply() / rate` siempre que no se use `emergencyWithdraw`.

### 3.2 Redeem (DOP → USDT)

```
Usuario quema Y DOP
  ↓
grossUSDT = Y_DOP * RATE_PRECISION / rate
fee_USDT  = grossUSDT * redeemFeeBps / 10_000  (default: 0.15%)
netUSDT   = grossUSDT - fee_USDT
  ↓
Contrato quema Y DOP del usuario
Contrato transfiere netUSDT → usuario
Contrato transfiere fee_USDT → feeCollector
totalUsdtReserves -= grossUSDT
```

### 3.3 Oracle de Tasa

La tasa DOP/USD tiene tres fuentes por prioridad:

1. **Chainlink Feed** — si `useManualRate = false` Y feed responde Y respuesta < 1h de antigüedad
2. **manualRate** — fallback si Chainlink falla, está stale o no está configurado
3. **Rango válido** — la tasa debe estar entre 10.00000 y 2000.00000 DOP/USD

El oracle off-chain consulta 3 APIs externas (OpenExchangeRates, ExchangeRate-API, CurrencyAPI), calcula el promedio y llama `setManualRate()` cada 15 minutos.

### 3.4 Hard Cap

```solidity
uint256 public constant HARD_CAP = 100_000_000_000 * 1e6; // 100B DOP
```

Constante inmutable sin setter. Validada en `_mintWithCap()` antes de **cada** acuñación. Si `totalSupply() + amount > HARD_CAP` revierte con `HardCapExceeded()`.

---

## 4. Foundation Mint

El protocolo reserva **10,000,000 DOP** para la fundación en 5 tramos de vesting a 12 meses.

### 4.1 Schedule de Vesting

| Tramo | Mes | DOP | % |
|---|---|---|---|
| 0 | Mes 0 (deploy) | 4,000,000 | 40% |
| 1 | Mes 3 | 1,000,000 | 10% |
| 2 | Mes 6 | 3,000,000 | 30% |
| 3 | Mes 9 | 1,000,000 | 10% |
| 4 | Mes 12 | 1,000,000 | 10% |

### 4.2 Flujo Timelock (2 pasos obligatorios)

```
proposeFoundationMint(to, amount, category)
  ↓ Verifica: foundationCap, hardCap, categoryLimit
  ↓ Guarda propuesta con proposedAt = block.timestamp
  ↓ Emite FoundationProposed

[Esperar 48 horas obligatorias]

executeFoundationMint(proposalId)
  ↓ Verifica: timelock expirado, no ejecutada, no cancelada
  ↓ Verifica: vesting disponible >= amount
  ↓ Doble verificación: foundationCap, hardCap
  ↓ Acuña DOP → to
```

### 4.3 Categorías

| Categoría | Cap |
|---|---|
| `"marketing"` | 2,000,000 DOP |
| `"community"` | 2,000,000 DOP |
| `"commerce"` | 1,500,000 DOP |
| `"team"` | 2,500,000 DOP |
| `"reserve"` | 2,000,000 DOP |

---

## 5. Mecánica del Bridge

### 5.1 Flujo Completo (ejemplo ETH → BSC)

```
[ORIGEN: Ethereum]
Usuario: token.approve(bridge, amount)
Usuario: bridge.initiateBridge(recipient, amount, destChain=56)
  ↓
Bridge: valida monto, cadena, límite diario
Bridge: nonce = ++outboundNonce[destChain]
Bridge: quema DOP del usuario
Bridge: requestId = keccak256(todos los parámetros)
Bridge: emite BridgeInitiated(requestId, ...)

─────────────────────────

[Off-chain: 3 Relayers]
Detectan BridgeInitiated en Ethereum
Cada uno llama en BSC:
  bridge.confirmAndExecute(requestId, params...)

─────────────────────────

[DESTINO: BNB Chain]
Cada confirmación:
  ✓ Verifica nonce no procesado [src][dst][n]  ← FIX v2.0.0
  ✓ Verifica request no expirado (<24h)
  ✓ Recomputa y verifica requestId
  ✓ Verifica relayer no confirmó antes
  ✓ Incrementa confirmationCount

Al alcanzar threshold (3):
  → executed[requestId] = true
  → processedNonces[1][56][nonce] = true
  → token.adminMint(recipient, netAmt)
  → token.adminMint(feeCollector, fee)
  → emite BridgeCompleted
```

### 5.2 Fix v2.0.0 — Nonce Collision

**Problema (v1.x.x):** `processedNonces[sourceChain][nonce]` — ETH→BSC nonce=5 y ETH→TRON nonce=5 compartían el mismo slot, bloqueando transacciones legítimas.

**Solución (v2.0.0):** `processedNonces[sourceChain][destChain][nonce]` — cada combinación origen+destino+nonce es independiente.

### 5.3 requestId Anti-Tampering

```solidity
requestId = keccak256(abi.encodePacked(
    sender, recipient, grossAmount, netAmount, fee,
    sourceChain, destChain, nonce, timestamp
))
```

Cualquier modificación de un parámetro produce un requestId diferente → `InvalidSignature`. Los relayers solo pueden retransmitir, no modificar.

### 5.4 Expiración

Solicitudes expiran en 24h. Si los relayers no alcanzan threshold en ese tiempo, los DOP quemados en origen no pueden recuperarse automáticamente — se requiere intervención del admin.

---

## 6. Dependencias Externas

| Dependencia | Versión | Uso |
|---|---|---|
| OpenZeppelin Contracts | 5.4.0 | ERC20, AccessControl, ReentrancyGuard, Pausable, SafeERC20 |
| Chainlink AggregatorV3Interface | — | Feed opcional de precio DOP/USD |
| USDT ETH | `0xdAC17F958D2ee523a2206206994597C13D831ec7` | Colateral en Ethereum |
| USDT BSC | `0x55d398326f99059fF775485246999027B3197955` | Colateral en BNB Chain |

---

## 7. Fuera de Scope

Los servicios off-chain (relayer.js, oracle-service.js), la UI (index.html) y los scripts de deploy no son parte del scope de la auditoría de contratos.
