import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";

import { isOptical, view } from "funcfunc/optical";
import { atom, deref, effect, focus, release, retain, track } from "funcfunc/sigtree/core";

import { usePathOpt } from "../optical/hooks";


export function useAtom(init, initFn = void 0) {
  const [sig] = useState(() => atom(initFn === void 0 ? init : initFn(init)));
  return sig;
}

export function useSigEffect(handler, depSigs) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const eff = useMemo(() => effect((...args) => handlerRef.current(...args), ...depSigs), depSigs);
  useLifeCycle(eff);

  return eff;
}

export function useUnsyncedValue(sig) {
  const [state, dispatch] = useReducer(reduceUnsyncedState, sig, initUnsyncedState);
  const { _value, _sig } = state;

  const firstValue = useMemo(() => deref(sig), [sig]);

  useSigEffect((value) => dispatch({ _value: value }), [sig]);

  useEffect(() => {
    dispatch({ _sig: sig });
  }, [sig]);

  return Object.is(sig, _sig) ? _value : firstValue;
}

function initUnsyncedState(sig) {
  return { _value: deref(sig), _sig: sig };
}

function reduceUnsyncedState(prev, next) {
  if ("_value" in next) {
    if (Object.is(prev._value, next._value)) {
      return prev;
    }
    return { _value: next._value, _sig: prev._sig };
  }

  if ("_sig" in next) {
    if (Object.is(prev._sig, next._sig)) {
      return prev;
    }
    return { _value: prev._value, _sig: next._sig };
  }
}

export function useValue(sig) {
  const subscribe = useCallback((listen) => {
    const eff = effect(listen, sig);
    retain(eff);
    return () => {
      release(eff);
    };
  }, [sig]);

  const getSnapshot = useCallback(() => {
    return deref(sig);
  }, [sig]);

  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useTrack(handler, depSigs) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const result = useMemo(() => track((...args) => handlerRef.current(...args), ...depSigs), depSigs);

  useLifeCycle(result);

  return result;
}

export function useFocus(optical, depSig) {
  const result = useMemo(() => focus(optical, depSig), [optical, depSig]);

  useLifeCycle(result);

  return result;
}

export function usePathFocus(keys, depSig) {
  const optical = usePathOpt(keys);
  const result = useMemo(() => focus(optical, depSig), [optical, depSig]);

  useLifeCycle(result);

  return result;
}

export function useDirectRef(sig, mappings) {
  const mappingsRef = useRef(mappings);
  mappingsRef.current = mappings;

  return useCallback((dom) => {
    const eff = effect((data) => {
      const mappings = mappingsRef.current;
      const props = Object.keys(mappings);
      for (const p of props) {
        const getter = mappings[p];
        if (getter == null) {
          continue;
        }

        switch (typeof getter) {
          case "number":
          case "string":
          case "symbol":
            replaceAttr(dom, p, data[getter]);
            break;
          case "function":
            replaceAttr(dom, p, getter(data));
            break;
          default:
            if (!isOptical(getter)) {
              throw TypeError("not supported mapping");
            }
            replaceAttr(dom, p, view(getter, data));
        }
      }
    }, sig);

    retain(eff);
    return () => {
      release(eff);
    };
  }, [sig]);
}

function replaceAttr(dom, param, value) {
  switch (param) {
    case "children":
      if (value === false || value == null) {
        dom.replaceChildren();
        break;
      }
      if (Array.isArray(value)) {
        dom.replaceChildren(...value);
        break;
      }
      dom.replaceChildren(value);
      break;
    default:
      dom[param] = value;
  }
}

export function useLifeCycle(sig) {
  useEffect(() => {
    retain(sig);
    return () => {
      release(sig);
    };
  }, [sig]);
}
