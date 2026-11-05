import { createContext, useContext } from 'react';

// State bersama dashboard (data alert, sumber, pengaturan, aksi global).
export const SentinelContext = createContext(null);
export const useSentinel = () => useContext(SentinelContext);
