import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const { requestId } = await params

  // Mock bridge status - in production, this would query the contract
  const statuses = ['pending', 'confirming', 'completed', 'expired']
  const randomStatus = statuses[Math.floor(Math.random() * 3)] // Never 'expired' for demo

  const confirmations = randomStatus === 'completed' ? 3 : Math.floor(Math.random() * 3)
  const threshold = 3

  return NextResponse.json({
    requestId,
    status: randomStatus,
    confirmations,
    threshold,
    isComplete: confirmations >= threshold,
    progress: (confirmations / threshold) * 100,
    sourceChain: {
      id: 1,
      name: 'Ethereum',
      txHash: '0x' + Math.random().toString(16).substr(2, 64),
    },
    destChain: {
      id: 56,
      name: 'BNB Chain',
      txHash: randomStatus === 'completed' ? '0x' + Math.random().toString(16).substr(2, 64) : null,
    },
    amount: '100.00',
    fee: '0.20',
    initiatedAt: new Date(Date.now() - 3600000).toISOString(),
    completedAt: randomStatus === 'completed' ? new Date().toISOString() : null,
    expiresAt: new Date(Date.now() + 23 * 3600000).toISOString(),
  })
}
