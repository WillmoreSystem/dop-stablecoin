import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const { searchParams } = new URL(request.url)
  const chainId = parseInt(searchParams.get('chainId') || '1')

  // Mock user position - in production, this would query the blockchain
  const mockPosition = {
    address,
    chainId,
    totalCollateralUSD: 166.67,
    totalBorrowedUSD: 50.00,
    healthFactor: 2.0, // 166.67 / 50 / 0.75 liquidation threshold
    availableToBorrow: 50.00, // 166.67 * 0.6 - 50 = 50
    netAPY: -0.12, // Paying more in borrow interest than earning
    positions: [
      {
        marketId: 'dop',
        symbol: 'DOP',
        name: 'Dominican Peso',
        supplied: 10000,
        suppliedUSD: 166.67,
        borrowed: 0,
        borrowedUSD: 0,
        isCollateral: true,
        supplyAPY: 3.2,
        borrowAPY: 5.5,
        collateralFactor: 60,
        liquidationThreshold: 75,
      },
    ],
    borrows: [
      {
        marketId: 'usdt',
        symbol: 'USDT',
        name: 'Tether USD',
        borrowed: 50,
        borrowedUSD: 50,
        borrowAPY: 4.8,
      },
    ],
    riskLevel: 'low', // low, medium, high
    canBorrowMore: true,
    liquidationPrice: {
      DOP: 0.0075, // If DOP price drops below this, position can be liquidated
    },
  }

  // Simulate empty position for some addresses
  if (address.endsWith('0000')) {
    return NextResponse.json({
      address,
      chainId,
      totalCollateralUSD: 0,
      totalBorrowedUSD: 0,
      healthFactor: Infinity,
      availableToBorrow: 0,
      netAPY: 0,
      positions: [],
      borrows: [],
      riskLevel: 'none',
      canBorrowMore: false,
      liquidationPrice: {},
    })
  }

  return NextResponse.json(mockPosition)
}

// POST to update position (simulate operations)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const body = await request.json()
  const { operation, marketId, amount, chainId } = body

  // Simulate operation
  const operations = {
    supply: {
      success: true,
      message: `Supplied ${amount} to ${marketId}`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    withdraw: {
      success: true,
      message: `Withdrew ${amount} from ${marketId}`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    borrow: {
      success: true,
      message: `Borrowed ${amount} from ${marketId}`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    repay: {
      success: true,
      message: `Repaid ${amount} to ${marketId}`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    enableCollateral: {
      success: true,
      message: `Enabled ${marketId} as collateral`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    disableCollateral: {
      success: true,
      message: `Disabled ${marketId} as collateral`,
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
  }

  const result = operations[operation as keyof typeof operations]

  if (!result) {
    return NextResponse.json(
      { error: 'Invalid operation' },
      { status: 400 }
    )
  }

  return NextResponse.json({
    ...result,
    address,
    chainId,
    timestamp: new Date().toISOString(),
  })
}
