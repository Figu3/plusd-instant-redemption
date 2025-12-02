import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { config } from './lib/wagmi';
import RedeemForm from './components/RedeemForm';
import './App.css';

const queryClient = new QueryClient();

function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-400">
          {address.slice(0, 6)}...{address.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      {connectors.map((connector) => (
        <button
          key={connector.id}
          onClick={() => connect({ connector })}
          className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded"
        >
          Connect {connector.name}
        </button>
      ))}
    </div>
  );
}

function AppContent() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-4xl mx-auto py-8">
        <header className="mb-8 flex justify-between items-center px-6">
          <div>
            <h1 className="text-3xl font-bold">plUSD Instant Redemption</h1>
            <p className="text-gray-400 mt-1">Redeem plUSD to USDT0 on Plasma</p>
          </div>
          <ConnectWallet />
        </header>

        <RedeemForm />

        <footer className="mt-8 text-center text-sm text-gray-500">
          <p>
            Plasma Network • Chain ID 9745 •{' '}
            <a
              href="https://plasmascan.to"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300"
            >
              Plasmascan
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AppContent />
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
