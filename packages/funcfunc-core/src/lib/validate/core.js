import { isPlainObject as isPlainObjectImpl } from "../asfunc";
import { fail, isFailed, isSuccess, nothing, reasonOf } from "../failable";
import { map1I } from "../sequence/array-utils";


export class ValidationError extends Error {
  constructor(detail, ...args) {
    super(...args);
    this.detail = detail;
  }
}

export function validate(validator, target) {
  return validator(target, { target, path: [], validator });
}

export function vall(validators) {
  return (target, detail) => {
    let tmp = target;

    for (const v of validators) {
      const res = v(tmp, detail);
      if (isFailed(res)) {
        return res;
      }
      tmp = res;
    }

    return tmp;
  };
}

export function vallSettled(validators) {
  return (target, detail) => {
    let tmp = target;
    const failures = [];

    for (const v of validators) {
      const res = v(tmp, detail);
      if (isFailed(res)) {
        failures.push(res);
        continue;
      }
      tmp = res;
    }

    switch (failures.length) {
      case 0:
        return tmp;
      case 1:
        return failures[0];
      default:
        return fail(map1I(failures, reasonOf, failures));
    }
  };
}

export function vany(validators) {
  return (target, detail) => {
    const failures = [];

    for (const v of validators) {
      const res = v(target, detail);
      if (isSuccess(res)) {
        return res;
      }
      failures.push(res);
    }

    const { length } = failures;
    switch (length) {
      case 0:
        return nothing();
      case 1:
        return failures[0];
      default: {
        return fail(map1I(failures, reasonOf, failures));
      }
    }
  };
}

export function vnot(validator) {
  return (target, detail) => {
    return isFailed(validator(target, detail)) ? target
      : fail(new ValidationError({ ...detail, validator: tmp[name] }, message));
  };
}

export function isTypeof(type) {
  const name = `isTypeof-${type}`;
  const tmp = {
    [name]: (target, detail) => {
      return typeof target === type ? target
        : fail(new ValidationError({ ...detail, validator: tmp[name] }, `expects ${type}, but got ${typeof target}`));
    },
  };
  return tmp[name];
}

export const isBoolean = isTypeof("boolean");
export const isNumber = isTypeof("number");
export const isBigint = isTypeof("bigint");
export const isString = isTypeof("string");
export const isSymbol = isTypeof("symbol");
export const isFunction = isTypeof("function");

export function isNull() {
  return (target, detail) => {
    return target === null ? target : fail(new ValidationError(detail, "expects null"));
  };
}

export function nonNull() {
  return (target, detail) => {
    return target === null ? fail(new ValidationError(detail, "expects non-null")) : target;
  };
}

export function isUndef() {
  return (target, detail) => {
    return target === void 0 ? target : fail(new ValidationError(detail, "expects undefined"));
  };
}

export function nonUndef() {
  return (target, detail) => {
    return target === void 0 ? fail(new ValidationError(detail, "expects non-undefined")) : target;
  };
}

export function isNullish() {
  return (target, detail) => {
    return target == null ? target : fail(new ValidationError(detail, "expects null or undefined"));
  };
}

export function nonNullish() {
  return (target, detail) => {
    return target == null ? fail(new ValidationError(detail, "expects non-null nor non-undefined")) : target;
  };
}

export function isObject() {
  return (target, detail) => {
    return target != null && typeof target === "object" ? target : fail(new ValidationError(detail, "expects object"));
  };
}

export function isPlainObject() {
  return (target, detail) => {
    return isPlainObjectImpl(target) ? target : fail(new ValidationError(detail, "expects plain object"));
  };
}

export function isArray() {
  return (target, detail) => {
    return Array.isArray(target) ? target : fail(new ValidationError(detail, "expects array"));
  };
}

export function objectOf({ req = {}, opt = {} } = {}) {
  const reqKeys = Object.keys(req);
  const optKeys = Object.keys(opt);

  const validator = (target, detail) => {
    const reasons = [];

    for (const k of reqKeys) {
      const detailK = { ...detail, path: [...detail.path, k], validator };

      if (!Object.hasOwn(target, k)) {
        reasons.push(fail(new ValidationError(detailK, `expects property: ${k}`)));
        continue;
      }

      const value = target[k];
      const res = req[k](value, detailK);
      if (isFailed(res)) {
        reasons.push(reasonOf(res));
      }
    }

    for (const k of optKeys) {
      if (!Object.hasOwn(target, k)) {
        continue;
      }

      const detailK = { ...detail, path: [...detail.path, k], validator };
      const value = target[k];
      const res = opt[k](value, detailK);
      if (isFailed(res)) {
        reasons.push(reasonOf(res));
      }
    }

    return reasons.length === 0 ? target : fail(reasons);
  };

  return validator;
}
