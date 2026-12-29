import { BehaviorSubject, interval, Observable, Subscription } from 'rxjs';
import {
  loadOfflineSosQueue,
  saveOfflineSosQueue,
} from './localFileStorage';

export type ResponderType = 'ambulance' | 'first-responder';
export type ResponderStatus = 'Siaga' | 'Menuju Lokasi' | 'Bertugas';
export type RealtimeConnectionMode =
  | 'websocket'
  | 'simulated-stream'
  | 'offline-fallback';

export interface RealtimeResponderUnit {
  id: string;
  callSign: string;
  type: ResponderType;
  status: ResponderStatus;
  latitude: number;
  longitude: number;
  etaMinutes: number;
  updatedAt: number;
}

export interface SosDispatchPayload {
  id: string;
  latitude: number;
  longitude: number;
  createdAt: number;
  note: string;
}

export interface SosDispatchState {
  activeSos: SosDispatchPayload | null;
  status: 'idle' | 'dispatched' | 'queued-offline';
  assignedUnitCallSign: string | null;
  pendingQueueCount: number;
}

const DEFAULT_BASE_COORDS = {
  latitude: -7.2575, // Surabaya default fallback
  longitude: 112.7521,
};

function createInitialUnits(
  baseLat: number,
  baseLng: number
): RealtimeResponderUnit[] {
  const now = Date.now();
  return [
    {
      id: 'amb-psc-119',
      callSign: 'Ambulans PSC 119-A',
      type: 'ambulance',
      status: 'Siaga',
      latitude: baseLat + 0.012,
      longitude: baseLng - 0.009,
      etaMinutes: 6,
      updatedAt: now,
    },
    {
      id: 'amb-igd-02',
      callSign: 'Unit IGD Mobile 02',
      type: 'ambulance',
      status: 'Siaga',
      latitude: baseLat - 0.015,
      longitude: baseLng + 0.011,
      etaMinutes: 9,
      updatedAt: now,
    },
    {
      id: 'fr-relawan-01',
      callSign: 'Relawan Medis #01',
      type: 'first-responder',
      status: 'Siaga',
      latitude: baseLat + 0.006,
      longitude: baseLng + 0.008,
      etaMinutes: 4,
      updatedAt: now,
    },
  ];
}

class RealtimeEmergencyService {
  private unitsSubject = new BehaviorSubject<RealtimeResponderUnit[]>(
    createInitialUnits(
      DEFAULT_BASE_COORDS.latitude,
      DEFAULT_BASE_COORDS.longitude
    )
  );
  private modeSubject = new BehaviorSubject<RealtimeConnectionMode>(
    'simulated-stream'
  );
  private sosSubject = new BehaviorSubject<SosDispatchState>({
    activeSos: null,
    status: 'idle',
    assignedUnitCallSign: null,
    pendingQueueCount: 0,
  });

  private ws: WebSocket | null = null;
  private simSubscription: Subscription | null = null;
  private baseCoords = { ...DEFAULT_BASE_COORDS };
  private isOffline = false;
  private offlineQueue: SosDispatchPayload[] = [];
  private initialized = false;

  public units$: Observable<RealtimeResponderUnit[]> =
    this.unitsSubject.asObservable();
  public connectionMode$: Observable<RealtimeConnectionMode> =
    this.modeSubject.asObservable();
  public sosState$: Observable<SosDispatchState> =
    this.sosSubject.asObservable();

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    this.offlineQueue =
      await loadOfflineSosQueue<SosDispatchPayload>();

    this.sosSubject.next({
      ...this.sosSubject.value,
      pendingQueueCount: this.offlineQueue.length,
    });
  }

  public updateBaseLocation(latitude: number, longitude: number): void {
    const movedSignificantly =
      Math.abs(this.baseCoords.latitude - latitude) > 0.02 ||
      Math.abs(this.baseCoords.longitude - longitude) > 0.02;

    this.baseCoords = { latitude, longitude };

    if (movedSignificantly) {
      this.unitsSubject.next(createInitialUnits(latitude, longitude));
    }
  }

  public setNetworkOffline(offline: boolean): void {
    this.isOffline = offline;

    if (offline) {
      this.closeWebSocket();
      this.stopSimulation();
      this.modeSubject.next('offline-fallback');
      return;
    }

    // Online again: connect real-time stream and flush queued SOS alerts
    this.connectRealtimeStream();
    void this.flushOfflineQueue();
  }

  public connectRealtimeStream(): void {
    if (this.isOffline) {
      this.modeSubject.next('offline-fallback');
      return;
    }

    const wsUrl = process.env.EXPO_PUBLIC_EMERGENCY_WS_URL;

    if (wsUrl && !this.ws) {
      try {
        const socket = new WebSocket(wsUrl);
        this.ws = socket;

        socket.onopen = () => {
          this.stopSimulation();
          this.modeSubject.next('websocket');
          void this.flushOfflineQueue();
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(String(event.data));
            if (Array.isArray(data?.units)) {
              this.unitsSubject.next(data.units);
            }
          } catch (err) {
            console.warn('Invalid WebSocket payload:', err);
          }
        };

        socket.onerror = () => {
          this.closeWebSocket();
          this.startSimulation();
        };

        socket.onclose = () => {
          this.ws = null;
          if (!this.isOffline) {
            this.startSimulation();
          }
        };
        return;
      } catch (err) {
        console.warn('WebSocket init failed, using stream fallback:', err);
      }
    }

    this.startSimulation();
  }

  private startSimulation(): void {
    if (this.isOffline || this.simSubscription) return;

    this.modeSubject.next('simulated-stream');

    this.simSubscription = interval(3500).subscribe((tick) => {
      const hasActiveSos = Boolean(this.sosSubject.value.activeSos);
      const currentUnits = this.unitsSubject.value;

      const updatedUnits = currentUnits.map((unit, idx) => {
        const step = 0.0006;
        // Move closer to user if SOS is active, otherwise gentle patrol drift
        const latDelta = hasActiveSos
          ? (this.baseCoords.latitude - unit.latitude) * 0.18
          : Math.sin((tick + idx) * 0.8) * step;
        const lngDelta = hasActiveSos
          ? (this.baseCoords.longitude - unit.longitude) * 0.18
          : Math.cos((tick + idx) * 0.8) * step;

        const nextStatus: ResponderStatus =
          hasActiveSos && idx === 0 ? 'Menuju Lokasi' : unit.status;

        const nextEta =
          hasActiveSos && idx === 0
            ? Math.max(1, unit.etaMinutes - (tick % 2 === 0 ? 1 : 0))
            : unit.etaMinutes;

        return {
          ...unit,
          status: nextStatus,
          latitude: unit.latitude + latDelta,
          longitude: unit.longitude + lngDelta,
          etaMinutes: nextEta,
          updatedAt: Date.now(),
        };
      });

      this.unitsSubject.next(updatedUnits);
    });
  }

  private stopSimulation(): void {
    if (this.simSubscription) {
      this.simSubscription.unsubscribe();
      this.simSubscription = null;
    }
  }

  private closeWebSocket(): void {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }

  public async dispatchSos(
    latitude: number,
    longitude: number,
    note = 'Permintaan bantuan medis darurat'
  ): Promise<SosDispatchState> {
    const payload: SosDispatchPayload = {
      id: `sos-${Date.now()}`,
      latitude,
      longitude,
      createdAt: Date.now(),
      note,
    };

    if (this.isOffline) {
      this.offlineQueue = [...this.offlineQueue, payload];
      try {
        await saveOfflineSosQueue(this.offlineQueue);
      } catch (err) {
        console.warn('Gagal menyimpan antrean SOS offline:', err);
      }

      const nextState: SosDispatchState = {
        activeSos: payload,
        status: 'queued-offline',
        assignedUnitCallSign: 'Menunggu Koneksi (Antrean Offline)',
        pendingQueueCount: this.offlineQueue.length,
      };
      this.sosSubject.next(nextState);
      return nextState;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'SOS_ALERT', payload }));
    }

    const nearestUnit = this.unitsSubject.value[0];
    const nextState: SosDispatchState = {
      activeSos: payload,
      status: 'dispatched',
      assignedUnitCallSign: nearestUnit?.callSign ?? 'Ambulans PSC 119-A',
      pendingQueueCount: this.offlineQueue.length,
    };
    this.sosSubject.next(nextState);
    return nextState;
  }

  public cancelSos(): void {
    this.sosSubject.next({
      activeSos: null,
      status: 'idle',
      assignedUnitCallSign: null,
      pendingQueueCount: this.offlineQueue.length,
    });
  }

  private async flushOfflineQueue(): Promise<void> {
    if (this.isOffline || this.offlineQueue.length === 0) return;

    const queuedItems = [...this.offlineQueue];

    try {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        queuedItems.forEach((item) => {
          this.ws?.send(JSON.stringify({ type: 'SOS_ALERT', payload: item }));
        });
      }

      this.offlineQueue = [];
      await saveOfflineSosQueue([]);
    } catch (err) {
      console.warn('Gagal mengirim antrean SOS offline:', err);
      this.offlineQueue = queuedItems;
      return;
    }

    const latest = queuedItems[queuedItems.length - 1];
    const nearestUnit = this.unitsSubject.value[0];

    this.sosSubject.next({
      activeSos: latest ?? this.sosSubject.value.activeSos,
      status: latest ? 'dispatched' : this.sosSubject.value.status,
      assignedUnitCallSign:
        latest
          ? nearestUnit?.callSign ?? 'Ambulans PSC 119-A'
          : this.sosSubject.value.assignedUnitCallSign,
      pendingQueueCount: 0,
    });
  }

  public destroy(): void {
    this.stopSimulation();
    this.closeWebSocket();
  }
}

export const realtimeEmergencyService = new RealtimeEmergencyService();
