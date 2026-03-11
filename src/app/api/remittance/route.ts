import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { fromPhone, toPhone, amountUSD, method, recipientName, message } = body

  // Validate required fields
  if (!toPhone || !amountUSD) {
    return NextResponse.json(
      { error: 'Missing required fields: toPhone, amountUSD' },
      { status: 400 }
    )
  }

  // Mock remittance processing
  const remittanceId = `rem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 500))

  return NextResponse.json({
    success: true,
    remittanceId,
    status: 'processing',
    amountUSD,
    amountDOP: (parseFloat(amountUSD) * 59.50).toFixed(2),
    recipient: {
      phone: toPhone,
      name: recipientName || 'Unknown',
    },
    sender: {
      phone: fromPhone || 'N/A',
    },
    method: method || 'usdt_wallet',
    message: message || '',
    estimatedDelivery: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes
    fee: (parseFloat(amountUSD) * 0.001).toFixed(2), // 0.1% fee
    createdAt: new Date().toISOString(),
  })
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json(
      { error: 'Missing remittance ID' },
      { status: 400 }
    )
  }

  // Mock remittance status
  return NextResponse.json({
    id,
    status: 'completed',
    completedAt: new Date().toISOString(),
    transactionHash: '0x' + Math.random().toString(16).substr(2, 64),
  })
}
