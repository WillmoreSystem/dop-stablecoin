import { NextResponse } from 'next/server'

export async function GET() {
  // Mock current rate - in production, this would fetch from the contract or oracle
  const baseRate = 59.50
  const variance = (Math.random() - 0.5) * 0.1 // Small random variance
  const rate = baseRate + variance

  return NextResponse.json({
    rate: rate.toFixed(4),
    timestamp: new Date().toISOString(),
    source: 'oracle',
    previousRate: baseRate.toFixed(4),
    change24h: ((rate - baseRate) / baseRate * 100).toFixed(2),
  })
}
