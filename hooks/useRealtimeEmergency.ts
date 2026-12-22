import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';

import useNetworkStatus from './useNetworkStatus';
import {
  RealtimeConnectionMode,
  realtimeEmergencyService,
  RealtimeResponderUnit,
  SosDispatchState,
} from '../services/realtimeEmergencyService';

export default function useRealtimeEmergency(
  location: Location.LocationObject | null
) {
  const networkStatus = useNetworkStatus();
  const [units, setUnits] = useState<RealtimeResponderUnit[]>([]);
  const [connectionMode, setConnectionMode] =
    useState<RealtimeConnectionMode>('simulated-stream');
  const [sosState, setSosState] = useState<SosDispatchState>({
    activeSos: null,
    status: 'idle',
    assignedUnitCallSign: null,
    pendingQueueCount: 0,
  });

  useEffect(() => {
    void realtimeEmergencyService.initialize();

    const unitsSub = realtimeEmergencyService.units$.subscribe(setUnits);
    const modeSub =
      realtimeEmergencyService.connectionMode$.subscribe(
        setConnectionMode
      );
    const sosSub =
      realtimeEmergencyService.sosState$.subscribe(setSosState);

    realtimeEmergencyService.connectRealtimeStream();

    return () => {
      unitsSub.unsubscribe();
      modeSub.unsubscribe();
      sosSub.unsubscribe();
      realtimeEmergencyService.destroy();
    };
  }, []);

  useEffect(() => {
    realtimeEmergencyService.setNetworkOffline(networkStatus.isOffline);
  }, [networkStatus.isOffline]);

  useEffect(() => {
    if (location) {
      realtimeEmergencyService.updateBaseLocation(
        location.coords.latitude,
        location.coords.longitude
      );
    }
  }, [location]);

  const triggerSos = useCallback(async () => {
    const lat = location?.coords.latitude ?? -7.2575;
    const lng = location?.coords.longitude ?? 112.7521;
    return await realtimeEmergencyService.dispatchSos(lat, lng);
  }, [location]);

  const cancelSos = useCallback(() => {
    realtimeEmergencyService.cancelSos();
  }, []);

  return {
    units,
    connectionMode,
    sosState,
    networkStatus,
    triggerSos,
    cancelSos,
  };
}
