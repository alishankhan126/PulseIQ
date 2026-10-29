import React from 'react';
import { RefreshControl, RefreshControlProps } from 'react-native';

type PulseRefreshControlProps = RefreshControlProps & {
  refreshing: boolean;
  onRefresh: () => void;
};

export const PulseRefreshControl = ({ refreshing, onRefresh, ...props }: PulseRefreshControlProps) => (
  <RefreshControl
    refreshing={refreshing}
    onRefresh={onRefresh}
    tintColor="#6366F1"
    colors={['#6366F1', '#818CF8', '#A5B4FC']}
    progressBackgroundColor="#FFFFFF"
    {...props}
  />
);
