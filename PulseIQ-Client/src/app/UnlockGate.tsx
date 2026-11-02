import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PressableScale } from '@components/PressableScale';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { promptBiometric } from '@services/biometrics';

/**
 * Blocks the app behind the OS biometric prompt when the user has enabled
 * Biometric Auth in Settings. Locks on cold start and after the app has been
 * backgrounded for more than a few seconds (the usual app-lock convention).
 */
export const UnlockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const biometricEnabled = useAuthStore(state => state.biometricEnabled);
  const [locked, setLocked] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const backgroundedAt = useRef<number | null>(null);
  // Starts false so a cold start WITH the feature already enabled still locks
  // (hydration finishes before this component mounts).
  const wasEnabled = useRef(false);

  const attemptUnlock = useCallback(async () => {
    setPrompting(true);
    const ok = await promptBiometric('Unlock PulseIQ');
    setPrompting(false);
    if (ok) setLocked(false);
  }, []);

  // Enabling the feature in Settings locks immediately so the gate is real.
  useEffect(() => {
    if (biometricEnabled && !wasEnabled.current) setLocked(true);
    wasEnabled.current = biometricEnabled;
  }, [biometricEnabled]);

  // Disabling it (or signing out with it off) must never leave a lock behind.
  useEffect(() => {
    if (!biometricEnabled) setLocked(false);
  }, [biometricEnabled]);

  useEffect(() => {
    if (!biometricEnabled) return;

    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'background') {
        backgroundedAt.current = Date.now();
      } else if (next === 'active') {
        const away = backgroundedAt.current ? Date.now() - backgroundedAt.current : 0;
        backgroundedAt.current = null;
        if (away >= 3000) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [biometricEnabled]);

  // Auto-prompt whenever the gate becomes active.
  useEffect(() => {
    if (locked && !prompting) void attemptUnlock();
  }, [locked, prompting, attemptUnlock]);

  if (!locked) return <>{children}</>;

  return (
    <View className="flex-1 items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <View className="items-center gap-4 px-10">
        <View className="w-16 h-16 rounded-2xl bg-primary-500 items-center justify-center">
          <Ionicons name="lock-closed" size={28} color="#fff" />
        </View>
        <Text className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 text-center">
          PulseIQ is locked
        </Text>
        <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center">
          {prompting ? 'Waiting for biometric authentication…' : 'Authenticate to continue.'}
        </Text>
        <PressableScale
          onPress={attemptUnlock}
          className="mt-2 px-6 py-3 rounded-xl bg-primary-500 items-center"
          disabled={prompting}>
          <Text className="text-sm font-semibold text-white">Unlock</Text>
        </PressableScale>
      </View>
    </View>
  );
};
