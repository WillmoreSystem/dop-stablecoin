import { NextRequest, NextResponse } from 'next/server'

// Mock lending markets data with enhanced information
const mockMarkets = {
  1: [ // Ethereum
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      totalSupply: 1200000,
      totalBorrow: 450000,
      liquidity: 750000,
      supplyAPY: 3.2,
      borrowAPY: 5.5,
      price: 0.01667,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
      exchangeRate: 1.0234, // LToken to underlying exchange rate
      totalReserves: 15000,
      utilizationRate: 37.5,
      description: 'Use your DOP as collateral to borrow USDT',
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      totalSupply: 5800000,
      totalBorrow: 3200000,
      liquidity: 2600000,
      supplyAPY: 2.1,
      borrowAPY: 4.8,
      price: 1.0,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true,
      exchangeRate: 1.0156,
      totalReserves: 85000,
      utilizationRate: 55.2,
      description: 'Supply USDT to earn yield or borrow against it',
    },
    {
      id: 'eth',
      symbol: 'ETH',
      name: 'Ethereum',
      underlying: 'ETH',
      lToken: 'L_ETH',
      collateralFactor: 70,
      liquidationThreshold: 80,
      totalSupply: 3400000,
      totalBorrow: 1200000,
      liquidity: 2200000,
      supplyAPY: 1.5,
      borrowAPY: 3.2,
      price: 2350.45,
      icon: '/images/eth-icon.svg',
      color: '#627EEA',
      isBaseAsset: false,
      exchangeRate: 1.0089,
      totalReserves: 42000,
      utilizationRate: 35.3,
      description: 'Use ETH as collateral to borrow USDT',
    },
  ],
  56: [ // BSC
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      totalSupply: 800000,
      totalBorrow: 320000,
      liquidity: 480000,
      supplyAPY: 3.5,
      borrowAPY: 5.8,
      price: 0.01667,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
      exchangeRate: 1.0189,
      totalReserves: 12000,
      utilizationRate: 40.0,
      description: 'Use your DOP as collateral to borrow USDT',
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      totalSupply: 4200000,
      totalBorrow: 2100000,
      liquidity: 2100000,
      supplyAPY: 2.3,
      borrowAPY: 5.1,
      price: 1.0,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true,
      exchangeRate: 1.0134,
      totalReserves: 65000,
      utilizationRate: 50.0,
      description: 'Supply USDT to earn yield or borrow against it',
    },
    {
      id: 'bnb',
      symbol: 'BNB',
      name: 'BNB',
      underlying: 'BNB',
      lToken: 'L_BNB',
      collateralFactor: 70,
      liquidationThreshold: 80,
      totalSupply: 2800000,
      totalBorrow: 980000,
      liquidity: 1820000,
      supplyAPY: 1.8,
      borrowAPY: 3.5,
      price: 315.20,
      icon: '/images/bsc-icon.svg',
      color: '#F0B90B',
      isBaseAsset: false,
      exchangeRate: 1.0067,
      totalReserves: 28000,
      utilizationRate: 35.0,
      description: 'Use BNB as collateral to borrow USDT',
    },
  ],
  728126428: [ // Tron
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      totalSupply: 500000,
      totalBorrow: 180000,
      liquidity: 320000,
      supplyAPY: 3.8,
      borrowAPY: 6.2,
      price: 0.01667,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
      exchangeRate: 1.0212,
      totalReserves: 8500,
      utilizationRate: 36.0,
      description: 'Use your DOP as collateral to borrow USDT',
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      totalSupply: 3500000,
      totalBorrow: 1800000,
      liquidity: 1700000,
      supplyAPY: 2.5,
      borrowAPY: 5.3,
      price: 1.0,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true,
      exchangeRate: 1.0178,
      totalReserves: 52000,
      utilizationRate: 51.4,
      description: 'Supply USDT to earn yield or borrow against it',
    },
    {
      id: 'trx',
      symbol: 'TRX',
      name: 'Tron',
      underlying: 'TRX',
      lToken: 'L_TRX',
      collateralFactor: 65,
      liquidationThreshold: 75,
      totalSupply: 1200000,
      totalBorrow: 420000,
      liquidity: 780000,
      supplyAPY: 2.2,
      borrowAPY: 4.0,
      price: 0.125,
      icon: '/images/tron-icon.svg',
      color: '#EB0029',
      isBaseAsset: false,
      exchangeRate: 1.0045,
      totalReserves: 15000,
      utilizationRate: 35.0,
      description: 'Use TRX as collateral to borrow USDT',
    },
  ],
}

// Protocol-wide stats
const protocolStats = {
  1: {
    totalValueLocked: 10400000,
    totalBorrowed: 4850000,
    availableLiquidity: 5550000,
    uniqueUsers: 1250,
    totalReserves: 142000,
  },
  56: {
    totalValueLocked: 7800000,
    totalBorrowed: 3400000,
    availableLiquidity: 4400000,
    uniqueUsers: 890,
    totalReserves: 105000,
  },
  728126428: {
    totalValueLocked: 5200000,
    totalBorrowed: 2400000,
    availableLiquidity: 2800000,
    uniqueUsers: 520,
    totalReserves: 75500,
  },
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const chainId = parseInt(searchParams.get('chainId') || '1')

  const markets = mockMarkets[chainId as keyof typeof mockMarkets] || mockMarkets[1]
  const stats = protocolStats[chainId as keyof typeof protocolStats] || protocolStats[1]

  // Calculate derived stats
  const totalSupplied = markets.reduce((sum, m) => sum + m.totalSupply, 0)
  const totalBorrowed = markets.reduce((sum, m) => sum + m.totalBorrow, 0)
  const availableLiquidity = markets.reduce((sum, m) => sum + m.liquidity, 0)

  return NextResponse.json({
    chainId,
    markets,
    stats: {
      ...stats,
      totalSupplied,
      totalBorrowed,
      availableLiquidity,
      marketsCount: markets.length,
    },
    baseAsset: {
      symbol: 'USDT',
      name: 'Tether USD',
      address: chainId === 1 
        ? '0xdAC17F958D2ee523a2206206994597C13D831ec7'
        : chainId === 56
        ? '0x55d398326f99059fF775485246999027B3197955'
        : 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    },
    // Protocol configuration
    config: {
      closeFactor: 0.5, // 50% max liquidation
      liquidationIncentive: 0.08, // 8% bonus
      minCollateralRatio: 1.1, // 110%
      baseRatePerYear: 0.02, // 2%
      reserveFactor: 0.10, // 10%
    },
    // Contract addresses (demo)
    contracts: {
      comptroller: '0xabcdef1234567890abcdef1234567890abcdef12',
      priceOracle: '0xbcdef234567890abcdef1234567890abcdef1234',
      lendingPool: '0xcdef3456789012abcdef1234567890abcdef12345',
    },
  })
}
