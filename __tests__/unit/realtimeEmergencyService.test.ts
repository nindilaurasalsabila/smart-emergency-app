import { filter, firstValueFrom } from 'rxjs';
import { realtimeEmergencyService } from '../../services/realtimeEmergencyService';
import * as localFileStorage from '../../services/localFileStorage';

describe('realtimeEmergencyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    realtimeEmergencyService.destroy();
    realtimeEmergencyService.setNetworkOffline(false);
    realtimeEmergencyService.cancelSos();
  });

  afterAll(() => {
    realtimeEmergencyService.destroy();
  });

  it('dispatches SOS immediately when online', async () => {
    const state = await realtimeEmergencyService.dispatchSos(
      -7.2575,
      112.7521,
      'Darurat medis'
    );

    expect(state.status).toBe('dispatched');
    expect(state.activeSos).not.toBeNull();
    expect(state.assignedUnitCallSign).toBeTruthy();
    expect(state.pendingQueueCount).toBe(0);
  });

  it('queues SOS offline and flushes queue when back online', async () => {
    const saveQueueSpy = jest.spyOn(
      localFileStorage,
      'saveOfflineSosQueue'
    );

    realtimeEmergencyService.setNetworkOffline(true);
    const modeOffline = await firstValueFrom(
      realtimeEmergencyService.connectionMode$
    );
    expect(modeOffline).toBe('offline-fallback');

    const queuedState = await realtimeEmergencyService.dispatchSos(
      -7.2575,
      112.7521
    );
    expect(queuedState.status).toBe('queued-offline');
    expect(queuedState.pendingQueueCount).toBe(1);
    expect(saveQueueSpy).toHaveBeenCalledTimes(1);

    realtimeEmergencyService.setNetworkOffline(false);

    const flushedState = await firstValueFrom(
      realtimeEmergencyService.sosState$.pipe(
        filter((state) => state.status === 'dispatched')
      )
    );
    expect(flushedState.status).toBe('dispatched');
    expect(flushedState.pendingQueueCount).toBe(0);
  });

  it('resets active SOS state on cancelSos', async () => {
    await realtimeEmergencyService.dispatchSos(-7.2575, 112.7521);
    realtimeEmergencyService.cancelSos();

    const state = await firstValueFrom(realtimeEmergencyService.sosState$);
    expect(state.status).toBe('idle');
    expect(state.activeSos).toBeNull();
    expect(state.assignedUnitCallSign).toBeNull();
  });
});
