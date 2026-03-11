import { NextRequest, NextResponse } from 'next/server'

/**
 * @notice Withdraw collateral from the lending pool
 * @param request - NextRequest containing withdraw details
 * @returns Transaction hash and updated position
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { address, token, amount, chainId = 1 } = body

    // Validate inputs
    if (!address || !token || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: address, token, amount' },
        { status: 400 }
      )
    }

    // Validate amount
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    // In production, this would:
    // 1. Check user's deposited collateral balance
    // 2. Check if withdrawal would make position underwater
    // 3. Execute the withdrawal on the lending pool contract

    // Mock position data
    const mockDepositedDOP = 10000 // 10,000 DOP deposited
    const mockDOPPrice = 0.01667
    const mockCollateralValue = mockDepositedDOP * mockDOPPrice // $166.67
    const mockBorrowed = 50 // $50 USDT borrowed

    // Check if user has enough collateral
    if (numAmount > mockDepositedDOP) {
      return NextResponse.json(
        { 
          error: 'Insufficient collateral balance',
          details: {
            requested: numAmount,
            available: mockDepositedDOP,
          }
        },
        { status: 400 }
      )
    }

    // Calculate new position
    const newCollateralAmount = mockDepositedDOP - numAmount
    const newCollateralValue = newCollateralAmount * mockDOPPrice
    const maxBorrowAllowed = newCollateralValue * 0.6 // 60% LTV

    // Check if withdrawal would make position underwater
    if (mockBorrowed > maxBorrowAllowed) {
      return NextResponse.json(
        { 
          error: 'Withdrawal would result in insufficient collateral',
          details: {
            newCollateralValue,
            currentBorrow: mockBorrowed,
            maxBorrowAllowed,
            shortfall: mockBorrowed - maxBorrowAllowed,
          }
        },
        { status: 400 }
      )
    }

    // Simulate transaction
    const txHash = '0x' + Array.from({ length: 64 }, () => 
      Math.floor(Math.random() * 16).toString(16)
    ).join('')

    const newHealthFactor = mockBorrowed > 0 
      ? newCollateralValue / mockBorrowed 
      : Infinity

    const response = {
      success: true,
      txHash,
      operation: 'withdraw',
      details: {
        user: address,
        token,
        tokenSymbol: 'DOP',
        amount: numAmount,
        amountUSD: numAmount * mockDOPPrice,
        chainId,
        timestamp: new Date().toISOString(),
        blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
        gasUsed: Math.floor(Math.random() * 60000) + 100000,
      },
      newPosition: {
        collateralDeposited: newCollateralAmount,
        totalCollateralUSD: newCollateralValue,
        totalBorrowedUSD: mockBorrowed,
        healthFactor: newHealthFactor,
        availableToBorrow: maxBorrowAllowed - mockBorrowed,
        riskLevel: newHealthFactor > 2 ? 'low' : newHealthFactor > 1.5 ? 'medium' : 'high',
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Withdraw error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
