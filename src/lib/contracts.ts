// Contract addresses on Plasma Mainnet
export const PLUSD_ADDRESS = '0xf91c31299E998C5127Bc5F11e4a657FC0cF358CD' as const;
export const REDEMPTION_VAULT_ADDRESS = '0x24e49D2Ad8f0bcD0cF7F2A5Ab560Ca4319f6bd75' as const;

// Payment token (USDT0)
export const USDT0_ADDRESS = '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb' as const;

// ERC20 ABI
export const ERC20_ABI = [
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'symbol',
    inputs: [],
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'decimals',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
  },
] as const;

// Redemption Vault ABI (correct interface)
export const REDEMPTION_VAULT_ABI = [
  {
    type: 'function',
    name: 'redeemInstant',
    inputs: [
      { name: 'tokenOut', type: 'address' },
      { name: 'amountMTokenIn', type: 'uint256' },
      { name: 'minReceiveAmount', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'redeemInstant',
    inputs: [
      { name: 'tokenOut', type: 'address' },
      { name: 'amountMTokenIn', type: 'uint256' },
      { name: 'minReceiveAmount', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'redeemRequest',
    inputs: [
      { name: 'tokenOut', type: 'address' },
      { name: 'amountMTokenIn', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'redeemRequest',
    inputs: [
      { name: 'tokenOut', type: 'address' },
      { name: 'amountMTokenIn', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'getPaymentTokens',
    inputs: [],
    outputs: [{ name: '', type: 'address[]' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'tokensConfig',
    inputs: [{ name: '', type: 'address' }],
    outputs: [
      { name: 'dataFeed', type: 'address' },
      { name: 'fee', type: 'uint256' },
      { name: 'allowance', type: 'uint256' },
      { name: 'stable', type: 'bool' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'instantFee',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'minAmount',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'paused',
    inputs: [],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
  },
] as const;
