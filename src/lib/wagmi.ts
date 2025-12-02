import { http, createConfig } from 'wagmi';
import { plasma } from './plasma';
import { injected, walletConnect } from 'wagmi/connectors';

const projectId = '1cdaddd61e2555e5c0ad755ef2eee7e1';

export const config = createConfig({
  chains: [plasma],
  connectors: [
    injected(),
    walletConnect({ projectId }),
  ],
  transports: {
    [plasma.id]: http(),
  },
});
