import { useState, useMemo, useEffect } from 'react';
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useSwitchChain,
  useChainId,
} from 'wagmi';
import { formatUnits, parseUnits, isAddress } from 'viem';
import { plasma } from '../lib/plasma';
import {
  PLUSD_ADDRESS,
  REDEMPTION_VAULT_ADDRESS,
  USDT0_ADDRESS,
  ERC20_ABI,
  REDEMPTION_VAULT_ABI,
} from '../lib/contracts';

type RedemptionMode = 'instant' | 'standard';
type RecipientMode = 'self' | 'custom';

export default function RedeemForm() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  // Form state
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [redemptionMode, setRedemptionMode] = useState<RedemptionMode>('instant');
  const [recipientMode, setRecipientMode] = useState<RecipientMode>('self');
  const [slippage, setSlippage] = useState('0.5'); // 0.5% default slippage
  const [error, setError] = useState<string | null>(null);

  // Read plUSD token data
  const { data: plUsdSymbol } = useReadContract({
    address: PLUSD_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'symbol',
    chainId: plasma.id,
  });

  const { data: plUsdDecimals } = useReadContract({
    address: PLUSD_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'decimals',
    chainId: plasma.id,
  });

  const { data: plUsdBalance, refetch: refetchPlUsdBalance } = useReadContract({
    address: PLUSD_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: plasma.id,
    query: { enabled: !!address },
  });

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: PLUSD_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address ? [address, REDEMPTION_VAULT_ADDRESS] : undefined,
    chainId: plasma.id,
    query: { enabled: !!address },
  });

  // Read USDT0 token data
  const { data: usdtSymbol } = useReadContract({
    address: USDT0_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'symbol',
    chainId: plasma.id,
  });

  const { data: usdtDecimals } = useReadContract({
    address: USDT0_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'decimals',
    chainId: plasma.id,
  });

  // Read redemption vault data
  const { data: instantFee } = useReadContract({
    address: REDEMPTION_VAULT_ADDRESS,
    abi: REDEMPTION_VAULT_ABI,
    functionName: 'instantFee',
    chainId: plasma.id,
  });

  const { data: minAmount } = useReadContract({
    address: REDEMPTION_VAULT_ADDRESS,
    abi: REDEMPTION_VAULT_ABI,
    functionName: 'minAmount',
    chainId: plasma.id,
  });

  // Write contracts
  const { data: approveHash, writeContract: approve, isPending: isApprovePending } = useWriteContract();
  const { data: redeemHash, writeContract: redeem, isPending: isRedeemPending } = useWriteContract();

  // Wait for transactions
  const { isLoading: isApproveLoading, isSuccess: isApproveSuccess } = useWaitForTransactionReceipt({
    hash: approveHash,
  });

  const { isLoading: isRedeemLoading, isSuccess: isRedeemSuccess } = useWaitForTransactionReceipt({
    hash: redeemHash,
  });

  // Refetch allowance after approval
  useEffect(() => {
    if (isApproveSuccess) {
      refetchAllowance();
    }
  }, [isApproveSuccess, refetchAllowance]);

  // Refetch balance after redemption
  useEffect(() => {
    if (isRedeemSuccess) {
      refetchPlUsdBalance();
    }
  }, [isRedeemSuccess, refetchPlUsdBalance]);

  // Check if on correct network
  const isCorrectNetwork = chainId === plasma.id;

  // Calculate amount in wei
  const amountWei = useMemo(() => {
    if (!amount || plUsdDecimals === undefined) return 0n;
    try {
      return parseUnits(amount, Number(plUsdDecimals));
    } catch {
      return 0n;
    }
  }, [amount, plUsdDecimals]);

  // Calculate minimum receive amount with slippage
  const minReceiveAmount = useMemo(() => {
    if (!amountWei || !usdtDecimals || !instantFee) return 0n;

    // Assuming 1:1 rate for plUSD:USDT
    // Apply instant fee (instantFee is in basis points, e.g., 100 = 1%)
    const feeMultiplier = 10000n;
    const afterFee = (amountWei * (feeMultiplier - BigInt(instantFee))) / feeMultiplier;

    // Convert from 18 decimals (plUSD) to 6 decimals (USDT)
    const decimalsAdjustment = 10n ** (BigInt(plUsdDecimals || 18) - BigInt(usdtDecimals));
    const expectedAmount = afterFee / decimalsAdjustment;

    // Apply slippage tolerance
    const slippageBps = Math.floor(parseFloat(slippage) * 100);
    const minAmount = (expectedAmount * (10000n - BigInt(slippageBps))) / 10000n;

    return minAmount;
  }, [amountWei, usdtDecimals, instantFee, slippage, plUsdDecimals]);

  // Check if approval is needed
  const needsApproval = useMemo(() => {
    if (allowance === undefined || allowance === null || !amountWei) return false;
    return BigInt(allowance) < amountWei;
  }, [allowance, amountWei]);

  // Validate inputs
  const isValidAmount = useMemo(() => {
    if (!amount || plUsdBalance === undefined || plUsdDecimals === undefined) return false;
    try {
      const amt = parseUnits(amount, Number(plUsdDecimals));
      const meetsMinimum = !minAmount || amt >= BigInt(minAmount);
      const withinBalance = amt > 0n && amt <= BigInt(plUsdBalance);
      return meetsMinimum && withinBalance;
    } catch {
      return false;
    }
  }, [amount, plUsdBalance, plUsdDecimals, minAmount]);

  const isValidRecipient = useMemo(() => {
    if (recipientMode === 'self') return true;
    return isAddress(recipient);
  }, [recipientMode, recipient]);

  const isValidSlippage = useMemo(() => {
    const slippageNum = parseFloat(slippage);
    return !isNaN(slippageNum) && slippageNum >= 0 && slippageNum <= 100;
  }, [slippage]);

  // Handle MAX button
  const handleMax = () => {
    if (plUsdBalance !== undefined && plUsdDecimals !== undefined) {
      setAmount(formatUnits(BigInt(plUsdBalance), Number(plUsdDecimals)));
    }
  };

  // Handle approve
  const handleApprove = async () => {
    if (!isValidAmount || !address) return;
    setError(null);

    try {
      approve({
        address: PLUSD_ADDRESS,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [REDEMPTION_VAULT_ADDRESS, amountWei],
        chainId: plasma.id,
      });
    } catch (err: any) {
      setError(err.message || 'Approval failed');
    }
  };

  // Handle redeem
  const handleRedeem = async () => {
    if (!isValidAmount || !isValidRecipient || !isValidSlippage) return;
    setError(null);

    try {
      if (redemptionMode === 'instant') {
        // Instant redemption
        if (recipientMode === 'self') {
          redeem({
            address: REDEMPTION_VAULT_ADDRESS,
            abi: REDEMPTION_VAULT_ABI,
            functionName: 'redeemInstant',
            args: [USDT0_ADDRESS, amountWei, minReceiveAmount],
            chainId: plasma.id,
          });
        } else {
          redeem({
            address: REDEMPTION_VAULT_ADDRESS,
            abi: REDEMPTION_VAULT_ABI,
            functionName: 'redeemInstant',
            args: [USDT0_ADDRESS, amountWei, minReceiveAmount, recipient as `0x${string}`],
            chainId: plasma.id,
          });
        }
      } else {
        // Standard redemption (request)
        if (recipientMode === 'self') {
          redeem({
            address: REDEMPTION_VAULT_ADDRESS,
            abi: REDEMPTION_VAULT_ABI,
            functionName: 'redeemRequest',
            args: [USDT0_ADDRESS, amountWei],
            chainId: plasma.id,
          });
        } else {
          redeem({
            address: REDEMPTION_VAULT_ADDRESS,
            abi: REDEMPTION_VAULT_ABI,
            functionName: 'redeemRequest',
            args: [USDT0_ADDRESS, amountWei, recipient as `0x${string}`],
            chainId: plasma.id,
          });
        }
      }
    } catch (err: any) {
      setError(err.message || 'Redemption failed');
      console.error('Redemption error:', err);
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <p className="text-gray-300">Please connect your wallet to continue</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* Network Status */}
      <div className="bg-gray-800 rounded-lg p-4">
        {!isCorrectNetwork ? (
          <div className="space-y-3">
            <p className="text-yellow-400">Wrong Network</p>
            <button
              onClick={() => switchChain({ chainId: plasma.id })}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded"
            >
              Switch to Plasma (9745)
            </button>
          </div>
        ) : (
          <p className="text-green-400">Connected to Plasma Mainnet</p>
        )}
      </div>

      {/* Token Panel */}
      <div className="bg-gray-800 rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Redeem {plUsdSymbol || 'plUSD'}</h2>
          <div className="text-sm text-gray-400">
            Balance:{' '}
            {plUsdBalance !== undefined && plUsdDecimals !== undefined
              ? formatUnits(BigInt(plUsdBalance), Number(plUsdDecimals))
              : '0'}{' '}
            {plUsdSymbol || 'plUSD'}
          </div>
        </div>

        {/* Redemption Info */}
        <div className="bg-gray-700 rounded p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-400">Output Token:</span>
            <span className="text-white">{usdtSymbol || 'USDT0'}</span>
          </div>
          {instantFee !== undefined && redemptionMode === 'instant' && (
            <div className="flex justify-between">
              <span className="text-gray-400">Instant Fee:</span>
              <span className="text-white">{Number(instantFee) / 100}%</span>
            </div>
          )}
          {minAmount !== undefined && plUsdDecimals !== undefined && (
            <div className="flex justify-between">
              <span className="text-gray-400">Minimum Amount:</span>
              <span className="text-white">
                {formatUnits(BigInt(minAmount), Number(plUsdDecimals))} {plUsdSymbol || 'plUSD'}
              </span>
            </div>
          )}
        </div>

        {/* Amount Input */}
        <div className="space-y-2">
          <label className="block text-sm text-gray-400">Amount</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              className="flex-1 bg-gray-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!isCorrectNetwork}
            />
            <button
              onClick={handleMax}
              className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded"
              disabled={!isCorrectNetwork}
            >
              MAX
            </button>
          </div>
        </div>

        {/* Slippage Tolerance (for instant redemptions only) */}
        {redemptionMode === 'instant' && (
          <div className="space-y-2">
            <label className="block text-sm text-gray-400">Slippage Tolerance (%)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={slippage}
                onChange={(e) => setSlippage(e.target.value)}
                placeholder="0.5"
                className="flex-1 bg-gray-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!isCorrectNetwork}
              />
              <button
                onClick={() => setSlippage('0.1')}
                className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-2 rounded text-sm"
              >
                0.1%
              </button>
              <button
                onClick={() => setSlippage('0.5')}
                className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-2 rounded text-sm"
              >
                0.5%
              </button>
              <button
                onClick={() => setSlippage('1.0')}
                className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-2 rounded text-sm"
              >
                1.0%
              </button>
            </div>
            {minReceiveAmount > 0n && usdtDecimals !== undefined && (
              <p className="text-xs text-gray-400">
                Min receive: {formatUnits(minReceiveAmount, Number(usdtDecimals))} {usdtSymbol || 'USDT0'}
              </p>
            )}
          </div>
        )}

        {/* Redemption Mode */}
        <div className="space-y-2">
          <label className="block text-sm text-gray-400">Redemption Mode</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={redemptionMode === 'instant'}
                onChange={() => setRedemptionMode('instant')}
                className="w-4 h-4"
              />
              <span>Instant</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={redemptionMode === 'standard'}
                onChange={() => setRedemptionMode('standard')}
                className="w-4 h-4"
              />
              <span>Standard</span>
            </label>
          </div>
          {redemptionMode === 'standard' && (
            <p className="text-sm text-yellow-400 mt-2">
              Standard redemptions require back-office processing and may settle later.
            </p>
          )}
        </div>

        {/* Recipient Mode */}
        <div className="space-y-2">
          <label className="block text-sm text-gray-400">Recipient</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={recipientMode === 'self'}
                onChange={() => setRecipientMode('self')}
                className="w-4 h-4"
              />
              <span>Self</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={recipientMode === 'custom'}
                onChange={() => setRecipientMode('custom')}
                className="w-4 h-4"
              />
              <span>Custom Address</span>
            </label>
          </div>
          {recipientMode === 'custom' && (
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="0x..."
              className="w-full bg-gray-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-900/30 border border-red-500 rounded p-3">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          {needsApproval && isCorrectNetwork && (
            <button
              onClick={handleApprove}
              disabled={!isValidAmount || isApprovePending || isApproveLoading}
              className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 px-4 rounded font-semibold"
            >
              {isApprovePending || isApproveLoading ? 'Approving...' : 'Approve'}
            </button>
          )}

          <button
            onClick={handleRedeem}
            disabled={
              !isCorrectNetwork ||
              !isValidAmount ||
              !isValidRecipient ||
              !isValidSlippage ||
              needsApproval ||
              isRedeemPending ||
              isRedeemLoading
            }
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 px-4 rounded font-semibold"
          >
            {isRedeemPending || isRedeemLoading ? 'Redeeming...' : 'Redeem'}
          </button>
        </div>

        {/* Transaction Links */}
        {(approveHash || redeemHash) && (
          <div className="space-y-2 text-sm">
            {approveHash && (
              <div className="flex items-center justify-between bg-gray-700 rounded p-2">
                <span className="text-gray-400">Approval:</span>
                <a
                  href={`https://plasmascan.to/tx/${approveHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300"
                >
                  View on Plasmascan
                </a>
              </div>
            )}
            {redeemHash && (
              <div className="flex items-center justify-between bg-gray-700 rounded p-2">
                <span className="text-gray-400">
                  {isRedeemSuccess ? 'Success!' : 'Redemption:'}
                </span>
                <a
                  href={`https://plasmascan.to/tx/${redeemHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300"
                >
                  View on Plasmascan
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
