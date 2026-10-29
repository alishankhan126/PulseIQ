import { env } from '@config/env';

type UpdateStatus = 'checking' | 'downloading' | 'installing' | 'updated' | 'upToDate' | 'error';

type CodePushListener = (status: UpdateStatus) => void;

const listeners: Set<CodePushListener> = new Set();

let codePushLib: any = null;

export const initCodePush = async () => {
  if (env.IS_DEV) return;
  try {
    codePushLib = require('react-native-code-push');
    syncImmediate();
  } catch {
    // react-native-code-push not installed
  }
};

const syncImmediate = () => {
  if (!codePushLib) return;
  listeners.forEach(l => l('checking'));
  codePushLib.sync(
    {
      installMode: codePushLib.InstallMode.IMMEDIATE,
      updateDialog: {
        title: 'Update Available',
        optionalUpdateMessage: 'A new version is available. Install now?',
        mandatoryContinueButtonLabel: 'Update',
      },
    },
    (status: number) => {
      switch (status) {
        case codePushLib.SyncStatus.DOWNLOADING_PACKAGE:
          listeners.forEach(l => l('downloading'));
          break;
        case codePushLib.SyncStatus.INSTALLING_UPDATE:
          listeners.forEach(l => l('installing'));
          break;
        case codePushLib.SyncStatus.UPDATE_INSTALLED:
          listeners.forEach(l => l('updated'));
          break;
        case codePushLib.SyncStatus.UP_TO_DATE:
          listeners.forEach(l => l('upToDate'));
          break;
        case codePushLib.SyncStatus.ERROR:
          listeners.forEach(l => l('error'));
          break;
      }
    },
  );
};

export const onCodePushStatus = (listener: CodePushListener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getUpdateMetadata = async () => {
  if (!codePushLib) return null;
  try {
    return await codePushLib.getUpdateMetadata();
  } catch {
    return null;
  }
};
