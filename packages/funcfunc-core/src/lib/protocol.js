import { flatMap1, map1 } from "./sequence/array-utils";


export const UNDEFINED_CLASS = Symbol("marker for undefined class");
export const NULL_CLASS = Symbol("marker for null class");

class _ProtoMap {
  _implMap = new WeakMap();
  _undefImpl = {};
  _nullImpl = {};

  constructor(defaultImpl) {
    this._defaultImpl = { ...defaultImpl };
    this.methodNames = Object.keys(this._defaultImpl);
  }

  getMethod(target, methodName) {
    if (target === void 0) {
      return this._getUndefMethod(methodName);
    }

    if (target === null) {
      return this._getNullMethod(methodName);
    }

    const { _implMap } = this;

    for (let proto = Object.getPrototypeOf(target); proto !== null; proto = Object.getPrototypeOf(proto)) {
      const impl = _implMap.get(proto);
      if (impl === void 0) {
        continue;
      }
      const method = impl[methodName];
      if (method == null) {
        continue;
      }
      return method;
    }
    return this.getDefaultMethod(methodName);
  }

  _getUndefMethod(methodName) {
    return this._undefImpl[methodName] ?? this.getDefaultMethod(methodName);
  }

  _getNullMethod(methodName) {
    return this._nullImpl[methodName] ?? this.getDefaultMethod(methodName);
  }

  getDefaultMethod(methodName) {
    return this._defaultImpl[methodName] ?? void 0;
  }

  setImpl(targetClass, impl) {
    if (targetClass === UNDEFINED_CLASS) {
      this._setUndefinedImpl(impl);
    } else if (targetClass === NULL_CLASS) {
      this._setNullImpl(impl);
    } else {
      this._implMap.set(targetClass.prototype, { ...impl });
    }
    return this;
  }

  _setUndefinedImpl(impl) {
    if (!this._satisfies(impl)) {
      throw RangeError("lacks of implementation");
    }
    this._undefImpl = { ...impl };
  }

  _setNullImpl(impl) {
    if (!this._satisfies(impl)) {
      throw RangeError("lacks of implementation");
    }
    this._nullImpl = { ...impl };
  }

  deleteImpl(targetClass) {
    if (targetClass === UNDEFINED_CLASS) {
      return this._deleteUndefinedImpl();
    }

    if (targetClass === NULL_CLASS) {
      return this._deleteNullImpl();
    }

    const proto = targetClass.prototype;
    return this._implMap.delete(proto);
  }

  _deleteUndefinedImpl() {
    if (Object.keys(this._undefImpl).length === 0) {
      return false;
    }
    this._undefImpl = {};
    return true;
  }

  _deleteNullImpl() {
    if (Object.keys(this._nullImpl).length === 0) {
      return false;
    }
    this._nullImpl = {};
    return true;
  }

  satisfies(target) {
    if (target === void 0) {
      return this._satisfiesUndefined();
    }

    if (target === null) {
      return this._satisfiesNull();
    }

    for (const name of this.methodNames) {
      const method = this.getMethod(target, name);
      if (method === void 0) {
        return false;
      }
    }
    return true;
  }

  _satisfiesUndefined() {
    return this._satisfies(this._undefImpl);
  }

  _satisfiesNull() {
    return this._satisfies(this._nullImpl);
  }

  _satisfies(impl) {
    for (const name of this.methodNames) {
      const method = impl[name] ?? this.getDefaultMethod(name);
      if (method === void 0) {
        return false;
      }
    }
    return true;
  }
}

class _TypeKeyMap {
  _implMap = new Map();
  _typeTree = new Map();

  constructor(defaultImpl, typeKey) {
    this._defaultImpl = { ...defaultImpl };
    this.methodNames = Object.keys(this._defaultImpl);
    this._typeKey = typeKey;
  }

  getMethod(target, methodName) {
    if (target == null || typeof target !== "object") {
      throw void 0;
    }

    const { _implMap, _typeTree, _typeKey } = this;

    for (let types = [target[_typeKey]]; types != null; types = flatMap1((t) => _typeTree.get(t) ?? [], types)) {
      for (const type of types) {
        const impl = _implMap.get(type);
        if (impl === void 0) {
          continue;
        }
        const method = impl[methodName];
        if (method == null) {
          continue;
        }
        return method;
      }
    }
    return this.getDefaultMethod(methodName);
  }

  getDefaultMethod(methodName) {
    return this._defaultImpl[methodName] ?? void 0;
  }

  setImpl(type, impl) {
    this._implMap.set(type, { ...impl });
    return this;
  }

  deleteImpl(type) {
    return this._implMap.delete(type);
  }

  satisfies(target) {
    if (target == null || typeof target !== "object") {
      return false;
    }

    for (const name of this.methodNames) {
      const method = this.getMethod(target, name);
      if (method === void 0) {
        return false;
      }
    }
    return true;
  }
}

class Registry {
  constructor(mappings) {
    this._mappings = mappings;
  }

  register(targetType, impl) {
    this._mappings.setImpl(targetType, impl);
    return this;
  }

  delete(targetType) {
    return this._mappings.deleteImpl(targetType);
  }

  satisfies(target) {
    return this._mappings.satisfies(target);
  }
}

export function createProtocol(defaultImpl, typeKey = void 0) {
  const mappings = typeKey === void 0 ? new _ProtoMap(defaultImpl) : new _TypeKeyMap(defaultImpl, typeKey);

  const registry = new Registry(mappings);

  const methodMap = _createMethodMap(mappings);

  return [registry, methodMap];
}

function _createMethodMap(mappings) {
  return Object.fromEntries(map1((name) => [
    name,
    (target, ...args) => {
      const method = mappings.getMethod(target, name);
      if (method === void 0) {
        throw TypeError(`not implemented method: ${name}`);
      }
      return method(target, ...args);
    },
  ], mappings.methodNames));
}
