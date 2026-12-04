import { useMemo } from "react";

import { cmp, methodF, newF, pa, pipe, refF, xpa } from "funcfunc/core";


export function useMethodF(method) {
  return useMemo(() => methodF(method), [method]);
}

export function useRefF(methodName) {
  return useMemo(() => refF(methodName), [methodName]);
}

export function useNewF(methodName) {
  return useMemo(() => newF(methodName), [methodName]);
}

export function usePa(proc, ...args) {
  return useMemo(() => pa(proc, ...args), [proc, ...args]);
}

export function useXpa(proc, ...args) {
  return useMemo(() => xpa(proc, ...args), [proc, ...args]);
}

export function usePipe(...procs) {
  return useMemo(() => pipe(...procs), procs);
}

export function useCmp(...procs) {
  return useMemo(() => cmp(...procs), procs);
}
