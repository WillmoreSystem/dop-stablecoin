# DominicanPeso — Notas sobre Análisis Estático (Slither)

**Versión:** 2.0.0

Este documento lista los warnings esperados de Slither que son **falsos positivos conocidos o decisiones de diseño intencionales**. Presentado al auditor para ahorrar tiempo en la triaje.

---

## Falsos Positivos Conocidos

### FP-01: `timestamp` en `getCurrentRate()` y `rateIsStale()`

**Warning esperado:** `block.timestamp` used for comparison  
**Archivos:** `DominicanPeso_ERC20_Mainnet.sol`, `DominicanPeso_BEP20_Mainnet.sol`, `DominicanPeso_TRC20_Mainnet.sol`

**Por qué es intencional:** `block.timestamp` se usa para medir si el oracle tiene más de 1 hora sin actualizar (`STALE_PERIOD = 3_600`). La precisión requerida es de minutos, no segundos. Un minero que manipule el timestamp ±12 segundos no puede explotar esta lógica de forma significativa.

**Supresión:** `// slither-disable-next-line timestamp` presente en el código.

---

### FP-02: `unused-return` en `getCurrentRate()`

**Warning esperado:** Return value of `latestRoundData()` not used (específicamente `startedAt`)  
**Archivo:** `DominicanPeso_ERC20_Mainnet.sol`

**Por qué es intencional:** `startedAt` se recibe en la desestructuración pero no se usa — solo se necesita `updatedAt` para el chequeo de staleness. La desestructuración completa es necesaria para compilar con la interfaz de Chainlink.

**Supresión:** `// slither-disable unused-return` en el header del archivo.

---

### FP-03: `naming-convention` en `DominicanPeso_BEP20`, `DominicanPeso_TRC20`, `DominicanPesoBridge_TRC20`

**Warning esperado:** Contract name does not follow CamelCase convention (contiene guion bajo)  
**Archivos:** Los tres mencionados

**Por qué es intencional:** Los nombres con guion bajo indican la red (BEP20, TRC20) — convención del proyecto para distinguir los tres deploys del mismo protocolo. El estándar ERC-20 no prohíbe guiones bajos en nombres de contrato.

**Supresión:** `// slither-disable-next-line naming-convention` antes de cada declaración de contrato.

---

### FP-04: `USDT` en mayúsculas (ERC-20 y BEP-20)

**Warning esperado:** Variable name does not follow mixedCase convention (`USDT`)  
**Archivos:** `DominicanPeso_ERC20_Mainnet.sol`, `DominicanPeso_BEP20_Mainnet.sol`

**Por qué es intencional:** `USDT` es un nombre propio (el token), no un acrónimo de variable. Se usa en mayúsculas para claridad en el código (`USDT.safeTransferFrom(...)` es más legible que `usdt.safeTransferFrom(...)`).

**Supresión:** `// slither-disable-next-line naming-convention` antes de la declaración.

---

## Áreas a Investigar (No Son Falsos Positivos)

Estos son puntos donde **esperamos que el auditor enfoque su análisis**:

### A-01: Precisión aritmética en previewMint/previewRedeem

Las fórmulas de conversión implican divisiones enteras que pueden acumular errores de redondeo. En particular:

```solidity
fee = (usdtAmount * rate * mintFeeBps) / (RATE_PRECISION * PRECISION_BPS)
```

Con valores muy pequeños de `usdtAmount`, el fee podría truncarse a 0. ¿Esto crea oportunidades de arbitraje o pérdida significativa para el protocolo?

### A-02: Invariante totalUsdtReserves en redeem()

En `redeem()`, `totalUsdtReserves -= totalUsdt` donde `totalUsdt = usdtOut + fee`. La variable decrece aunque el fee se transfiere al `feeCollector` (no sale del contrato). ¿Puede `totalUsdtReserves` divergir de `USDT.balanceOf(address(this))` y causar problemas en operaciones futuras?

### A-03: _availableVestingAmount() — condición OR en vesting

```solidity
if (vestingClaimed[i] || block.timestamp >= deployTimestamp + vestingDelays[i]) {
    total += vestingAmounts[i];
}
```

El tramo se cuenta si fue reclamado **O** si el tiempo ya pasó. Esto significa que antes de llamar `claimVestingTranche()`, el monto ya puede estar disponible para proponer. ¿Hay una ventana donde se puede proponer pero no ejecutar por falta del `vestingClaimed[i]`?

### A-04: Aritmetica de bridge — requestId reproducible

El `requestId` incluye `block.timestamp` del bloque origen. Los relayers deben conocer este timestamp exacto. ¿Qué pasa si diferentes nodos reportan timestamps distintos para el mismo bloque?

### A-05: emergencyWithdraw no actualiza totalUsdtReserves

`emergencyWithdraw()` transfiere USDT fuera del contrato pero **no actualiza `totalUsdtReserves`**. Después de una llamada a `emergencyWithdraw(amount)`, `totalUsdtReserves` queda mayor que `USDT.balanceOf(address(this))`. Los redeems subsecuentes que pasen la verificación `require(totalUsdtReserves >= totalUsdt)` podrían fallar en el `safeTransfer` real. ¿Es esto un riesgo en escenarios de emergencia parcial?
