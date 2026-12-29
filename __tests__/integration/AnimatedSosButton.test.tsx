import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import AnimatedSosButton from '../../components/AnimatedSosButton';

describe('AnimatedSosButton integration', () => {
  it('renders idle state and triggers onPress when pressed', async () => {
    const onPress = jest.fn();

    const { getByRole, getByText } = await render(
      <AnimatedSosButton status="idle" onPress={onPress} />
    );

    expect(getByText('SOS')).toBeTruthy();
    expect(getByText('TEKAN UNTUK DARURAT')).toBeTruthy();

    fireEvent.press(
      getByRole('button', { name: 'Tombol Darurat SOS' })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders dispatched and queued-offline labels correctly', async () => {
    const { getByText, rerender } = await render(
      <AnimatedSosButton status="dispatched" onPress={jest.fn()} />
    );

    expect(getByText('SINYAL TERKIRIM • BATALKAN')).toBeTruthy();

    await rerender(
      <AnimatedSosButton status="queued-offline" onPress={jest.fn()} />
    );

    expect(getByText('ANTREAN OFFLINE • KETUK')).toBeTruthy();
  });
});