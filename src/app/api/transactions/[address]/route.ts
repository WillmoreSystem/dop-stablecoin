import { NextRequest, NextResponse } from 'next/server'

// Mock transaction data
const mockTransactions = [
  {
    id: 'tx-001',
    type: 'mint',
    amount: '1000.00',
    token: 'DOP',
    usdtAmount: '16.81',
    chain: 1,
    chainName: 'Ethereum',
    txHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
    status: 'confirmed',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
  },
  {
    id: 'tx-002',
    type: 'bridge',
    amount: '500.00',
    token: 'DOP',
    sourceChain: 1,
    sourceChainName: 'Ethereum',
    destChain: 56,
    destChainName: 'BNB Chain',
    txHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    status: 'confirmed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  },
  {
    id: 'tx-003',
    type: 'redeem',
    amount: '2000.00',
    token: 'DOP',
    usdtAmount: '33.47',
    chain: 56,
    chainName: 'BNB Chain',
    txHash: '0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321',
    status: 'confirmed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
  },
  {
    id: 'tx-004',
    type: 'mint',
    amount: '5000.00',
    token: 'DOP',
    usdtAmount: '84.03',
    chain: 56,
    chainName: 'BNB Chain',
    txHash: '0x9876543210abcdef9876543210abcdef9876543210abcdef9876543210abcdef',
    status: 'confirmed',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
  },
  {
    id: 'tx-005',
    type: 'bridge',
    amount: '3000.00',
    token: 'DOP',
    sourceChain: 56,
    sourceChainName: 'BNB Chain',
    destChain: 728126428,
    destChainName: 'Tron',
    txHash: '0xabcdef9876543210abcdef9876543210abcdef9876543210abcdef9876543210',
    status: 'pending',
    timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(), // 10 minutes ago
  },
]

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ address: string }> }
) {
  const { address } = await params
  
  if (!address) {
    return NextResponse.json({ error: 'Address is required' }, { status: 400 })
  }
  
  // In a real app, we would fetch transactions for this specific address
  // For demo, we return mock data
  return NextResponse.json({
    address,
    transactions: mockTransactions,
    total: mockTransactions.length,
  })
}
