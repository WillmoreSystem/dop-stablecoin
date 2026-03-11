import { NextRequest, NextResponse } from 'next/server'

/**
 * @notice Repay borrowed USDT
 * @param request - NextRequest containing repay details
 * @returns Transaction hash and updated position
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { address, amount, chainId = 1 } = body

    // Validate inputs
    if (!address || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: address, amount' },
        { status: 400 }
      )
    }

    // Validate amount - can be a number or "max" for full repayment
    let numAmount: number
    if (amount === 'max' || amount === 'all') {
      // In production, fetch the user's actual borrow balance
      numAmount = 50.0 // Mock: user has $50 USDT borrowed
    } else {
      numAmount = parseFloat(amount)
      if (isNaN(numAmount) || numAmount <= 0) {
        return NextResponse.json(
          { error: 'Invalid amount' },
          { status: 400 }
        )
      }
    }

    // In production, this would:
    // 1. Check user's USDT balance and allowance
    // 2. Get the user's current borrow balance with accrued interest
    // 3. Cap the repay amount to the actual debt
    // 4. Execute the repayment on the lending pool contract

    // Mock current borrow balance
    const mockBorrowBalance = 50.0
    const actualRepay = Math.min(numAmount, mockBorrowBalance)

    // Simulate transaction
    const txHash = '0x' + Array.from({ length: 64 }, () => 
      Math.floor(Math.random() * 16).toString(16)
    ).join('')

    const newBorrowBalance = mockBorrowBalance - actualRepay
    const mockCollateralValue = 166.67
    const newHealthFactor = newBorrowBalance > 0 
      ? mockCollateralValue / newBorrowBalance 
      : Infinity

    const response = {
      success: true,
      txHash,
      operation: 'repay',
      details: {
        user: address,
        requestedAmount: numAmount,
        actualRepaid: actualRepay,
        asset: 'USDT',
        chainId,
        timestamp: new Date().toISOString(),
        blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
        gasUsed: Math.floor(Math.random() * 70000) + 110000,
        isFullRepay: newBorrowBalance === 0,
      },
      newPosition: {
        totalCollateralUSD: mockCollateralValue,
        totalBorrowedUSD: newBorrowBalance,
        healthFactor: newHealthFactor,
        availableToBorrow: mockCollateralValue * 0.6 - newBorrowBalance,
        riskLevel: 'low',
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Repay error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
