import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Subject } from 'rxjs';
import { EMERGENCY_FACILITIES, IgdStatus } from '../emergencyHospitals';

export interface IgdTelemetryEvent {
  facilityId: string;
  igdStatus: IgdStatus;
  updatedAt: string;
  source: 'websocket' | 'realtime-fallback';
}

export type RealtimeConnectionState =
  | 'websocket'
  | 'realtime-stream'
  | 'paused-background'
  | 'offline-fallback';

const IGD_STATUS_POOL: IgdStatus[] = ['Tersedia', 'Sibuk', 'Penuh'];

/**
 * Pertemuan 11 (Milestone 3):
 * Integrasi pembaruan data real-time (WebSocket + fallback lokal RxJS)
 * dengan penanganan event background (AppState) & Graceful Offline Fallback.
 */
export function useRealtimeIgdStream(
  isOffline: boolean,
  wsUrl: string | null = null
) {
  const [statusMap, setStatusMap] = useState<Record<string, IgdStatus>>({});
  const [connectionState, setConnectionState] =
    useState<RealtimeConnectionState>('realtime-stream');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [backgroundPauseCount, setBackgroundPauseCount] = useState<number>(0);

  const isOfflineRef = useRef<boolean>(isOffline);

  useEffect(() => {
    isOfflineRef.current = isOffline;
    if (isOffline) {
      setConnectionState('offline-fallback');
    }
  }, [isOffline]);

  useEffect(() => {
    const stream$ = new Subject<IgdTelemetryEvent>();
    let socket: WebSocket | null = null;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;
    let isPaused = AppState.currentState !== 'active';

    const clearConnection = () => {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
      if (socket) {
        try {
          socket.close();
        } catch {
          // Abaikan error saat menutup socket yang sudah tertutup
        }
        socket = null;
      }
    };

    const startFallbackStream = () => {
      if (fallbackTimer || isPaused || isOfflineRef.current) return;
      setConnectionState('realtime-stream');

      const emitUpdate = () => {
        if (isPaused || isOfflineRef.current) return;
        const target =
          EMERGENCY_FACILITIES[
            Math.floor(Math.random() * EMERGENCY_FACILITIES.length)
          ];
        const nextStatus =
          IGD_STATUS_POOL[Math.floor(Math.random() * IGD_STATUS_POOL.length)];

        stream$.next({
          facilityId: target.id,
          igdStatus: nextStatus,
          updatedAt: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          source: 'realtime-fallback',
        });
      };

      emitUpdate();
      fallbackTimer = setInterval(emitUpdate, 8000);
    };

    const connect = () => {
      clearConnection();
      if (isOfflineRef.current) {
        setConnectionState('offline-fallback');
        return;
      }
      if (isPaused) {
        setConnectionState('paused-background');
        return;
      }

      if (wsUrl) {
        try {
          socket = new WebSocket(wsUrl);
          socket.onopen = () => {
            setConnectionState('websocket');
          };
          socket.onmessage = (event) => {
            try {
              const payload = JSON.parse(String(event.data)) as IgdTelemetryEvent;
              if (payload.facilityId && payload.igdStatus) {
                stream$.next({
                  ...payload,
                  updatedAt:
                    payload.updatedAt ||
                    new Date().toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    }),
                  source: 'websocket',
                });
              }
            } catch (parseError) {
              console.warn('Payload WebSocket IGD tidak valid:', parseError);
            }
          };
          socket.onerror = () => {
            startFallbackStream();
          };
          socket.onclose = () => {
            if (!isPaused && !isOfflineRef.current) {
              startFallbackStream();
            }
          };
          return;
        } catch (wsError) {
          console.warn('Koneksi WebSocket gagal, beralih ke fallback:', wsError);
        }
      }

      startFallbackStream();
    };

    const streamSub = stream$.subscribe((event) => {
      setStatusMap((prev) => ({
        ...prev,
        [event.facilityId]: event.igdStatus,
      }));
      setLastUpdatedAt(event.updatedAt);
    });

    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const nextPaused = nextState !== 'active';
        if (nextPaused && !isPaused) {
          setBackgroundPauseCount((prev) => prev + 1);
        }
        isPaused = nextPaused;
        if (isPaused) {
          clearConnection();
          setConnectionState('paused-background');
        } else {
          connect();
        }
      }
    );

    connect();

    return () => {
      streamSub.unsubscribe();
      appStateSub.remove();
      clearConnection();
      if (!stream$.closed) {
        stream$.complete();
      }
    };
  }, [isOffline, wsUrl]);

  return {
    statusMap,
    connectionState,
    lastUpdatedAt,
    backgroundPauseCount,
  };
}
