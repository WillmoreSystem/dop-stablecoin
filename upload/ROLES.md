# DominicanPeso (DOP) — Sistema de Roles y Permisos

Este documento describe cada rol, qué funciones habilita, quién debe tenerlo y las consideraciones de seguridad.

---

## Token — DominicanPeso (ERC-20 / BEP-20)

Los roles son gestionados por OpenZeppelin AccessControl v5.4. Cada rol tiene su propio admin (por defecto: `DEFAULT_ADMIN_ROLE`).

---

### DEFAULT_ADMIN_ROLE
**Keccak256:** `0x0000000000000000000000000000000000000000000000000000000000000000`

| Función habilitada | Descripción |
|---|---|
| `grantRole(role, account)` | Otorgar cualquier rol a cualquier cuenta |
| `revokeRole(role, account)` | Revocar cualquier rol |
| `setOracle(address)` | Cambiar el feed de precio Chainlink |
| `setFees(mintFee, redeemFee)` | Cambiar fees de mint/redeem (máx 1% cada uno) |
| `emergencyWithdraw(to, amount)` | Retirar USDT del contrato en emergencias |
| `setFoundationWallets(...)` | Configurar wallets de distribución de foundation |

**Quién debe tenerlo:** Multisig Gnosis Safe, mínimo 3-de-5 firmantes.

**Riesgo si es comprometido:** Alto — puede otorgarse todos los demás roles. Con `emergencyWithdraw` puede vaciar las reservas USDT.

**Recomendación:** El deployer debe transferir este rol al multisig inmediatamente después del deploy y hacer `renounceRole` de su wallet personal.

---

### MINTER_ROLE
**Keccak256:** `keccak256("MINTER_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `adminMint(to, amount)` | Acuñar DOP directamente a cualquier dirección |

**Quién debe tenerlo:** **Exclusivamente el contrato bridge** de esta red. No wallets humanas.

**Riesgo si es comprometido:** Crítico — permite acuñar DOP sin colateral hasta el hard cap.

**Configuración post-deploy:**
```javascript
await token.grantRole(MINTER_ROLE, bridge.address);
// NO otorgar a ninguna wallet humana en producción
```

---

### PAUSER_ROLE
**Keccak256:** `keccak256("PAUSER_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `pause()` | Pausa mint, redeem, adminMint |
| `unpause()` | Reanuda operaciones |

**Quién debe tenerlo:** Multisig o wallet de seguridad dedicada con respuesta rápida (<15 min).

**Riesgo si es comprometido:** Medio — puede pausar el protocolo indefinidamente (griefing), pero no puede robar fondos.

---

### ORACLE_ROLE
**Keccak256:** `keccak256("ORACLE_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `setManualRate(newRate)` | Actualizar tasa DOP/USD (rango: 10–2000 DOP/USD) |
| `setUseManualRate(bool)` | Activar/desactivar uso de Chainlink |

**Quién debe tenerlo:** Wallet del servicio oracle (`oracle/oracle-service.js`). Se recomienda una wallet dedicada distinta al admin.

**Riesgo si es comprometido:** Alto — puede fijar una tasa extrema y permitir mint a precio incorrecto durante el intervalo de actualización (15 min). El rango forzado (10–2000 DOP/USD) limita el daño máximo.

**Configuración post-deploy:**
```javascript
await token.grantRole(ORACLE_ROLE, oracleWallet.address);
```

---

### TREASURY_ROLE
**Keccak256:** `keccak256("TREASURY_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `setFeeCollector(address)` | Cambiar la wallet que recibe los fees |

**Quién debe tenerlo:** Multisig de tesorería.

**Riesgo si es comprometido:** Bajo — solo puede redirigir futuros fees, no los ya acumulados ni el colateral.

---

### FOUNDATION_ROLE
**Keccak256:** `keccak256("FOUNDATION_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `proposeFoundationMint(to, amount, category)` | Proponer foundation mint (queda en timelock 48h) |
| `executeFoundationMint(proposalId)` | Ejecutar propuesta después del timelock |
| `cancelFoundationMint(proposalId)` | Cancelar propuesta pendiente |
| `claimVestingTranche(tranche)` | Marcar tramo de vesting como reclamado |

**Quién debe tenerlo:** Multisig de foundation (puede ser la misma que admin o separada).

**Riesgo si es comprometido:** Medio — puede acuñar hasta 10M DOP fuera del colateral. Limitado por el cap y el vesting. El timelock de 48h da tiempo a detectar y responder.

---

## Bridge — DominicanPesoBridge (EVM)

---

### DEFAULT_ADMIN_ROLE (Bridge)

| Función habilitada | Descripción |
|---|---|
| `grantRole / revokeRole` | Gestionar roles del bridge |
| `addRelayer(address)` | Agregar relayer al conjunto |
| `removeRelayer(address)` | Remover relayer |
| `setThreshold(n)` | Cambiar umbral de confirmaciones |

**Quién debe tenerlo:** Mismo multisig que el token.

---

### ADMIN_ROLE (Bridge)
**Keccak256:** `keccak256("ADMIN_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `addChain(chainId)` | Habilitar nueva cadena destino |
| `removeChain(chainId)` | Deshabilitar cadena destino |
| `setDailyLimit(amount)` | Cambiar límite diario por usuario |
| `setBridgeFee(bps)` | Cambiar fee del bridge (máx 1%) |
| `setAmountLimits(min, max)` | Cambiar montos mínimo/máximo |
| `setFeeCollector(address)` | Cambiar wallet de fees |
| `pause() / unpause()` | Pausar/reanudar el bridge |

**Quién debe tenerlo:** Multisig.

---

### RELAYER_ROLE (Bridge)
**Keccak256:** `keccak256("RELAYER_ROLE")`

| Función habilitada | Descripción |
|---|---|
| `confirmAndExecute(...)` | Confirmar y ejecutar bridge en cadena destino |

**Quién debe tenerlo:** Wallets dedicadas de los relayers (`bridge/relayer.js`). Se recomienda mínimo 3, máximo 7 en producción.

**Riesgo si es comprometido:** Depende del threshold. Si el atacante controla `threshold` relayers simultáneamente, puede ejecutar un bridge con parámetros legítimos (no puede cambiarlos — el requestId lo previene). Lo que SÍ puede hacer si controla todos los relayers: ejecutar solicitudes vencidas antes de expirar, pero no crear solicitudes falsas.

**Riesgo si TODOS los relayers están comprometidos Y son los únicos:** Pueden ejecutar bridges en el orden que quieran, pero no pueden cambiar recipient ni amount.

---

## Configuración Recomendada Post-Deploy

```
ADMIN_WALLET (Gnosis Safe 3-de-5):
  └── DEFAULT_ADMIN_ROLE (token ETH, token BSC, bridge ETH, bridge BSC)
  └── ADMIN_ROLE (bridge ETH, bridge BSC)
  └── PAUSER_ROLE (token ETH, token BSC)
  └── TREASURY_ROLE (token ETH, token BSC)
  └── FOUNDATION_ROLE (token ETH, token BSC)

ORACLE_WALLET (wallet dedicada, sin multisig):
  └── ORACLE_ROLE (token ETH, token BSC)

BRIDGE_CONTRACT_ETH:
  └── MINTER_ROLE (token ETH)

BRIDGE_CONTRACT_BSC:
  └── MINTER_ROLE (token BSC)

RELAYER_WALLET_1, _2, _3 (wallets independientes):
  └── RELAYER_ROLE (bridge ETH, bridge BSC)
```

---

## Tabla de Riesgo por Rol

| Rol | Riesgo si comprometido | Recomendación |
|---|---|---|
| DEFAULT_ADMIN_ROLE | 🔴 Crítico | Multisig 3-de-5 obligatorio |
| MINTER_ROLE | 🔴 Crítico | Solo el contrato bridge, jamás wallet humana |
| ORACLE_ROLE | 🟡 Alto | Wallet dedicada + monitoreo de rate |
| FOUNDATION_ROLE | 🟡 Medio | Multisig, timelock de 48h como protección |
| PAUSER_ROLE | 🟠 Medio | Wallet de respuesta rápida, monitoreo |
| TREASURY_ROLE | 🟢 Bajo | Multisig |
| ADMIN_ROLE (bridge) | 🟡 Alto | Mismo multisig que DEFAULT_ADMIN |
| RELAYER_ROLE | 🟠 Medio | Wallets independientes, threshold ≥ 3 |
