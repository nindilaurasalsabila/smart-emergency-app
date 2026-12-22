import { useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  connectionType: string;
  isOffline: boolean;
}

function mapNetInfoState(state: NetInfoState): NetworkStatus {
  const isConnected = Boolean(state.isConnected);
  const isInternetReachable = state.isInternetReachable;
  const isOffline =
    !isConnected || isInternetReachable === false;

  return {
    isConnected,
    isInternetReachable,
    connectionType: state.type,
    isOffline,
  };
}

/**
 * Tracks real-time network connectivity using NetInfo with automatic cleanup.
 */
export default function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isInternetReachable: true,
    connectionType: 'unknown',
    isOffline: false,
  });

  useEffect(() => {
    let isMounted = true;

    NetInfo.fetch()
      .then((initialState) => {
        if (isMounted) {
          setStatus(mapNetInfoState(initialState));
        }
      })
      .catch((err) => {
        console.warn('NetInfo fetch error:', err);
      });

    const unsubscribe = NetInfo.addEventListener((nextState) => {
      if (isMounted) {
        setStatus(mapNetInfoState(nextState));
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  return status;
}
