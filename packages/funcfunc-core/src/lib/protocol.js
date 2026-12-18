import { forEach1, map1 } from "./sequence/array-utils";
import { car, cdr, cons, isNil, lconcat, lfindTail, listOf, lmap1, nil } from "./sequence/list";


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
      throw RangeError("lacks implementation");
    }
    this._undefImpl = { ...impl };
  }

  _setNullImpl(impl) {
    if (!this._satisfies(impl)) {
      throw RangeError("lacks implementation");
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

  derive() {
    throw TypeError("prototype base protocol not support custom derivisions");
  }
}

class _TypeKeyMap {
  _implMap = new Map();
  _ansestorMap = new Map();
  _parentsMap = new Map();
  _childrenMap = new Map();

  constructor(defaultImpl, typeKey) {
    this._defaultImpl = { ...defaultImpl };
    this.methodNames = Object.keys(this._defaultImpl);
    this._typeKey = typeKey;
  }

  getMethod(target, methodName) {
    if (target == null || typeof target !== "object") {
      throw void 0;
    }

    const { _implMap, _ansestorMap, _typeKey } = this;

    for (const type of _ansestorMap.get(target[_typeKey]) ?? listOf(target[_typeKey])) {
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

  derive(child, parents) {
    let regParents = this._parentsMap.get(child);
    if (regParents == null) {
      this._parentsMap.set(child, regParents = []);
    }
    regParents.unshift(...parents);

    for (const p of parents) {
      let regChildren = this._childrenMap.get(p);
      if (regChildren == null) {
        this._childrenMap.set(p, regChildren = []);
      }
      regChildren.push(child);
    }

    this._updateAnsestor(child);
    this._updateDescendants(child);
    return this;
  }

  _updateDescendants(parent) {
    const children = this._childrenMap.get(parent);
    if (children == null) {
      return;
    }
    forEach1((c) => this._updateAnsestor(c), children);
    forEach1((c) => this._updateDescendants(c), children);
  }

  _updateAnsestor(child) {
    const parents = this._parentsMap.get(child);
    const newAnsestors = cons(child, _merge(listOf(...map1((p) => this._ansestorMap.get(p) ?? listOf(p), parents))));
    this._ansestorMap.set(child, newAnsestors);
  }
}

function _merge(lines) {
  if (isNil(lines)) {
    return nil;
  }
  const line0 = car(lines);
  const restLines = cdr(lines);

  if (isNil(line0)) {
    return _merge(restLines);
  }

  const head = car(line0);
  const tail = cdr(line0);

  const found = lfindTail((line) => lfindTail((x) => x === head, line), lmap1(cdr, restLines));
  if (found) {
    return _merge(lconcat(restLines, listOf(line0)));
  }

  return cons(
    head,
    _merge(cons(tail, lmap1((line) => !isNil(line) && car(line) === head ? cdr(line) : line, restLines))),
  );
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

  derive(child, ...parents) {
    this._mappings.derive(child, parents);
    return this;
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
