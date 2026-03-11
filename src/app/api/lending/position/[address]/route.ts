import { NextRequest, NextResponse } from 'next/server'

// Mock user positions data
const mockPositions: Record<string, {
  totalCollateralUSD: number
  totalBorrowedUSD: number
  healthFactor: number
  availableToBorrow: number
  netAPY: number
  riskLevel: string
  positions: Array<{
    market: string
    symbol: string
    supplied: number
    suppliedUSD: number
    borrowed: number
    borrowedUSD: number
    collateral: boolean
    borrowLimit: number
    supplyAPY: number
    borrowAPY: number
  }>
}> = {
  '0x1234567890123456789012345678901234567890': {
    totalCollateralUSD: 166.67,
    totalBorrowedUSD: 50,
    healthFactor: 2.5,
    availableToBorrow: 50,
    netAPY: 2.45,
    riskLevel: 'low',
    positions: [
      {
        market: 'DOP',
        symbol: 'DOP',
        supplied: 10000,
        suppliedUSD: 166.67,
        borrowed: 0,
        borrowedUSD: 0,
        collateral: true,
        borrowLimit: 100,
        supplyAPY: 3.2,
        borrowAPY: 5.5,
      },
      {
        market: 'USDT',
        symbol: 'USDT',
        supplied: 0,
        suppliedUSD: 0,
        borrowed: 50,
        borrowedUSD: 50,
        collateral: false,
        borrowLimit: 0,
        supplyAPY: 2.1,
        borrowAPY: 4.8,
      },
    ],
  },
}

// GET - Get user position
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const { searchParams } = new URL(request.url)
  const chainId = parseInt(searchParams.get('chainId') || '1')

  // Normalize address
  const normalizedAddress = address.toLowerCase()

  // Get position (or return default empty position)
  const position = mockPositions[normalizedAddress] || {
    totalCollateralUSD: 0,
    totalBorrowedUSD: 0,
    healthFactor: Infinity,
    availableToBorrow: 0,
    netAPY: 0,
    riskLevel: 'none',
    positions: [],
  }

  return NextResponse.json({
    address,
    chainId,
    ...position,
    lastUpdated: new Date().toISOString(),
  })
}

// POST - Execute lending operation
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const body = await request.json()
  const { operation, marketId, amount, chainId = 1 } = body

  // Validate inputs
  if (!operation || !marketId || !amount) {
    return NextResponse.json(
      { error: 'Missing required fields' },
      { status: 400 }
    )
  }

  // Validate operation type
  const validOperations = ['supply', 'withdraw', 'borrow', 'repay', 'enable_collateral', 'disable_collateral']
  if (!validOperations.includes(operation)) {
    return NextResponse.json(
      { error: 'Invalid operation' },
      { status: 400 }
    )
  }

  // Simulate transaction
  const txHash = '0x' + Array.from({ length: 64 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('')

  // Mock response based on operation
  const responses: Record<string, object> = {
    supply: {
      success: true,
      txHash,
      market: marketId,
      amount,
      lTokensMinted: amount, // 1:1 initially
      newSupplyBalance: amount,
      message: `Successfully supplied ${amount} ${marketId.toUpperCase()}`,
    },
    withdraw: {
      success: true,
      txHash,
      market: marketId,
      amount,
      lTokensBurned: amount,
      newSupplyBalance: 0,
      message: `Successfully withdrew ${amount} ${marketId.toUpperCase()}`,
    },
    borrow: {
      success: true,
      txHash,
      market: marketId,
      amount,
      newBorrowBalance: amount,
      newHealthFactor: 2.5,
      message: `Successfully borrowed ${amount} USDT`,
    },
    repay: {
      success: true,
      txHash,
      market: marketId,
      amount,
      newBorrowBalance: 0,
      message: `Successfully repaid ${amount} USDT`,
    },
    enable_collateral: {
      success: true,
      txHash,
      market: marketId,
      message: `${marketId.toUpperCase()} enabled as collateral`,
    },
    disable_collateral: {
      success: true,
      txHash,
      market: marketId,
      message: `${marketId.toUpperCase()} disabled as collateral`,
    },
  }

  // Add gas estimate
  const gasEstimate = Math.floor(Math.random() * 500000) + 100000

  return NextResponse.json({
    address,
    chainId,
    ...responses[operation],
    gasEstimate,
    timestamp: new Date().toISOString(),
  })
}
