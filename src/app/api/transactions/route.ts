import { NextRequest, NextResponse } from 'next/server'

// Mock transaction data
const mockTransactions = [
  {
    id: 'tx-001',
    type: 'mint',
    amount: '1000.00',
    token: 'DOP',
    usdtAmount: '16.81',
    fee: '1.00',
    chain: 'ethereum',
    chainId: 1,
    status: 'completed',
    hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'tx-002',
    type: 'bridge',
    amount: '500.00',
    token: 'DOP',
    sourceChain: 'ethereum',
    destChain: 'bsc',
    status: 'completed',
    confirmations: 3,
    hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'tx-003',
    type: 'redeem',
    amount: '250.00',
    token: 'DOP',
    usdtAmount: '4.20',
    fee: '0.38',
    chain: 'bsc',
    chainId: 56,
    status: 'completed',
    hash: '0x567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'tx-004',
    type: 'remittance',
    amount: '100.00',
    token: 'DOP',
    recipient: '+1-809-555-1234',
    recipientName: 'Maria Garcia',
    status: 'completed',
    hash: '0x90abcdef1234567890abcdef1234567890abcdef1234567890abcdef12345678',
    timestamp: new Date(Date.now() - 172800000).toISOString(),
  },
]

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  const { searchParams } = new URL(request.url)
  const chain = searchParams.get('chain')
  const type = searchParams.get('type')
  const limit = parseInt(searchParams.get('limit') || '20')

  let transactions = [...mockTransactions]

  // Filter by chain if provided
  if (chain) {
    transactions = transactions.filter(tx => tx.chain === chain || tx.sourceChain === chain)
  }

  // Filter by type if provided
  if (type) {
    transactions = transactions.filter(tx => tx.type === type)
  }

  // Apply limit
  transactions = transactions.slice(0, limit)

  return NextResponse.json({
    address,
    transactions,
    total: mockTransactions.length,
    page: 1,
    limit,
  })
}
