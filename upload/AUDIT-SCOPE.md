# DominicanPeso v2.0.0 — Scope de Auditoría

## Contratos en Scope (5 archivos)

| Archivo | Líneas | Prioridad |
|---|---|---|
| `contracts/token/DominicanPeso_ERC20_Mainnet.sol` | ~660 | Alta |
| `contracts/token/DominicanPeso_BEP20_Mainnet.sol` | ~450 | Media (derivado de ERC20) |
| `contracts/token/DominicanPeso_TRC20_Mainnet.sol` | ~540 | Alta (diferente estándar) |
| `contracts/bridge/DominicanPesoBridge_Mainnet.sol` | ~400 | Alta (lógica crítica) |
| `contracts/bridge/DominicanPesoBridge_TRC20_Mainnet.sol` | ~390 | Alta (lógica crítica) |

**Total líneas en scope:** ~2,440

## Fuera de Scope

- `contracts/mocks/MockERC20.sol` — solo para tests
- `bridge/relayer.js`, `oracle/oracle-service.js` — servicios off-chain
- `bridge-ui/index.html` — interfaz web
- Scripts en `scripts/`

## Áreas de Enfoque

1. **Corrección del fix de nonce collision** (v2.0.0) — `processedNonces[src][dst][nonce]`
2. **Seguridad del bridge multi-relayer** — consensus, replay, requestId integrity
3. **Mecánica de colateral** — invariante USDT vs DOP supply
4. **Foundation mint** — vesting, timelock, category caps
5. **Hard cap** — imposibilidad de bypass
6. **Access control** — escalada de privilegios, separación de roles

## Commits

El código entregado corresponde al tag `v2.0.0-audit`.  
No se realizarán cambios al código durante el período de auditoría.

## Contacto

Para preguntas durante la auditoría, contactar al equipo a través del canal acordado.
