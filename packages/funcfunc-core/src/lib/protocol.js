class _ProtoMap {
  _implMap = new WeakMap();

  _hasDefaultImpl = false;
  _defaultImpl = void 0;

  _hasUndefImpl = false;
  _undefImpl = void 0;

  _hasNullImpl = false;
  _nullImpl = void 0;

  has(targetClass) {
    switch (targetClass) {
      case void 0:
        return this._hasUndefImpl;
      case null:
        return this._hasNullImpl;
      default:
        for (let proto = targetClass.prototype; proto !== null; proto = Object.getPrototypeOf(proto)) {
          if (this._implMap.has(proto)) {
            return true;
          }
        }
        return false;
    }
  }

  get(targetClass) {
    switch (targetClass) {
      case void 0:
        return this._undefImpl;
      case null:
        return this._nullImpl;
      default: {
        const { _implMap } = this;
        for (let proto = targetClass.prototype; proto !== null; proto = Object.getPrototypeOf(proto)) {
          if (_implMap.has(proto)) {
            return _implMap.get(proto);
          }
        }
        return this._defaultImpl;
      }
    }
  }

  set(targetClass, impl) {
    switch (targetClass) {
      case void 0:
        this._hasUndefImpl = true;
        this._undefImpl = impl;
        return this;
      case null:
        this._hasNullImpl = true;
        this._nullImpl = impl;
        return this;
      default:
        this._implMap.set(targetClass.prototype, impl);
        return this;
    }
  }

  delete(targetClass) {
    switch (targetClass) {
      case void 0:
        if (!this._hasUndefImpl) {
          return false;
        }
        this._hasUndefImpl = false;
        this._undefImpl = void 0;
        return true;
      case null:
        if (!this._hasNullImpl) {
          return false;
        }
        this._hasNullImpl = false;
        this._nullImpl = void 0;
        return true;
      default: {
        return this._implMap.delete(targetClass.prototype);
      }
    }
  }
}

class _Registry {
  constructor(mappings) {
    this._mappings = mappings;
  }

  register(targetClass, impl) {
    this._mappings.set(targetClass, impl);
    return this;
  }

  delete(targetClass) {
    return this._mappings.delete(targetClass);
  }
}

class _MethodMap {
  constructor(mappings) {
    this._mappings = mappings;
  }

  get [methodName]() {
    const mappings = this._mappings;
    return (target, ...args) => {
    };
  }
}

export function createProtocol() {
  const mappings = new _ProtoMap();

  const registry = new _Registry(mappings);

  return [registry];
}
