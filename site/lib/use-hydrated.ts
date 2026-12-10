import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

// localStorage e portais ficam disponíveis depois da hidratação.
export function useHydrated() {
  return useSyncExternalStore(subscribe, client, server);
}
