import { useMemo } from "react";

import { chainOpt, multiOpt, optical, pathOpt } from "funcfunc/optical";


export function useOptical(defs) {
  return useMemo(() => optical(defs), [defs.view, defs.over, defs.put, defs.create, defs.remove, defs.thisArg]);
}

export function useChainOpt(opts) {
  return useMemo(() => chainOpt(opts), opts);
}

export function usePathOpt(keys) {
  return useMemo(() => pathOpt(keys), keys);
}

export function useMultiOpt(opts) {
  return useMemo(() => multiOpt(opts), opts);
}
