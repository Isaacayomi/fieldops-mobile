import { createContext } from 'react';
// Failed/loading fonts fall back to the platform font without blocking navigation.
export const FontReadyContext = createContext(false);
