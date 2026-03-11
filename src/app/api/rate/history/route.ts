import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from') || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const to = searchParams.get('to') || new Date().toISOString()

  // Generate mock historical data
  const data = []
  const fromDate = new Date(from)
  const toDate = new Date(to)
  const baseRate = 59.50

  for (let d = new Date(fromDate); d <= toDate; d.setHours(d.getHours() + 1)) {
    const variance = Math.sin(d.getTime() / 100000) * 0.5 + (Math.random() - 0.5) * 0.2
    data.push({
      timestamp: d.toISOString(),
      rate: (baseRate + variance).toFixed(4),
    })
  }

  return NextResponse.json({
    data,
    from,
    to,
    points: data.length,
  })
}
