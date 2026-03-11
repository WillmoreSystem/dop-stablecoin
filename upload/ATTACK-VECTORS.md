# DominicanPeso (DOP) — Vectores de Ataque y Mitigaciones

Este documento describe cada vector de ataque considerado durante el diseño y la mitigación implementada. Su propósito es ayudar al equipo de auditoría a enfocar la revisión en los puntos críticos y verificar que las defensas son correctas.

---

## TOKEN — Vectores sobre DominicanPeso

---

### V-01: Mint sin colateral (acuñación desrespaldada)

**Descripción:** Un atacante intenta acuñar DOP sin depositar USDT, creando DOP sin respaldo.

**Mitigación:**
- `mint()` siempre llama `USDT.safeTransferFrom(msg.sender, address(this), usdtAmount)` antes de `_mint()`.
- Si el transferFrom falla (saldo o allowance insuficiente), toda la transacción revierte.
- El bridge usa `adminMint()` que requiere `MINTER_ROLE` — solo el contrato bridge tiene este rol.
- `totalUsdtReserves` se actualiza en cada mint/redeem/withdraw — auditable en todo momento.

**Tests:** `test/DominicanPeso.test.js` → sección "Hard Cap y Supply"

---

### V-02: Bypass del Hard Cap

**Descripción:** Acuñar más de 100B DOP superando el límite absoluto.

**Mitigación:**
- `HARD_CAP` es `constant` — no tiene setter, no puede modificarse post-deploy.
- `_mintWithCap()` es el único punto de acuñación interna y valida `totalSupply() + amount > HARD_CAP` antes de cada mint.
- `mint()`, `adminMint()` y `executeFoundationMint()` todos pasan por `_mintWithCap()`.

**Tests:** `test/DominicanPeso.test.js` → "adminMint no puede superar el hard cap", "mint no puede superar el hard cap"

---

### V-03: Manipulación del Oracle de Tasa

**Descripción:** Manipular la tasa DOP/USD para acuñar más DOP del valor real depositado.

**Mitigación:**
- Rango forzado: `1_000_000 <= rate <= 200_000_000` (10–2000 DOP/USD). `setManualRate()` revierte fuera de rango.
- Stale check: si el feed Chainlink tiene más de 1 hora de antigüedad, el contrato usa `manualRate`.
- Validación de round: si `answeredInRound < roundId` (round incompleto), usa fallback.
- Solo `ORACLE_ROLE` puede cambiar la tasa manualmente.
- El oracle off-chain promedia 3 fuentes independientes antes de publicar.

**Riesgo residual:** Si el rol ORACLE_ROLE es comprometido, un atacante podría setear una tasa extrema (ej: 10 DOP/USD en lugar de 59.50) y acuñar DOP más baratos. Mitigación recomendada: ORACLE_ROLE en multisig o timelock adicional.

---

### V-04: Reentrancy en mint() / redeem()

**Descripción:** Token ERC-777 u otro contrato con hooks de recepción intenta re-entrar durante mint/redeem.

**Mitigación:**
- Ambas funciones tienen modificador `nonReentrant` (OpenZeppelin ReentrancyGuard v5.4).
- El patrón es CEI (checks-effects-interactions): `_burn()` ocurre antes de `safeTransfer()` en redeem. `safeTransferFrom()` ocurre antes de `_mint()` en mint.
- USDT (Tether) no tiene hooks de recepción — no es ERC-777.

---

### V-05: Foundation Mint abusivo (acuñación fuera de vesting)

**Descripción:** FOUNDATION_ROLE intenta acuñar DOP antes de que el vesting lo permita o superar el cap.

**Mitigación:**
- Timelock obligatorio de 48h entre propuesta y ejecución.
- `executeFoundationMint()` verifica `_availableVestingAmount() >= p.amount` — no se puede ejecutar si el vesting no alcanza.
- Cap por categoría: cada categoría tiene su propio límite que no puede superarse.
- Cap total: 10M DOP inmutable. Se verifica en `proposeFoundationMint()` Y en `executeFoundationMint()` (doble check).
- Double-spend: el flag `p.executed` previene ejecución múltiple de la misma propuesta.

---

### V-06: emergencyWithdraw vacía las reservas

**Descripción:** El admin retira todo el USDT del contrato dejando DOP sin respaldo.

**Mitigación:**
- Solo `DEFAULT_ADMIN_ROLE` puede llamarla — se recomienda multisig Gnosis Safe 3-de-5.
- Emite `EmergencyWithdraw` para transparencia pública (monitoreable en Etherscan).
- **Riesgo inherente reconocido:** Esta función es conscientemente un riesgo de centralización a cambio de poder rescatar fondos ante un exploit. La mitigación es el multisig y la transparencia.

---

### V-07: AccessControl — escalada de privilegios

**Descripción:** Un atacante intenta otorgarse roles sin ser el DEFAULT_ADMIN_ROLE.

**Mitigación:**
- OpenZeppelin AccessControl v5.4 — `grantRole()` requiere ser el role admin.
- El `DEFAULT_ADMIN_ROLE` del DEFAULT_ADMIN_ROLE es él mismo (estándar OZ).
- Recomendación: hacer renounceRole del DEFAULT_ADMIN_ROLE del deployer y transferirlo al multisig antes del launch.

---

## BRIDGE — Vectores sobre DominicanPesoBridge

---

### V-08: Replay Attack (mismo bridge ejecutado dos veces)

**Descripción:** Un relayer retransmite la misma solicitud para que los DOP sean acuñados dos veces.

**Mitigación:**
- `executed[requestId] = true` al primer threshold — las confirmaciones siguientes ven `RequestAlreadyExecuted()`.
- `processedNonces[sourceChain][destChain][nonce] = true` — el nonce no puede reutilizarse.
- `requestId` incluye todos los parámetros → cambiar cualquier campo produce un ID diferente.

---

### V-09: Nonce Collision entre destinos (BUG CORREGIDO en v2.0.0)

**Descripción:** ETH→BSC nonce=5 y ETH→TRON nonce=5 marcaban el mismo slot `processedNonces[1][5]`, causando que una transacción legítima fuera rechazada.

**Corrección v2.0.0:**
```solidity
// Antes (v1.x.x): mapping(uint256 => mapping(uint256 => bool))
// Ahora (v2.0.0): mapping(uint256 => mapping(uint256 => mapping(uint256 => bool)))
processedNonces[sourceChain][destChain][nonce]
```

**Tests:** `test/DominicanPesoBridge.test.js` → "FIX v2.0.0 — nonces no colisionan entre destinos"

---

### V-10: Relayer malicioso — minting a dirección arbitraria

**Descripción:** Un relayer con `RELAYER_ROLE` intenta llamar `confirmAndExecute()` con un recipient diferente al original.

**Mitigación:**
- `requestId` incluye `recipient` en el keccak256. Si el relayer cambia recipient → requestId no coincide → `InvalidSignature()`.
- Los demás relayers confirman con el recipient original → la versión maliciosa nunca alcanza threshold.
- Un relayer solo puede confirmar su propia versión de requestId — no puede "revotar" la del otro.

---

### V-11: Un solo relayer compromiso — acuñación unilateral

**Descripción:** Un relayer comprometido intenta minar DOP sin el consensus del resto.

**Mitigación:**
- `threshold = 3` por defecto — necesita 3 confirmaciones independientes.
- `relayerConfirmed[requestId][relayer]` — el mismo relayer no puede confirmar dos veces (`AlreadyConfirmed()`).
- Para que un atacante con 1 relayer pueda ejecutar, necesitaría controlar `threshold - 1` relayers adicionales.

---

### V-12: Bridge Griefing — bloquear transacciones legítimas

**Descripción:** Un atacante llama `confirmAndExecute()` con parámetros incorrectos para marcar un requestId como procesado sin realmente acuñar.

**Mitigación:**
- `confirmAndExecute()` requiere `RELAYER_ROLE` — solo wallets autorizadas pueden llamarla.
- Si los parámetros no coinciden con el requestId → `InvalidSignature()` sin efectos secundarios.
- El nonce solo se marca como procesado cuando `executed[requestId]` pasa a `true` (al alcanzar threshold), no antes.

---

### V-13: Fondos atrapados — threshold inalcanzable

**Descripción:** Los relayers caen o son removidos dejando solicitudes sin suficientes confirmaciones para ejecutar, y los DOP ya fueron quemados en origen.

**Mitigación parcial:**
- `REQUEST_EXPIRY = 24h` — las solicitudes no ejecutadas expiran pero los DOP quemados no se recuperan automáticamente.
- `removeRelayer()` ajusta `threshold` automáticamente si `threshold > totalRelayers`.
- **Riesgo residual reconocido:** Si caen relayers suficientes, los DOP quemados se pierden. La mitigación es infraestructura robusta (5+ relayers en servidores independientes) y monitoreo 24/7 con alertas.

---

### V-14: Pausa y griefing

**Descripción:** El ADMIN_ROLE pausa el bridge bloqueando todas las operaciones.

**Mitigación:**
- Solo `ADMIN_ROLE` puede pausar — se recomienda multisig.
- La pausa es herramienta de seguridad legítima ante incidentes.
- Las solicitudes en vuelo al momento de la pausa pueden ejecutarse cuando se reanude, siempre que no hayan expirado en 24h.

---

## Vectores No Aplicables

| Vector | Por qué no aplica |
|---|---|
| Integer overflow | Solidity ^0.8.24 — overflow nativo revierte |
| Frontrunning en mint/redeem | El precio es el mismo para todos en el mismo bloque |
| Flash loan attack | No hay liquidez interna prestable; el colateral es USDT bloqueado |
| Signature malleability | No se usan firmas ECDSA — el "consensus" es on-chain vía mapping |
| Self-destruct | No se usa `selfdestruct` en ningún contrato |

---

## Preguntas para el Auditor

1. ¿El cálculo de `_availableVestingAmount()` tiene posibilidad de desbordamiento o resultado incorrecto cuando `foundationMinted > total`?
2. ¿La función `getCurrentRate()` puede ser manipulada vía flash loan si Chainlink usa precios de AMMs?
3. ¿Hay algún path donde `totalUsdtReserves` diverja del balance real de USDT del contrato?
4. ¿El pattern CEI en `redeem()` es correcto? (`_burn` antes de `safeTransfer`)
5. ¿Es posible que un relayer construya un `requestId` colisionante con otro legítimo?
6. ¿La condición `if (threshold > totalRelayers && totalRelayers > 0)` en `removeRelayer()` cubre todos los edge cases?
