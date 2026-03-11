'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type Language = 'en' | 'es'

interface Translations {
  [key: string]: {
    en: string
    es: string
  }
}

export const translations: Translations = {
  // Navbar
  'nav.home': { en: 'Home', es: 'Inicio' },
  'nav.about': { en: 'About', es: 'Acerca de' },
  'nav.features': { en: 'Features', es: 'Características' },
  'nav.architecture': { en: 'Architecture', es: 'Arquitectura' },
  'nav.security': { en: 'Security', es: 'Seguridad' },
  'nav.chains': { en: 'Multi-Chain', es: 'Multi-Cadena' },
  'nav.tokenomics': { en: 'Tokenomics', es: 'Tokenómica' },
  'nav.roadmap': { en: 'Roadmap', es: 'Hoja de Ruta' },
  
  // DApp Navigation
  'nav.dashboard': { en: 'Dashboard', es: 'Panel' },
  'nav.mint': { en: 'Mint', es: 'Acuñar' },
  'nav.redeem': { en: 'Redeem', es: 'Canjear' },
  'nav.bridge': { en: 'Bridge', es: 'Puente' },
  'nav.remesas': { en: 'Remesas', es: 'Remesas' },
  
  // Hero Section
  'hero.tagline': { en: 'The Future of Dominican Peso on Blockchain', es: 'El Futuro del Peso Dominicano en Blockchain' },
  'hero.subtitle': { en: 'A stablecoin collateralized 1:1 with USDT, representing the Dominican Peso on public blockchains. Secure, transparent, and decentralized.', es: 'Una stablecoin colateralizada 1:1 con USDT, representando el Peso Dominicano en blockchains públicas. Segura, transparente y descentralizada.' },
  'hero.cta.explore': { en: 'Explore DOP', es: 'Explorar DOP' },
  'hero.cta.docs': { en: 'Read Docs', es: 'Leer Docs' },
  'hero.version': { en: 'Version 2.0.0', es: 'Versión 2.0.0' },
  
  // Stats
  'stats.backed': { en: 'USDT Backed', es: 'Respaldado por USDT' },
  'stats.hardcap': { en: 'Hard Cap', es: 'Límite Máximo' },
  'stats.networks': { en: 'Networks', es: 'Redes' },
  'stats.relayers': { en: 'Active Relayers', es: 'Relayers Activos' },
  
  // Features Section
  'features.title': { en: 'Why Choose DOP?', es: '¿Por qué elegir DOP?' },
  'features.subtitle': { en: 'Built with cutting-edge technology for maximum security and efficiency', es: 'Construido con tecnología de vanguardia para máxima seguridad y eficiencia' },
  
  'features.stable.title': { en: '1:1 USDT Collateralized', es: 'Colateralizado 1:1 con USDT' },
  'features.stable.desc': { en: 'Every DOP token is fully backed by USDT reserves, ensuring price stability and trust.', es: 'Cada token DOP está totalmente respaldado por reservas de USDT, garantizando estabilidad de precio y confianza.' },
  
  'features.multichain.title': { en: 'Multi-Chain Support', es: 'Soporte Multi-Cadena' },
  'features.multichain.desc': { en: 'Seamlessly operate across Ethereum, BNB Chain, and Tron networks with unified liquidity.', es: 'Opere sin problemas en las redes Ethereum, BNB Chain y Tron con liquidez unificada.' },
  
  'features.bridge.title': { en: 'Cross-Chain Bridge', es: 'Puente entre Cadenas' },
  'features.bridge.desc': { en: 'Secure bridge protocol with threshold confirmation for safe asset transfers between chains.', es: 'Protocolo de puente seguro con confirmación de umbral para transferencias de activos seguras entre cadenas.' },
  
  'features.governance.title': { en: 'Decentralized Governance', es: 'Gobernanza Descentralizada' },
  'features.governance.desc': { en: 'Community-driven protocol with transparent decision-making processes.', es: 'Protocolo impulsado por la comunidad con procesos de toma de decisiones transparentes.' },
  
  'features.speed.title': { en: 'Fast Transactions', es: 'Transacciones Rápidas' },
  'features.speed.desc': { en: 'Optimized smart contracts for minimal gas fees and lightning-fast confirmations.', es: 'Contratos inteligentes optimizados para tarifas de gas mínimas y confirmaciones ultrarrápidas.' },
  
  'features.audit.title': { en: 'Audited & Secure', es: 'Auditado y Seguro' },
  'features.audit.desc': { en: 'Comprehensive security audits and OpenZeppelin 5.4.0 integration for maximum protection.', es: 'Auditorías de seguridad integrales e integración con OpenZeppelin 5.4.0 para máxima protección.' },
  
  // Architecture Section
  'architecture.title': { en: 'How It Works', es: 'Cómo Funciona' },
  'architecture.subtitle': { en: 'A robust architecture designed for security and scalability', es: 'Una arquitectura robusta diseñada para seguridad y escalabilidad' },
  
  'architecture.mint.title': { en: 'Mint', es: 'Acuñar' },
  'architecture.mint.desc': { en: 'Deposit USDT to mint DOP tokens at 1:1 ratio. Foundation mints require 48h timelock for added security.', es: 'Deposite USDT para acuñar tokens DOP en proporción 1:1. Las acuñaciones de la fundación requieren un timelock de 48h para mayor seguridad.' },
  
  'architecture.redeem.title': { en: 'Redeem', es: 'Canjear' },
  'architecture.redeem.desc': { en: 'Burn DOP tokens to receive USDT back. Instant redemption with minimal fees.', es: 'Queme tokens DOP para recibir USDT de vuelta. Canje instantáneo con tarifas mínimas.' },
  
  'architecture.bridge.title': { en: 'Bridge', es: 'Puente' },
  'architecture.bridge.desc': { en: 'Transfer DOP between supported chains. 3-relayer threshold consensus ensures secure cross-chain operations.', es: 'Transfiera DOP entre cadenas soportadas. El consenso de umbral de 3 relayers garantiza operaciones seguras entre cadenas.' },
  
  // Security Section
  'security.title': { en: 'Security First', es: 'Seguridad Primero' },
  'security.subtitle': { en: 'Built with industry-leading security standards and best practices', es: 'Construido con estándares de seguridad líderes en la industria y mejores prácticas' },
  
  'security.nonce.title': { en: 'Nonce Collision Fix', es: 'Corrección de Colisión de Nonce' },
  'security.nonce.desc': { en: 'v2.0.0 resolves nonce collision vulnerabilities for enhanced transaction security.', es: 'v2.0.0 resuelve vulnerabilidades de colisión de nonce para mayor seguridad en transacciones.' },
  
  'security.timelock.title': { en: '48h Timelock', es: 'Timelock de 48h' },
  'security.timelock.desc': { en: 'Foundation mint operations require 48-hour delay for community oversight.', es: 'Las operaciones de acuñación de la fundación requieren un retraso de 48 horas para supervisión comunitaria.' },
  
  'security.threshold.title': { en: '3-Relayer Threshold', es: 'Umbral de 3 Relayers' },
  'security.threshold.desc': { en: 'Multi-signature consensus required for cross-chain bridge operations.', es: 'Consenso multifirma requerido para operaciones del puente entre cadenas.' },
  
  'security.reentrancy.title': { en: 'ReentrancyGuard', es: 'Protección Reentrancy' },
  'security.reentrancy.desc': { en: 'Advanced protection against reentrancy attacks on all smart contract functions.', es: 'Protección avanzada contra ataques de reentrancy en todas las funciones del contrato inteligente.' },
  
  'security.openzeppelin.title': { en: 'OpenZeppelin 5.4.0', es: 'OpenZeppelin 5.4.0' },
  'security.openzeppelin.desc': { en: 'Built on battle-tested smart contract libraries with the latest security patches.', es: 'Construido sobre bibliotecas de contratos inteligentes probadas en batalla con los últimos parches de seguridad.' },
  
  // Multi-Chain Section
  'chain.title': { en: 'Multi-Chain Ecosystem', es: 'Ecosistema Multi-Cadena' },
  'chain.subtitle': { en: 'Seamlessly connected across multiple blockchain networks', es: 'Conectado sin problemas a través de múltiples redes blockchain' },
  'chain.ethereum': { en: 'Ethereum', es: 'Ethereum' },
  'chain.bsc': { en: 'BNB Chain', es: 'BNB Chain' },
  'chain.tron': { en: 'Tron', es: 'Tron' },
  'chain.active': { en: 'Active', es: 'Activo' },
  
  // Tokenomics Section
  'tokenomics.title': { en: 'Tokenomics', es: 'Tokenómica' },
  'tokenomics.subtitle': { en: 'Transparent and sustainable token economics', es: 'Economía de token transparente y sostenible' },
  'tokenomics.supply': { en: 'Total Supply', es: 'Suministro Total' },
  'tokenomics.hardcap': { en: 'Hard Cap', es: 'Límite Máximo' },
  'tokenomics.circulating': { en: 'Circulating Supply', es: 'Suministro Circulante' },
  'tokenomics.foundation': { en: 'Foundation Vesting', es: 'Vesting de Fundación' },
  'tokenomics.fee': { en: 'Transaction Fee', es: 'Tarifa de Transacción' },
  'tokenomics.bridgeFee': { en: 'Bridge Fee', es: 'Tarifa de Puente' },
  
  // Roadmap Section
  'roadmap.title': { en: 'Roadmap', es: 'Hoja de Ruta' },
  'roadmap.subtitle': { en: 'Our journey towards decentralized financial freedom', es: 'Nuestro camino hacia la libertad financiera descentralizada' },
  'roadmap.q1': { en: 'Q1 2024', es: 'Q1 2024' },
  'roadmap.q2': { en: 'Q2 2024', es: 'Q2 2024' },
  'roadmap.q3': { en: 'Q3 2024', es: 'Q3 2024' },
  'roadmap.q4': { en: 'Q4 2024', es: 'Q4 2024' },
  'roadmap.q1.items': { en: 'Smart Contract Development, Security Audit, Testnet Launch', es: 'Desarrollo de Contratos Inteligentes, Auditoría de Seguridad, Lanzamiento en Testnet' },
  'roadmap.q2.items': { en: 'Mainnet Launch (ETH), Bridge Integration, Community Building', es: 'Lanzamiento en Mainnet (ETH), Integración de Puente, Construcción de Comunidad' },
  'roadmap.q3.items': { en: 'BSC & TRON Support, DAO Governance, Staking Program', es: 'Soporte BSC y TRON, Gobernanza DAO, Programa de Staking' },
  'roadmap.q4.items': { en: 'v2.0.0 Upgrade, Mobile App, Global Expansion', es: 'Actualización v2.0.0, App Móvil, Expansión Global' },
  
  // Footer
  'footer.description': { en: 'The first Dominican Peso stablecoin on public blockchains, bringing financial innovation to the Caribbean.', es: 'La primera stablecoin de Peso Dominicano en blockchains públicas, trayendo innovación financiera al Caribe.' },
  'footer.resources': { en: 'Resources', es: 'Recursos' },
  'footer.documentation': { en: 'Documentation', es: 'Documentación' },
  'footer.whitepaper': { en: 'Whitepaper', es: 'Libro Blanco' },
  'footer.audit': { en: 'Audit Reports', es: 'Informes de Auditoría' },
  'footer.github': { en: 'GitHub', es: 'GitHub' },
  'footer.community': { en: 'Community', es: 'Comunidad' },
  'footer.discord': { en: 'Discord', es: 'Discord' },
  'footer.twitter': { en: 'Twitter', es: 'Twitter' },
  'footer.telegram': { en: 'Telegram', es: 'Telegram' },
  'footer.legal': { en: 'Legal', es: 'Legal' },
  'footer.privacy': { en: 'Privacy Policy', es: 'Política de Privacidad' },
  'footer.terms': { en: 'Terms of Service', es: 'Términos de Servicio' },
  'footer.disclaimer': { en: 'Disclaimer', es: 'Aviso Legal' },
  'footer.rights': { en: 'All rights reserved.', es: 'Todos los derechos reservados.' },
  
  // Dashboard
  'dashboard.title': { en: 'Dashboard', es: 'Panel de Control' },
  'dashboard.welcome': { en: 'Welcome to DOP', es: 'Bienvenido a DOP' },
  'dashboard.totalBalance': { en: 'Total DOP Balance', es: 'Balance Total DOP' },
  'dashboard.totalValue': { en: 'Total Value (USD)', es: 'Valor Total (USD)' },
  'dashboard.currentRate': { en: 'Current DOP/USD Rate', es: 'Tasa DOP/USD Actual' },
  'dashboard.balanceOnChain': { en: 'Balance on', es: 'Balance en' },
  'dashboard.transactionHistory': { en: 'Transaction History', es: 'Historial de Transacciones' },
  'dashboard.noTransactions': { en: 'No transactions yet', es: 'Sin transacciones aún' },
  'dashboard.quickActions': { en: 'Quick Actions', es: 'Acciones Rápidas' },
  'dashboard.recentActivity': { en: 'Recent Activity', es: 'Actividad Reciente' },
  'dashboard.viewAll': { en: 'View All', es: 'Ver Todo' },
  'dashboard.connectWallet': { en: 'Connect Wallet', es: 'Conectar Billetera' },
  'dashboard.connectWalletDesc': { en: 'Connect your wallet to see your balance and transactions', es: 'Conecta tu billetera para ver tu balance y transacciones' },
  
  // Mint
  'mint.title': { en: 'Mint DOP', es: 'Acuñar DOP' },
  'mint.subtitle': { en: 'Mint DOP tokens by depositing USDT', es: 'Acuña tokens DOP depositando USDT' },
  'mint.selectNetwork': { en: 'Select Network', es: 'Seleccionar Red' },
  'mint.usdtAmount': { en: 'USDT Amount', es: 'Cantidad de USDT' },
  'mint.dopToReceive': { en: 'DOP to Receive', es: 'DOP a Recibir' },
  'mint.rate': { en: 'Rate', es: 'Tasa' },
  'mint.fee': { en: 'Mint Fee', es: 'Comisión de Acuñación' },
  'mint.approveUSDT': { en: 'Approve USDT', es: 'Aprobar USDT' },
  'mint.mintDOP': { en: 'Mint DOP', es: 'Acuñar DOP' },
  'mint.enterAmount': { en: 'Enter amount', es: 'Ingresar cantidad' },
  'mint.balance': { en: 'Balance', es: 'Balance' },
  'mint.max': { en: 'MAX', es: 'MÁX' },
  'mint.approving': { en: 'Approving...', es: 'Aprobando...' },
  'mint.minting': { en: 'Minting...', es: 'Acuñando...' },
  'mint.success': { en: 'Successfully minted', es: 'Acuñado exitosamente' },
  'mint.viewTransaction': { en: 'View Transaction', es: 'Ver Transacción' },
  'mint.contractAddress': { en: 'Contract Address', es: 'Dirección del Contrato' },
  'mint.demoMode': { en: 'Demo Mode - No real transactions', es: 'Modo Demo - Sin transacciones reales' },
  
  // Redeem
  'redeem.title': { en: 'Redeem DOP', es: 'Canjear DOP' },
  'redeem.subtitle': { en: 'Redeem USDT by burning DOP tokens', es: 'Canjea USDT quemando tokens DOP' },
  'redeem.dopAmount': { en: 'DOP Amount', es: 'Cantidad de DOP' },
  'redeem.usdtToReceive': { en: 'USDT to Receive', es: 'USDT a Recibir' },
  'redeem.fee': { en: 'Redeem Fee', es: 'Comisión de Canje' },
  'redeem.redeemDOP': { en: 'Redeem DOP', es: 'Canjear DOP' },
  'redeem.redeeming': { en: 'Redeeming...', es: 'Canjeando...' },
  'redeem.success': { en: 'Successfully redeemed', es: 'Canjeado exitosamente' },
  
  // Bridge
  'bridge.title': { en: 'Bridge DOP', es: 'Transferir DOP' },
  'bridge.subtitle': { en: 'Transfer DOP between supported networks', es: 'Transfiere DOP entre redes soportadas' },
  'bridge.fromNetwork': { en: 'From Network', es: 'Red de Origen' },
  'bridge.toNetwork': { en: 'To Network', es: 'Red de Destino' },
  'bridge.sourceNetwork': { en: 'Source Network', es: 'Red de Origen' },
  'bridge.destNetwork': { en: 'Destination Network', es: 'Red de Destino' },
  'bridge.amount': { en: 'Amount', es: 'Cantidad' },
  'bridge.recipient': { en: 'Recipient Address', es: 'Dirección del Receptor' },
  'bridge.recipientPlaceholder': { en: 'Your address by default', es: 'Tu dirección por defecto' },
  'bridge.recipientHint': { en: 'Leave empty to send to your connected wallet', es: 'Deja vacío para enviar a tu billetera conectada' },
  'bridge.optional': { en: 'Optional', es: 'Opcional' },
  'bridge.fee': { en: 'Bridge Fee', es: 'Comisión de Puente' },
  'bridge.estimatedTime': { en: 'Estimated Time', es: 'Tiempo Estimado' },
  'bridge.initiate': { en: 'Initiate Bridge', es: 'Iniciar Transferencia' },
  'bridge.initiateBridge': { en: 'Initiate Bridge', es: 'Iniciar Transferencia' },
  'bridge.processing': { en: 'Processing...', es: 'Procesando...' },
  'bridge.bridging': { en: 'Bridging...', es: 'Transfiriendo...' },
  'bridge.status': { en: 'Bridge Status', es: 'Estado del Puente' },
  'bridge.pending': { en: 'Pending', es: 'Pendiente' },
  'bridge.confirmations': { en: 'Confirmations', es: 'Confirmaciones' },
  'bridge.completed': { en: 'Completed', es: 'Completado' },
  'bridge.expired': { en: 'Expired', es: 'Expirado' },
  'bridge.expiryWarning': { en: '24-Hour Expiry', es: 'Expiración de 24 Horas' },
  'bridge.expiryDesc': { en: 'If the bridge is not completed within 24 hours, the DOP may be lost. Ensure relayers are active.', es: 'Si el puente no se completa en 24 horas, los DOP pueden perderse. Asegúrate de que los relayers estén activos.' },
  'bridge.waitingConfirmations': { en: 'Waiting for relayer confirmations...', es: 'Esperando confirmaciones de relayers...' },
  'bridge.success': { en: 'Bridge initiated successfully', es: 'Puente iniciado exitosamente' },
  'bridge.requestId': { en: 'Request ID', es: 'ID de Solicitud' },
  'bridge.sameNetworkError': { en: 'Source and destination networks must be different', es: 'Las redes de origen y destino deben ser diferentes' },
  'bridge.youSend': { en: 'You Send', es: 'Envías' },
  'bridge.youReceive': { en: 'You Receive', es: 'Recibes' },
  
  // Remittance
  'remittance.title': { en: 'Send Remesa', es: 'Enviar Remesa' },
  'remittance.subtitle': { en: 'Send money to Dominican Republic quickly and securely', es: 'Envía dinero a República Dominicana rápida y seguramente' },
  'remittance.paymentMethod': { en: 'Payment Method', es: 'Método de Pago' },
  'remittance.usdtWallet': { en: 'USDT from Wallet', es: 'USDT desde Billetera' },
  'remittance.amountUSD': { en: 'Amount (USD)', es: 'Cantidad (USD)' },
  'remittance.amountSent': { en: 'Amount Sent', es: 'Cantidad Enviada' },
  'remittance.recipientName': { en: 'Recipient Name', es: 'Nombre del Receptor' },
  'remittance.recipientPhone': { en: 'Recipient Phone', es: 'Teléfono del Receptor' },
  'remittance.phoneHint': { en: 'Include country code, e.g., +1-809-XXX-XXXX', es: 'Incluye código de país, ej: +1-809-XXX-XXXX' },
  'remittance.countryCode': { en: 'Country Code', es: 'Código de País' },
  'remittance.message': { en: 'Message', es: 'Mensaje' },
  'remittance.messagePlaceholder': { en: 'Optional message for the recipient', es: 'Mensaje opcional para el receptor' },
  'remittance.sendRemesa': { en: 'Send Remesa', es: 'Enviar Remesa' },
  'remittance.sending': { en: 'Sending...', es: 'Enviando...' },
  'remittance.processing': { en: 'Processing...', es: 'Procesando...' },
  'remittance.success': { en: 'Remesa sent successfully!', es: '¡Remesa enviada exitosamente!' },
  'remittance.successDesc': { en: 'The recipient will receive an SMS notification', es: 'El receptor recibirá una notificación por SMS' },
  'remittance.fee': { en: 'Service Fee', es: 'Comisión de Servicio' },
  'remittance.total': { en: 'Total', es: 'Total' },
  'remittance.recipientReceives': { en: 'Recipient Receives', es: 'Recibe el Receptor' },
  'remittance.dopRate': { en: 'DOP Rate', es: 'Tasa DOP' },
  'remittance.newRemesa': { en: 'Send Another Remesa', es: 'Enviar Otra Remesa' },
  'remittance.sendAnother': { en: 'Send Another', es: 'Enviar Otra' },
  'remittance.id': { en: 'Remesa ID', es: 'ID de Remesa' },
  'remittance.estimatedDelivery': { en: 'Est. Delivery', es: 'Entrega Est.' },
  'remittance.comingSoon': { en: 'Coming soon', es: 'Próximamente' },
  
  // Lending
  'lending.title': { en: 'DOP Lend', es: 'DOP Lend' },
  'lending.subtitle': { en: 'Decentralized lending protocol - Supply, borrow, and earn with your crypto', es: 'Protocolo de préstamos descentralizado - Deposita, pide prestado y gana con tu crypto' },
  'lending.markets': { en: 'Markets', es: 'Mercados' },
  'lending.yourPosition': { en: 'Your Position', es: 'Tu Posición' },
  'lending.totalSupplied': { en: 'Total Supplied', es: 'Total Depositado' },
  'lending.totalBorrowed': { en: 'Total Borrowed', es: 'Total Prestado' },
  'lending.availableLiquidity': { en: 'Available Liquidity', es: 'Liquidez Disponible' },
  'lending.marketsCount': { en: 'Active Markets', es: 'Mercados Activos' },
  'lending.totalCollateral': { en: 'Total Collateral', es: 'Colateral Total' },
  'lending.healthFactor': { en: 'Health Factor', es: 'Factor de Salud' },
  'lending.availableToBorrow': { en: 'Available to Borrow', es: 'Disponible para Pedir' },
  'lending.borrowLimit': { en: 'Borrow Limit', es: 'Límite de Préstamo' },
  'lending.collateralFactor': { en: 'Collateral Factor', es: 'Factor de Colateral' },
  'lending.liquidationThreshold': { en: 'Liquidation Threshold', es: 'Umbral de Liquidación' },
  'lending.supplyAPY': { en: 'Supply APY', es: 'APY de Depósito' },
  'lending.borrowAPY': { en: 'Borrow APY', es: 'APY de Préstamo' },
  'lending.supply': { en: 'Supply', es: 'Depositar' },
  'lending.withdraw': { en: 'Withdraw', es: 'Retirar' },
  'lending.borrow': { en: 'Borrow', es: 'Pedir Prestado' },
  'lending.repay': { en: 'Repay', es: 'Reembolsar' },
  'lending.amount': { en: 'Amount', es: 'Cantidad' },
  'lending.processing': { en: 'Processing...', es: 'Procesando...' },
  'lending.txSubmitted': { en: 'Transaction submitted', es: 'Transacción enviada' },
  'lending.noPosition': { en: 'No active position', es: 'Sin posición activa' },
  'lending.startEarning': { en: 'Start Earning', es: 'Empezar a Ganar' },
  'lending.selectMarket': { en: 'Select a market to get started', es: 'Selecciona un mercado para comenzar' },
  'lending.selectMarketTitle': { en: 'Select Market', es: 'Seleccionar Mercado' },
  'lending.operations': { en: 'Operations', es: 'Operaciones' },
  'lending.supplyInfo': { en: 'Supply your assets to earn interest', es: 'Deposita tus activos para ganar intereses' },
  'lending.riskWarning': { en: 'Understand the Risks', es: 'Entiende los Riesgos' },
  'lending.riskWarningDesc': { en: 'Borrowing puts your collateral at risk of liquidation. A health factor below 1.0 means your position can be liquidated.', es: 'Pedir prestado pone tu colateral en riesgo de liquidación. Un factor de salud menor a 1.0 significa que tu posición puede ser liquidada.' },
  'lending.liquidationInfo': { en: 'Positions with health factor < 1.0 can be liquidated', es: 'Posiciones con factor de salud < 1.0 pueden ser liquidadas' },
  'lending.earnYield': { en: 'Earn yield on your DOP', es: 'Gana rendimiento con tu DOP' },
  'lending.useAsCollateral': { en: 'Use as Collateral', es: 'Usar como Colateral' },
  'lending.enableCollateral': { en: 'Enable as Collateral', es: 'Habilitar como Colateral' },
  'lending.disableCollateral': { en: 'Disable Collateral', es: 'Deshabilitar Colateral' },
  'lending.collateralEnabled': { en: 'Collateral enabled', es: 'Colateral habilitado' },
  'lending.collateralDisabled': { en: 'Collateral disabled', es: 'Colateral deshabilitado' },
  'lending.netAPY': { en: 'Net APY', es: 'APY Neta' },
  'lending.supplyBalance': { en: 'Supply Balance', es: 'Balance Depositado' },
  'lending.borrowBalance': { en: 'Borrow Balance', es: 'Balance Prestado' },
  'lending.walletBalance': { en: 'Wallet Balance', es: 'Balance en Billetera' },
  
  // Wallet
  'wallet.connect': { en: 'Connect Wallet', es: 'Conectar Billetera' },
  'wallet.disconnect': { en: 'Disconnect', es: 'Desconectar' },
  'wallet.connected': { en: 'Connected', es: 'Conectado' },
  'wallet.wrongNetwork': { en: 'Wrong Network', es: 'Red Incorrecta' },
  'wallet.switchNetwork': { en: 'Switch Network', es: 'Cambiar Red' },
  'wallet.balance': { en: 'Balance', es: 'Balance' },
  
  // Transaction Status
  'tx.pending': { en: 'Pending', es: 'Pendiente' },
  'tx.confirming': { en: 'Confirming...', es: 'Confirmando...' },
  'tx.confirmed': { en: 'Confirmed', es: 'Confirmado' },
  'tx.failed': { en: 'Failed', es: 'Fallido' },
  'tx.cancelled': { en: 'Cancelled', es: 'Cancelado' },
  
  // Errors
  'error.insufficientBalance': { en: 'Insufficient balance', es: 'Saldo insuficiente' },
  'error.insufficientAllowance': { en: 'Insufficient allowance. Please approve more tokens.', es: 'Allowance insuficiente. Por favor aprueba más tokens.' },
  'error.invalidAmount': { en: 'Invalid amount', es: 'Cantidad inválida' },
  'error.networkError': { en: 'Network error. Please try again.', es: 'Error de red. Por favor intenta de nuevo.' },
  'error.walletNotConnected': { en: 'Please connect your wallet first', es: 'Por favor conecta tu billetera primero' },
  'error.unknown': { en: 'An unknown error occurred', es: 'Ocurrió un error desconocido' },
  'error.minAmount': { en: 'Minimum amount is', es: 'La cantidad mínima es' },
  'error.maxAmount': { en: 'Maximum amount is', es: 'La cantidad máxima es' },
  
  // Common
  'common.loading': { en: 'Loading...', es: 'Cargando...' },
  'common.retry': { en: 'Retry', es: 'Reintentar' },
  'common.cancel': { en: 'Cancel', es: 'Cancelar' },
  'common.confirm': { en: 'Confirm', es: 'Confirmar' },
  'common.close': { en: 'Close', es: 'Cerrar' },
  'common.back': { en: 'Back', es: 'Atrás' },
  'common.next': { en: 'Next', es: 'Siguiente' },
  'common.submit': { en: 'Submit', es: 'Enviar' },
  'common.save': { en: 'Save', es: 'Guardar' },
  'common.refresh': { en: 'Refresh', es: 'Actualizar' },
  'common.copy': { en: 'Copy', es: 'Copiar' },
  'common.copied': { en: 'Copied!', es: '¡Copiado!' },
  
  // Network names
  'network.ethereum': { en: 'Ethereum', es: 'Ethereum' },
  'network.bsc': { en: 'BNB Chain', es: 'BNB Chain' },
  'network.tron': { en: 'Tron', es: 'Tron' },
  
  // Transaction types
  'txtype.mint': { en: 'Mint', es: 'Acuñar' },
  'txtype.redeem': { en: 'Redeem', es: 'Canjear' },
  'txtype.bridge': { en: 'Bridge', es: 'Puente' },
  'txtype.transfer': { en: 'Transfer', es: 'Transferir' },
}

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en')

  const t = useCallback((key: string): string => {
    const translation = translations[key]
    if (!translation) {
      console.warn(`Translation not found for key: ${key}`)
      return key
    }
    return translation[language] || translation['en']
  }, [language])

  const handleSetLanguage = useCallback((lang: Language) => {
    setLanguage(lang)
  }, [])

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
