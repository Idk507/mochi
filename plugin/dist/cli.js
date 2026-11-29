#!/usr/bin/env node
"use strict";
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/cli/client.ts
var import_node_http = require("node:http");

// node_modules/zod/v4/core/util.js
var util_exports = {};
__export(util_exports, {
  BIGINT_FORMAT_RANGES: () => BIGINT_FORMAT_RANGES,
  CONSTANT_CATCH: () => CONSTANT_CATCH,
  Class: () => Class,
  NUMBER_FORMAT_RANGES: () => NUMBER_FORMAT_RANGES,
  aborted: () => aborted,
  allowsEval: () => allowsEval,
  assert: () => assert,
  assertEqual: () => assertEqual,
  assertIs: () => assertIs,
  assertNever: () => assertNever,
  assertNotEqual: () => assertNotEqual,
  assignProp: () => assignProp,
  attachSchema: () => attachSchema,
  base64ToUint8Array: () => base64ToUint8Array,
  base64urlToUint8Array: () => base64urlToUint8Array,
  cached: () => cached,
  captureStackTrace: () => captureStackTrace,
  cleanEnum: () => cleanEnum,
  cleanRegex: () => cleanRegex,
  clone: () => clone,
  cloneDef: () => cloneDef,
  codePointLength: () => codePointLength,
  constantCatch: () => constantCatch,
  createTransparentProxy: () => createTransparentProxy,
  defineLazy: () => defineLazy,
  defineLazyInternal: () => defineLazyInternal,
  derived: () => derived,
  esc: () => esc,
  escapeRegex: () => escapeRegex,
  explicitlyAborted: () => explicitlyAborted,
  extend: () => extend,
  finalizeIssue: () => finalizeIssue,
  floatSafeRemainder: () => floatSafeRemainder,
  getElementAtPath: () => getElementAtPath,
  getEnumValues: () => getEnumValues,
  getLengthableOrigin: () => getLengthableOrigin,
  getParsedType: () => getParsedType,
  getSizableOrigin: () => getSizableOrigin,
  hexToUint8Array: () => hexToUint8Array,
  hide: () => hide,
  installLazyProp: () => installLazyProp,
  isObject: () => isObject,
  isPlainObject: () => isPlainObject,
  issue: () => issue,
  joinValues: () => joinValues,
  jsonStringifyReplacer: () => jsonStringifyReplacer,
  members: () => members,
  merge: () => merge,
  mergeDefs: () => mergeDefs,
  normalizeParams: () => normalizeParams,
  nullish: () => nullish,
  numKeys: () => numKeys,
  objectClone: () => objectClone,
  omit: () => omit,
  optionalKeys: () => optionalKeys,
  own: () => own,
  parsedType: () => parsedType,
  partial: () => partial,
  pick: () => pick,
  prefixIssues: () => prefixIssues,
  primitiveTypes: () => primitiveTypes,
  promiseAllObject: () => promiseAllObject,
  propertyKeyTypes: () => propertyKeyTypes,
  randomString: () => randomString,
  rawShape: () => rawShape,
  required: () => required,
  safeExtend: () => safeExtend,
  shallowClone: () => shallowClone,
  sizeCaps: () => sizeCaps,
  slugify: () => slugify,
  stringifyPrimitive: () => stringifyPrimitive,
  toZod: () => toZod,
  uint8ArrayToBase64: () => uint8ArrayToBase64,
  uint8ArrayToBase64url: () => uint8ArrayToBase64url,
  uint8ArrayToHex: () => uint8ArrayToHex,
  unwrapMessage: () => unwrapMessage
});
function assertEqual(val) {
  return val;
}
function assertNotEqual(val) {
  return val;
}
function toZod() {
  return (schema) => schema;
}
function assertIs(_arg) {
}
function assertNever(_x) {
  throw new Error("Unexpected value in exhaustive check");
}
function assert(_) {
}
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function joinValues(array2, separator = "|") {
  return array2.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
var Cached = class {
  constructor(getter) {
    this._getter = getter;
    this._value = void 0;
  }
  get value() {
    const getter = this._getter;
    if (getter !== void 0) {
      this._value = getter();
      this._getter = void 0;
    }
    return this._value;
  }
};
function cached(getter) {
  return new Cached(getter);
}
function nullish(input) {
  return input === null || input === void 0;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
  const ratio = val / step;
  const roundedRatio = Math.round(ratio);
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
  if (Math.abs(ratio - roundedRatio) < tolerance)
    return 0;
  return ratio - roundedRatio;
}
var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
function defineLazy(object2, key, getter) {
  let value = void 0;
  Object.defineProperty(object2, key, {
    get() {
      if (value === EVALUATING) {
        return void 0;
      }
      if (value === void 0) {
        value = EVALUATING;
        value = getter();
      }
      return value;
    },
    set(v) {
      Object.defineProperty(object2, key, {
        value: v
        // configurable: true,
      });
    },
    configurable: true
  });
}
function objectClone(obj) {
  return Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj));
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function rawShape(def) {
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
  return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
  Object.defineProperty(target, key, {
    get() {
      const value = getter();
      assignProp(this, key, value);
      return value;
    },
    enumerable: true,
    configurable: true
  });
}
function putProp(target, key, value) {
  if (key in target)
    assignProp(target, key, value);
  else
    target[key] = value;
}
function mirrorShape(target, source, keys, wrap) {
  const raw = sourceShape(source);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc.enumerable)
      continue;
    if (desc.get) {
      deferProp(target, key, () => {
        const value = source._zod.def.shape[key];
        return wrap ? wrap(value, key) : value;
      });
    } else
      putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
  }
}
function mirrorProps(target, source) {
  for (const key of Reflect.ownKeys(source)) {
    const desc = Object.getOwnPropertyDescriptor(source, key);
    if (!desc.enumerable)
      continue;
    if (desc.get)
      deferProp(target, key, () => source[key]);
    else
      putProp(target, key, desc.value);
  }
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
function cloneDef(schema) {
  return mergeDefs(schema._zod.def);
}
function getElementAtPath(obj, path) {
  if (!path)
    return obj;
  return path.reduce((acc, key) => acc?.[key], obj);
}
function promiseAllObject(promisesObj) {
  const keys = Object.keys(promisesObj);
  const promises = keys.map((key) => promisesObj[key]);
  return Promise.all(promises).then((results) => {
    const resolvedObj = {};
    for (let i = 0; i < keys.length; i++) {
      resolvedObj[keys[i]] = results[i];
    }
    return resolvedObj;
  });
}
function randomString(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let str2 = "";
  for (let i = 0; i < length; i++) {
    str2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return str2;
}
function esc(str2) {
  return JSON.stringify(str2);
}
function slugify(input) {
  return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__ */ cached(() => {
  if (globalConfig.jitless) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
    return false;
  }
  try {
    const F = Function;
    new F("");
    return true;
  } catch (_) {
    return false;
  }
});
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === void 0)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
function numKeys(data) {
  let keyCount = 0;
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      keyCount++;
    }
  }
  return keyCount;
}
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return "undefined";
    case "string":
      return "string";
    case "number":
      return Number.isNaN(data) ? "nan" : "number";
    case "boolean":
      return "boolean";
    case "function":
      return "function";
    case "bigint":
      return "bigint";
    case "symbol":
      return "symbol";
    case "object":
      if (Array.isArray(data)) {
        return "array";
      }
      if (data === null) {
        return "null";
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return "promise";
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return "map";
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return "set";
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return "date";
      }
      if (typeof File !== "undefined" && data instanceof File) {
        return "file";
      }
      return "object";
    default:
      throw new Error(`Unknown data type: ${t}`);
  }
};
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
var primitiveTypes = /* @__PURE__ */ new Set([
  "string",
  "number",
  "bigint",
  "boolean",
  "symbol",
  "undefined"
]);
function escapeRegex(str2) {
  return str2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== void 0) {
    if (params?.error !== void 0)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function createTransparentProxy(getter) {
  let target;
  return new Proxy({}, {
    get(_, prop, receiver) {
      target ?? (target = getter());
      return Reflect.get(target, prop, receiver);
    },
    set(_, prop, value, receiver) {
      target ?? (target = getter());
      return Reflect.set(target, prop, value, receiver);
    },
    has(_, prop) {
      target ?? (target = getter());
      return Reflect.has(target, prop);
    },
    deleteProperty(_, prop) {
      target ?? (target = getter());
      return Reflect.deleteProperty(target, prop);
    },
    ownKeys(_) {
      target ?? (target = getter());
      return Reflect.ownKeys(target);
    },
    getOwnPropertyDescriptor(_, prop) {
      target ?? (target = getter());
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
    defineProperty(_, prop, descriptor) {
      target ?? (target = getter());
      return Reflect.defineProperty(target, prop, descriptor);
    }
  });
}
function stringifyPrimitive(value) {
  if (typeof value === "bigint")
    return value.toString() + "n";
  if (typeof value === "string")
    return `"${value}"`;
  return `${value}`;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
var BIGINT_FORMAT_RANGES = {
  int64: [/* @__PURE__ */ BigInt("-9223372036854775808"), /* @__PURE__ */ BigInt("9223372036854775807")],
  uint64: [/* @__PURE__ */ BigInt(0), /* @__PURE__ */ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".pick() cannot be used on object schemas containing refinements");
  }
  const newShape = {};
  mirrorShape(newShape, schema, maskedKeys(schema, mask));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function maskedKeys(schema, mask) {
  const raw = sourceShape(schema);
  const keys = [];
  for (const key of Reflect.ownKeys(mask)) {
    if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) {
      throw new Error(`Unrecognized key: "${String(key)}"`);
    }
    if (mask[key])
      keys.push(key);
  }
  return keys;
}
function omit(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".omit() cannot be used on object schemas containing refinements");
  }
  const omitted = new Set(maskedKeys(schema, mask));
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = sourceShape(schema);
    for (const key of Reflect.ownKeys(shape)) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
  mirrorProps(newShape, shape);
  return newShape;
}
function safeExtend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to safeExtend: expected a plain object");
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
  if (!b?._zod?.def) {
    throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
  }
  if (a._zod.def.checks?.length) {
    throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
  }
  const newShape = {};
  mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
  mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
  const def = mergeDefs(a._zod.def, {
    shape: newShape,
    get catchall() {
      return b._zod.def.catchall;
    },
    checks: b._zod.def.checks ?? []
  });
  return clone(a, def);
}
function partial(Class2, schema, mask, name = "partial") {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
  }
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class2 && ((value, key) => selected && !selected.has(key) ? value : new Class2({ type: "optional", innerType: value })));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape, checks: [] }));
}
function required(Class2, schema, mask) {
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => (
    // overwrite with non-optional
    selected && !selected.has(key) ? value : new Class2({ type: "nonoptional", innerType: value })
  ));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a2;
    (_a2 = iss).path ?? (_a2.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a2;
  for (let i = start; i < issues.length; i++) {
    (_a2 = issues[i]).schema ?? (_a2.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config2) {
  var _a2;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a2 = iss).schema ?? (_a2.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
function getSizableOrigin(input) {
  if (input instanceof Set)
    return "set";
  if (input instanceof Map)
    return "map";
  if (input instanceof File)
    return "file";
  return "unknown";
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str2) {
  const units = str2.length;
  if (!highSurrogate.test(str2))
    return units;
  let count2 = units;
  for (let i = 0; i < units - 1; i++) {
    if ((str2.charCodeAt(i) & 64512) === 55296 && (str2.charCodeAt(i + 1) & 64512) === 56320) {
      count2--;
      i++;
    }
  }
  return count2;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function parsedType(data) {
  const t = typeof data;
  switch (t) {
    case "number": {
      return Number.isNaN(data) ? "nan" : "number";
    }
    case "object": {
      if (data === null) {
        return "null";
      }
      if (Array.isArray(data)) {
        return "array";
      }
      const obj = data;
      if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
        return obj.constructor.name;
      }
    }
  }
  return t;
}
function issue(...args) {
  const [iss, input, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input,
      inst
    };
  }
  return { ...iss };
}
function cleanEnum(obj) {
  return Object.entries(obj).filter(([k, _]) => {
    return Number.isNaN(Number.parseInt(k, 10));
  }).map((el) => el[1]);
}
function base64ToUint8Array(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
function uint8ArrayToBase64(bytes) {
  let binaryString = "";
  for (let i = 0; i < bytes.length; i++) {
    binaryString += String.fromCharCode(bytes[i]);
  }
  return btoa(binaryString);
}
function base64urlToUint8Array(base64url) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - base64.length % 4) % 4);
  return base64ToUint8Array(base64 + padding);
}
function uint8ArrayToBase64url(bytes) {
  return uint8ArrayToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
function hexToUint8Array(hex) {
  const cleanHex = hex.replace(/^0x/, "");
  if (cleanHex.length % 2 !== 0) {
    throw new Error("Invalid hex string length");
  }
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(cleanHex.slice(i, i + 2), 16);
  }
  return bytes;
}
function uint8ArrayToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var Class = class {
  constructor(..._args) {
  }
};
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
// @__NO_SIDE_EFFECTS__
function derived(computes, table) {
  for (const key in computes) {
    const compute = computes[key];
    Object.defineProperty(table, key, {
      configurable: true,
      enumerable: true,
      get() {
        return own(this, key, compute(this));
      },
      set(value) {
        own(this, key, value);
      }
    });
  }
  return table;
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return void 0;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = void 0;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make2, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: void 0 };
      Object.defineProperty(this, key, desc);
      desc.value = make2(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}
var CONSTANT_CATCH = "~constantCatch";
function constantCatch(value) {
  const fn = () => value;
  fn[CONSTANT_CATCH] = true;
  return fn;
}

// node_modules/zod/v4/core/core.js
var _a;
var _zodDesc = { value: void 0, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition();
      }
      try {
        return new Definition();
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition();
}
// @__NO_SIDE_EFFECTS__
function $constructor(name, initializer2, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = /* @__PURE__ */ new Set();
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = void 0;
      }
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer2(inst, def);
    if (initialized) {
      const own2 = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own2;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own2;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto2 = _.prototype;
    for (const k in proto2) {
      if (!Object.prototype.hasOwnProperty.call(proto2, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto2[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;
  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = void 0;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}

// node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: void 0, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = void 0;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
  Parent: Error
});

// node_modules/zod/v4/core/parse.js
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result2 = schema._zod.run({ value, issues: [] }, ctx);
    if (result2 instanceof Promise) {
      throw new $ZodAsyncError();
    }
    if (result2.issues.length) {
      const e = new (_params?.Err ?? _Err)(result2.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result2.value;
  };
  return fn;
};
var parse = /* @__PURE__ */ _parse($ZodRealError);
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result2 = schema._zod.run({ value, issues: [] }, ctx);
    if (result2 instanceof Promise)
      result2 = await result2;
    if (result2.issues.length) {
      const e = new (params?.Err ?? _Err)(result2.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result2.value;
  };
  return fn;
};
var parseAsync = /* @__PURE__ */ _parseAsync($ZodRealError);
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result2 = schema._zod.run({ value, issues: [] }, ctx);
  if (result2 instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result2.issues.length ? failure(_Err, result2.issues, ctx) : { success: true, data: result2.value };
};
var safeParse = /* @__PURE__ */ _safeParse($ZodRealError);
function failure(Err, issues, ctx) {
  let error;
  return {
    success: false,
    get error() {
      if (!error) {
        error = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = void 0;
        ctx = void 0;
      }
      return error;
    },
    set error(e) {
      error = e;
      issues = void 0;
      ctx = void 0;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result2 = schema._zod.run({ value, issues: [] }, ctx);
  if (result2 instanceof Promise)
    result2 = await result2;
  return result2.issues.length ? failure(_Err, result2.issues, ctx) : { success: true, data: result2.value };
};
var safeParseAsync = /* @__PURE__ */ _safeParseAsync($ZodRealError);

// node_modules/zod/v4/core/regexes.js
var anyString = /^[\s\S]{0,}$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;

// node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a2;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a2 = inst._zod).onattach ?? (_a2.onattach = []);
});
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a2, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a2 = inst._zod).check ?? (_a2.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {
    });
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});

// node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a2;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a2 = inst._zod).deferred ?? (_a2.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks2, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks2) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError();
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary2) => {
            return handleCanaryResult(canary2, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result2 = inst._zod.parse(payload, ctx);
      if (result2 instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return result2.then((result3) => runChecks(result3, checks, ctx));
      }
      return runChecks(result2, checks, ctx);
    };
  }
}, {
  // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {
      }
      return validateAsync(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_2) {
      }
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    payload.issues.push({
      expected: "never",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse2 = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse2(payload, ctx);
  };
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result2, final, index) {
  if (result2.issues.length) {
    final.issues.push(...prefixIssues(index, result2.issues));
  }
  final.value[index] = result2.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0; i < input.length; i++) {
      const item = input[i];
      const result2 = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result2 instanceof Promise) {
        proms.push(result2.then((result3) => handleArrayResult(result3, payload, i)));
      } else {
        handleArrayResult(result2, payload, i);
        if (abortEarly && result2.issues.length !== 0 && aborted(result2))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result2, final, key, input, optin, optout) {
  const isPresent = key in input;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result2.issues.length) {
    if (optin !== void 0 && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result2.issues));
  }
  if (!isPresent && optin === void 0) {
    if (!result2.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: void 0,
        path: [key]
      });
    }
    return;
  }
  if (result2.value === void 0) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = void 0;
    }
  } else {
    final.value[key] = result2.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst,
      // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, /* @__PURE__ */ new Set());
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== void 0)
          propValues[key].add(void 0);
      }
    }
    return propValues;
  });
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result2 of results) {
    if (result2.issues.length === 0) {
      final.value = result2.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result2) => result2.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
  defineLazyInternal(inst, "values", (zod) => {
    if (zod.def.options.every((o) => o._zod.values)) {
      return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    if (zod.def.options.every((o) => o._zod.pattern)) {
      const patterns = zod.def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return void 0;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result2 = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result2 instanceof Promise) {
        results.push(result2);
        async = true;
      } else {
        if (result2.issues.length === 0)
          return result2;
        results.push(result2);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results2) => {
      return handleUnionResults(results2, payload, inst, ctx);
    });
  };
});
var $ZodRecord = /* @__PURE__ */ $constructor("$ZodRecord", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!isPlainObject(input)) {
      payload.issues.push({
        expected: "record",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    const proms = [];
    const values = def.keyType._zod.values;
    if (values && !def.partial) {
      payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
      const recordKeys = /* @__PURE__ */ new Set();
      for (const key of values) {
        if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
          recordKeys.add(typeof key === "number" ? key.toString() : key);
          if (key === "__proto__")
            continue;
          const keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
          if (keyResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (keyResult.issues.length) {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
            continue;
          }
          const outKey = keyResult.value;
          if (outKey === "__proto__")
            continue;
          const result2 = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
          if (result2 instanceof Promise) {
            proms.push(result2.then((result3) => {
              if (result3.issues.length) {
                payload.issues.push(...prefixIssues(key, result3.issues));
              }
              payload.value[outKey] = result3.value;
            }));
          } else {
            if (result2.issues.length) {
              payload.issues.push(...prefixIssues(key, result2.issues));
            }
            payload.value[outKey] = result2.value;
          }
        }
      }
      let unrecognized;
      for (const key in input) {
        if (!recordKeys.has(key)) {
          if (def.mode === "loose") {
            if (key === "__proto__")
              continue;
            payload.value[key] = input[key];
          } else {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          }
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    } else {
      payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
      let unrecognized;
      for (const key of Reflect.ownKeys(input)) {
        if (key === "__proto__")
          continue;
        if (!Object.prototype.propertyIsEnumerable.call(input, key))
          continue;
        let keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
        if (keyResult instanceof Promise) {
          throw new Error("Async schemas not supported in object keys currently");
        }
        const checkNumericKey = typeof key === "string" && number.test(key) && keyResult.issues.length;
        if (checkNumericKey) {
          const retryResult = def.keyType._zod.run({ value: Number(key), issues: [] }, ctx);
          if (retryResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (retryResult.issues.length === 0) {
            keyResult = retryResult;
          }
        }
        if (keyResult.issues.length) {
          if (def.mode === "loose") {
            payload.value[key] = input[key];
          } else if (values) {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          } else {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
          }
          continue;
        }
        const outKey = keyResult.value;
        if (outKey === "__proto__")
          continue;
        const result2 = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
        if (result2 instanceof Promise) {
          proms.push(result2.then((result3) => {
            if (result3.issues.length) {
              payload.issues.push(...prefixIssues(key, result3.issues));
            }
            payload.value[outKey] = result3.value;
          }));
        } else {
          if (result2.issues.length) {
            payload.issues.push(...prefixIssues(key, result2.issues));
          }
          payload.value[outKey] = result2.value;
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
});
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  defineLazyInternal(inst, "pattern", (zod) => {
    const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
    return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (valuesSet.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const values = new Set(def.values);
  inst._zod.values = values;
  defineLazyInternal(inst, "pattern", (zod) => {
    const vals = zod.def.values;
    return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (values.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input,
      inst
    });
    return payload;
  };
});
function handleOptionalResult(payload, result2) {
  payload.value = result2.issues.length ? void 0 : result2.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === void 0) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result2 = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result2 instanceof Promise)
        return result2.then((result3) => handleOptionalResult(payload, result3));
      return handleOptionalResult(payload, result2);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
function handleCatchResult(payload, result2, def, ctx) {
  if (!result2.issues.length) {
    payload.value = result2.value;
    if (result2.memo)
      payload.memo = true;
    return payload;
  }
  payload.value = def.catchValue({
    ...result2,
    value: payload.value,
    error: {
      issues: result2.issues.map((iss) => finalizeIssue(iss, ctx, config()))
    },
    input: payload.value
  });
  return payload;
}
var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result2 = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
    if (result2 instanceof Promise) {
      return result2.then((result3) => handleCatchResult(payload, result3, def, ctx));
    }
    return handleCatchResult(payload, result2, def, ctx);
  };
});

// node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class2, params) {
  return new Class2(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _number(Class2, params) {
  return new Class2(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class2, params) {
  return new Class2({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class2) {
  return new Class2({
    type: "unknown"
  });
}
// @__NO_SIDE_EFFECTS__
function _never(Class2, params) {
  return new Class2({
    type: "never",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}

// node_modules/zod/v4/mini/schemas.js
var ZodMiniType = /* @__PURE__ */ $constructor("ZodMiniType", (inst, def) => {
  if (!inst._zod)
    throw new Error("Uninitialized schema in ZodMiniType.");
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
}, {
  // `with` is an alias for `check`: the same function object, not a wrapper.
  get with() {
    return this.check;
  },
  set with(value) {
    own(this, "with", value);
  },
  parse(data, params) {
    return parse(this, data, params, { callee: this.parse });
  },
  parseAsync(data, params) {
    return parseAsync(this, data, params, { callee: this.parseAsync });
  },
  safeParse(data, params) {
    return safeParse(this, data, params);
  },
  safeParseAsync(data, params) {
    return safeParseAsync(this, data, params);
  },
  check(...checks) {
    const def = this.def;
    return this.clone({
      ...def,
      checks: [
        ...def.checks ?? [],
        ...checks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }, { parent: true });
  },
  clone(_def, params) {
    return clone(this, _def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta2) {
    reg.add(this, meta2);
    return this;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  }
});
var ZodMiniString = /* @__PURE__ */ $constructor("ZodMiniString", (inst, def) => {
  $ZodString.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function string2(params) {
  return _string(ZodMiniString, params);
}
var ZodMiniNumber = /* @__PURE__ */ $constructor("ZodMiniNumber", (inst, def) => {
  $ZodNumber.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function number2(params) {
  return _number(ZodMiniNumber, params);
}
var ZodMiniNumberFormat = /* @__PURE__ */ $constructor("ZodMiniNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodMiniNumber.init(inst, def);
});
function int(params) {
  return _int(ZodMiniNumberFormat, params);
}
var ZodMiniBoolean = /* @__PURE__ */ $constructor("ZodMiniBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function boolean2(params) {
  return _boolean(ZodMiniBoolean, params);
}
var ZodMiniUnknown = /* @__PURE__ */ $constructor("ZodMiniUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function unknown() {
  return _unknown(ZodMiniUnknown);
}
var ZodMiniNever = /* @__PURE__ */ $constructor("ZodMiniNever", (inst, def) => {
  $ZodNever.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function never(params) {
  return _never(ZodMiniNever, params);
}
var ZodMiniArray = /* @__PURE__ */ $constructor("ZodMiniArray", (inst, def) => {
  $ZodArray.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function array(element, params) {
  return new ZodMiniArray({
    type: "array",
    element,
    ...normalizeParams(params)
  });
}
var ZodMiniObject = /* @__PURE__ */ $constructor("ZodMiniObject", (inst, def) => {
  $ZodObject.init(inst, def);
  ZodMiniType.init(inst, def);
  installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
});
// @__NO_SIDE_EFFECTS__
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...normalizeParams(params)
  };
  return new ZodMiniObject(def);
}
// @__NO_SIDE_EFFECTS__
function strictObject(shape, params) {
  return new ZodMiniObject({
    type: "object",
    shape,
    catchall: /* @__PURE__ */ never(),
    ...normalizeParams(params)
  });
}
var ZodMiniUnion = /* @__PURE__ */ $constructor("ZodMiniUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function union(options, params) {
  return new ZodMiniUnion({
    type: "union",
    options,
    ...normalizeParams(params)
  });
}
var ZodMiniRecord = /* @__PURE__ */ $constructor("ZodMiniRecord", (inst, def) => {
  $ZodRecord.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function record(keyType, valueType, params) {
  if (!valueType || !valueType._zod) {
    return new ZodMiniRecord({
      type: "record",
      keyType: /* @__PURE__ */ string2(),
      valueType: keyType,
      ...normalizeParams(valueType)
    });
  }
  return new ZodMiniRecord({
    type: "record",
    keyType,
    valueType,
    ...normalizeParams(params)
  });
}
var ZodMiniEnum = /* @__PURE__ */ $constructor("ZodMiniEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodMiniType.init(inst, def);
  inst.options = [...inst._zod.values];
});
// @__NO_SIDE_EFFECTS__
function _enum(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodMiniEnum({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
var ZodMiniLiteral = /* @__PURE__ */ $constructor("ZodMiniLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function literal(value, params) {
  return new ZodMiniLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
var ZodMiniOptional = /* @__PURE__ */ $constructor("ZodMiniOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function optional(innerType) {
  return new ZodMiniOptional({
    type: "optional",
    innerType
  });
}
var ZodMiniNullable = /* @__PURE__ */ $constructor("ZodMiniNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function nullable(innerType) {
  return new ZodMiniNullable({
    type: "nullable",
    innerType
  });
}
var ZodMiniCatch = /* @__PURE__ */ $constructor("ZodMiniCatch", (inst, def) => {
  $ZodCatch.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function _catch(innerType, catchValue) {
  return new ZodMiniCatch({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : util_exports.constantCatch(catchValue)
  });
}

// src/core/config.ts
var SECOND = 1e3;
var MINUTE = 60 * SECOND;
var HOUR = 60 * MINUTE;
var NET = {
  host: "127.0.0.1",
  defaultPort: 47821,
  portFallbacks: 10,
  maxBodyBytes: 8 * 1024
};
var HOOK = {
  // Hard deadlines from process start (D11). Claude Code waits only for `SessionEnd`, so that
  // one must be quick. Background hooks get longer, or a busy machine loses events.
  waitedFor: { deadlineMs: 150, postTimeoutMs: 60 },
  background: { deadlineMs: 2 * SECOND, postTimeoutMs: 1500 },
  maxStdinBytes: 8 * 1024 * 1024
};
var ACTIVITY = {
  errorShowMs: 8 * SECOND,
  doneToIdleMs: 2 * MINUTE,
  thinkingStaleMs: 10 * MINUTE,
  workingStaleMs: 15 * MINUTE,
  waitingStaleMs: 60 * MINUTE,
  sessionDropMs: 2 * HOUR,
  endedRemoveMs: 30 * SECOND,
  /** After this long, the wave softens to a calm waiting pose. */
  waitingCalmMs: 30 * SECOND,
  /** A tool running this long earns one check-in. */
  longTaskMs: 90 * SECOND
};
var MOOD = {
  valenceHalfLifeMs: 4 * MINUTE,
  energyHalfLifeMs: 2 * MINUTE,
  sleepAfterIdleMs: 15 * MINUTE,
  sleepyEnergy: 0.15,
  sleepEnergyBaseline: 0.1,
  worriedValence: -0.4,
  sadWindowMs: 10 * MINUTE,
  sadFailCount: 3
};
var PULSE_MS = {
  startled: 1 * SECOND,
  happy: 3 * SECOND,
  loved: 3 * SECOND,
  relieved: 4 * SECOND,
  excited: 4 * SECOND,
  proud: 5 * SECOND,
  worried: 6 * SECOND,
  sad: 6 * SECOND
};
var SPEECH = {
  cooldownMs: 20 * SECOND,
  cooldownQuietPetMs: 40 * SECOND,
  cooldownChattyPetMs: 12 * SECOND,
  recentLines: 10,
  bubbleMinMs: 4 * SECOND,
  bubbleMaxMs: 6 * SECOND,
  /** "Needs you" bubbles stay this long. */
  alertMs: 30 * SECOND
};
var WELLBEING = {
  lateNightStartMinutes: 30,
  lateNightEndMinutes: 5 * 60,
  longSessionMs: 2 * HOUR
};
var UI = {
  tickMs: 1e3,
  blinkMinMs: 3 * SECOND,
  blinkMaxMs: 7 * SECOND,
  windowWidth: 360,
  windowHeight: 480,
  /** Gap between the pet and its window corner; matches renderer/styles/overlay.css. */
  petInsetX: 8,
  petInsetY: 4,
  saveDebounceMs: 2 * SECOND
};
var LOG = { maxBytes: 1024 * 1024, files: 3 };

// src/hook/files.ts
var import_node_fs = require("node:fs");

// src/core/protocol.ts
var daemonInfoSchema = object({
  port: int().check(_gte(1), _lte(65535)),
  token: string2().check(_regex(/^[a-f0-9]{64}$/)),
  pid: int(),
  version: string2()
});
var launchInfoSchema = object({
  command: string2().check(_minLength(1)),
  args: array(string2()),
  autoStart: boolean2()
});
var COMMANDS = [
  "wake",
  "tuck",
  "toggle",
  "switch",
  "quiet",
  "focus",
  "set",
  "timer",
  "chat",
  "stop"
];
var commandSchema = strictObject({
  cmd: _enum(COMMANDS),
  arg: optional(string2().check(_maxLength(128)))
});

// src/hook/files.ts
function readJson(file) {
  try {
    return JSON.parse((0, import_node_fs.readFileSync)(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
}
function readDaemonInfo(file) {
  const parsed = daemonInfoSchema.safeParse(readJson(file));
  return parsed.success ? parsed.data : null;
}
function readLaunchInfo(file) {
  const parsed = launchInfoSchema.safeParse(readJson(file));
  return parsed.success ? parsed.data : null;
}

// src/shared/paths.ts
var import_node_os = require("node:os");
var import_node_path = require("node:path");
function dataDir(env = process.env) {
  const custom = env["MOCHI_HOME"];
  return custom ? (0, import_node_path.resolve)(custom) : (0, import_node_path.join)((0, import_node_os.homedir)(), ".mochi");
}
function dataPaths(env = process.env) {
  const root = dataDir(env);
  return {
    root,
    daemon: (0, import_node_path.join)(root, "daemon.json"),
    launch: (0, import_node_path.join)(root, "launch.json"),
    state: (0, import_node_path.join)(root, "state.json"),
    pets: (0, import_node_path.join)(root, "pets"),
    logs: (0, import_node_path.join)(root, "logs"),
    log: (0, import_node_path.join)(root, "logs", "mochi.log")
  };
}

// src/cli/client.ts
var REQUEST_TIMEOUT_MS = 5e3;
var DaemonError = class extends Error {
  constructor(reason, message) {
    super(message);
    this.reason = reason;
    this.name = "DaemonError";
  }
  reason;
};
var offline = () => new DaemonError("offline", 'Mochi is not running. Start it with "mochi start".');
var garbled = () => new DaemonError("bad-response", "Mochi answered with something unexpected. Restart the app.");
var statusSchema = object({
  version: string2(),
  visible: boolean2(),
  quiet: boolean2(),
  focus: boolean2(),
  petId: string2(),
  pets: array(object({ id: string2(), name: string2(), builtIn: boolean2() })),
  emotion: string2(),
  bond: object({ value: number2(), levelName: string2() }),
  streakDays: number2(),
  sessions: array(
    object({
      sessionId: string2(),
      project: string2(),
      activity: string2(),
      tool: nullable(string2())
    })
  )
});
var responseSchema = object({ ok: boolean2(), message: string2() });
function call(info, path, body, timeoutMs) {
  return new Promise((resolve3, reject) => {
    const payload = body === void 0 ? void 0 : JSON.stringify(body);
    const outgoing = (0, import_node_http.request)({
      host: NET.host,
      port: info.port,
      path,
      method: payload === void 0 ? "GET" : "POST",
      agent: false,
      headers: {
        authorization: `Bearer ${info.token}`,
        ...payload === void 0 ? {} : { "content-type": "application/json", "content-length": Buffer.byteLength(payload) }
      }
    });
    const fail2 = () => {
      clearTimeout(timer);
      outgoing.destroy();
      reject(offline());
    };
    const timer = setTimeout(fail2, timeoutMs);
    outgoing.on("error", fail2);
    outgoing.on("response", (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("error", fail2);
      response.on("end", () => {
        clearTimeout(timer);
        const text2 = Buffer.concat(chunks).toString("utf8");
        resolve3({ status: response.statusCode ?? 0, body: text2, port: info.port });
      });
    });
    outgoing.end(payload);
  });
}
async function exchange(env, path, body, timeoutMs) {
  const info = readDaemonInfo(dataPaths(env).daemon);
  if (!info) throw offline();
  const reply = await call(info, path, body, timeoutMs);
  if (reply.status === 401 || reply.status === 403) {
    throw new DaemonError("unauthorized", "Mochi rejected the access token. Restart the app.");
  }
  return reply;
}
function parseJson(text2) {
  try {
    return JSON.parse(text2);
  } catch {
    return null;
  }
}
async function getStatus(env, timeoutMs = REQUEST_TIMEOUT_MS) {
  const reply = await exchange(env, "/status", void 0, timeoutMs);
  const parsed = statusSchema.safeParse(parseJson(reply.body));
  if (reply.status !== 200 || !parsed.success) throw garbled();
  return { ...parsed.data, port: reply.port };
}
async function sendCommand(env, command) {
  const reply = await exchange(env, "/command", command, REQUEST_TIMEOUT_MS);
  const parsed = responseSchema.safeParse(parseJson(reply.body));
  if (!parsed.success) throw garbled();
  return parsed.data;
}
async function sendEvent(env, event) {
  const reply = await exchange(env, "/events", event, REQUEST_TIMEOUT_MS);
  if (reply.status !== 204) {
    throw new DaemonError("bad-response", `Mochi refused the event (HTTP ${reply.status}).`);
  }
}

// src/core/petpack.ts
var REQUIRED_ANIMATIONS = [
  "idle",
  "think",
  "work",
  "wave",
  "happy",
  "worried",
  "sleep"
];
var int2 = (min, max) => int().check(_gte(min), _lte(max));
var unit = () => number2().check(_gte(0), _lte(1));
var fileName = () => string2().check(_regex(/^[A-Za-z0-9._-]+\.(png|webp)$/, "plain .png or .webp file name"));
var animationSchema = object({
  row: int2(0, 63),
  frames: int2(1, 64),
  fps: int2(1, 60),
  loop: boolean2(),
  next: optional(string2())
});
var personalitySchema = object({
  cheer: unit(),
  energy: unit(),
  chattiness: unit(),
  curiosity: unit()
});
var PET_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;
var petManifestSchema = object({
  schemaVersion: literal(1),
  id: string2().check(_regex(PET_ID_PATTERN)),
  name: string2().check(_minLength(1), _maxLength(40)),
  author: string2(),
  version: string2(),
  description: string2().check(_maxLength(200)),
  spritesheet: fileName(),
  frame: object({ width: int2(8, 512), height: int2(8, 512) }),
  scale: number2().check(_gte(0.25), _lte(8)),
  pixelArt: boolean2(),
  personality: personalitySchema,
  animations: record(string2(), animationSchema),
  emotionMap: optional(record(string2(), string2()))
});
function checkSheet(pack, width, height) {
  const problems = [];
  for (const name of REQUIRED_ANIMATIONS) {
    if (!pack.animations[name]) problems.push(`missing required animation "${name}"`);
  }
  if (width > 2048 || height > 2048) problems.push("spritesheet larger than 2048x2048");
  for (const [name, anim] of Object.entries(pack.animations)) {
    if ((anim.row + 1) * pack.frame.height > height) problems.push(`"${name}" row is off sheet`);
    if (anim.frames * pack.frame.width > width) problems.push(`"${name}" frames are off sheet`);
  }
  return problems;
}

// src/core/wardrobe.ts
var ITEM_IDS = [
  "headphones",
  "beanie",
  "flower",
  "party-hat",
  "halo",
  "wizard-hat",
  "crown"
];
var OUTFIT_CHOICES = ["auto", "none", ...ITEM_IDS];
var milestone = (id) => (progress) => progress.milestones.includes(id);
var ITEMS = {
  headphones: { name: "Headphones", hint: "Yours from day one", earned: () => true },
  beanie: { name: "Cosy beanie", hint: "Yours from day one", earned: () => true },
  flower: { name: "Little flower", hint: "Become buddies", earned: (p) => p.bond >= 20 },
  "party-hat": {
    name: "Party hat",
    hint: "First commit together",
    earned: milestone("first_commit")
  },
  halo: {
    name: "Comeback halo",
    hint: "Turn three failures green",
    earned: milestone("green_after_fails")
  },
  "wizard-hat": {
    name: "Wizard hat",
    hint: "100 passing test runs",
    earned: milestone("tests_100")
  },
  crown: { name: "Tiny crown", hint: "Become best friends", earned: (p) => p.bond >= 80 }
};

// src/cli/io.ts
var EXIT = { ok: 0, failed: 1, usage: 2 };

// src/cli/control.ts
var SETTING_KEYS = [
  "scale",
  "opacity",
  "anchor",
  "autoStart",
  "osNotifications",
  "launchAtLogin",
  "userName",
  "sounds",
  "effects",
  "outfit"
];
function parseControl(name, args) {
  const [first, ...rest] = args;
  switch (name) {
    case "timer": {
      if (first === void 0) return { command: { cmd: name } };
      const value = first.toLowerCase();
      return rest.length === 0 && /^(off|[0-9]{1,3})$/.test(value) ? { command: { cmd: name, arg: value } } : { usage: "mochi timer [minutes|off]" };
    }
    case "wear":
      return first && rest.length === 0 && OUTFIT_CHOICES.includes(first) ? { command: { cmd: "set", arg: `outfit=${first}` } } : { usage: `mochi wear <${OUTFIT_CHOICES.join("|")}>` };
    case "switch":
      return first && rest.length === 0 && PET_ID_PATTERN.test(first) ? { command: { cmd: name, arg: first } } : { usage: 'mochi switch <id>   (lowercase letters, digits and "-")' };
    case "quiet":
    case "focus": {
      if (first === void 0) return { command: { cmd: name } };
      const value = first.toLowerCase();
      return (value === "on" || value === "off") && rest.length === 0 ? { command: { cmd: name, arg: value } } : { usage: `mochi ${name} [on|off]` };
    }
    case "set": {
      const pair = args.join(" ");
      const key = pair.slice(0, Math.max(0, pair.indexOf("=")));
      const parsed = commandSchema.safeParse({ cmd: name, arg: pair });
      return SETTING_KEYS.includes(key) && parsed.success ? { command: parsed.data } : { usage: `mochi set key=value   (keys: ${SETTING_KEYS.join(", ")})` };
    }
    default:
      return first === void 0 ? { command: { cmd: name } } : { usage: `mochi ${name}` };
  }
}
async function runControl(io, command) {
  try {
    const response = await sendCommand(io.env, command);
    (response.ok ? io.out : io.err)(response.message);
    return response.ok ? EXIT.ok : EXIT.failed;
  } catch (error) {
    if (command.cmd === "stop" && error instanceof DaemonError && error.reason === "offline") {
      io.out("Mochi is not running.");
      return EXIT.ok;
    }
    throw error;
  }
}

// src/cli/doctor.ts
var import_node_fs5 = require("node:fs");
var import_node_path5 = require("node:path");

// src/cli/check.ts
var ok = (text2) => ({ level: "ok", text: text2 });
var warn = (text2) => ({ level: "warn", text: text2 });
var fail = (text2) => ({ level: "fail", text: text2 });

// src/cli/checkPet.ts
var import_node_fs3 = require("node:fs");
var import_node_path3 = require("node:path");

// src/cli/appRoot.ts
var import_node_fs2 = require("node:fs");
var import_node_path2 = require("node:path");
var PACKAGE_NAME = "mochi-pet";
function findAppRoot(from) {
  let directory = from;
  for (let depth = 0; depth < 5; depth++) {
    const manifest = readJson((0, import_node_path2.join)(directory, "package.json"));
    if (typeof manifest === "object" && manifest !== null && "name" in manifest && manifest.name === PACKAGE_NAME) {
      return directory;
    }
    directory = (0, import_node_path2.dirname)(directory);
  }
  return null;
}
function electronBinary(root) {
  const home = (0, import_node_path2.join)(root, "node_modules", "electron");
  try {
    const binary = (0, import_node_path2.join)(home, "dist", (0, import_node_fs2.readFileSync)((0, import_node_path2.join)(home, "path.txt"), "utf8").trim());
    return (0, import_node_fs2.existsSync)(binary) ? binary : null;
  } catch {
    return null;
  }
}
function planLaunch(env, cliDir) {
  const launch = readLaunchInfo(dataPaths(env).launch);
  if (launch && (!(0, import_node_path2.isAbsolute)(launch.command) || (0, import_node_fs2.existsSync)(launch.command))) {
    return { command: launch.command, args: launch.args };
  }
  const root = findAppRoot(cliDir);
  if (!root) {
    return {
      problems: [
        "Cannot find the Mochi app. It records how to start itself the first time it runs,",
        "so start it once from the project folder: npm install, npm run build, npm start."
      ]
    };
  }
  const problems = [];
  if (!(0, import_node_fs2.existsSync)((0, import_node_path2.join)(root, "out", "main", "index.js"))) {
    problems.push(`The app is not built. Run "npm run build" in ${root}`);
  }
  const binary = electronBinary(root);
  if (!binary) {
    problems.push(
      `Electron's runtime is not installed. Run "npm install" and then`,
      `"npx install-electron --no" in ${root}`
    );
  }
  return binary && problems.length === 0 ? { command: binary, args: [root] } : { problems };
}

// src/cli/checkPet.ts
function pngSize(file) {
  const header = Buffer.alloc(24);
  try {
    const handle = (0, import_node_fs3.openSync)(file, "r");
    try {
      if ((0, import_node_fs3.readSync)(handle, header, 0, header.length, 0) < header.length) return null;
    } finally {
      (0, import_node_fs3.closeSync)(handle);
    }
  } catch {
    return null;
  }
  const signature = header.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  if (!signature || header.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}
function findPack(env, cliDir, id) {
  const root = findAppRoot(cliDir);
  const folders = [dataPaths(env).pets, ...root ? [(0, import_node_path3.join)(root, "pets")] : []];
  return folders.map((folder) => (0, import_node_path3.join)(folder, id)).find((pack) => (0, import_node_fs3.existsSync)((0, import_node_path3.join)(pack, "pet.json"))) ?? null;
}
function checkPet(env, cliDir, id) {
  if (!PET_ID_PATTERN.test(id)) return [fail(`"${id}" is not a valid pet id`)];
  const folder = findPack(env, cliDir, id);
  if (!folder) return [fail(`No pet.json found for "${id}" (looked in ${dataPaths(env).pets})`)];
  const parsed = petManifestSchema.safeParse(readJson((0, import_node_path3.join)(folder, "pet.json")));
  if (!parsed.success) {
    return parsed.error.issues.map(
      (issue2) => fail(`pet.json ${issue2.path.join(".") || "(file)"}: ${issue2.message}`)
    );
  }
  const pack = parsed.data;
  if (pack.id !== id) return [fail(`pet.json id "${pack.id}" does not match folder "${id}"`)];
  const sheet = (0, import_node_path3.join)(folder, pack.spritesheet);
  if (!(0, import_node_fs3.existsSync)(sheet)) return [fail(`Missing spritesheet ${sheet}`)];
  if (pack.spritesheet.endsWith(".webp")) {
    return [warn(`Pet "${id}": pet.json is valid; WebP sheet dimensions were not checked`)];
  }
  const size = pngSize(sheet);
  if (!size) return [fail(`${sheet} is not a valid PNG`)];
  const problems = checkSheet(pack, size.width, size.height);
  return problems.length > 0 ? problems.map((problem) => fail(`Pet "${id}": ${problem}`)) : [ok(`Pet "${id}" is valid (${size.width}x${size.height}, ${folder})`)];
}

// src/cli/checkPlugin.ts
var import_node_fs4 = require("node:fs");
var import_node_path4 = require("node:path");
var HOOK_EVENTS = [
  "SessionStart",
  "SessionEnd",
  "UserPromptSubmit",
  "PreToolUse",
  "PermissionRequest",
  "PostToolUse",
  "PostToolUseFailure",
  "Notification",
  "Stop",
  "StopFailure",
  "SubagentStop",
  "PreCompact",
  "TaskCreated",
  "TaskCompleted"
];
var hooksSchema = object({
  hooks: record(
    string2(),
    array(
      object({
        hooks: array(
          object({
            type: string2(),
            command: optional(string2()),
            args: optional(array(string2()))
          })
        )
      })
    )
  )
});
function findPluginDir(cliDir) {
  const candidates = [(0, import_node_path4.join)(cliDir, ".."), (0, import_node_path4.join)(cliDir, "..", "plugin")];
  const manifest = (0, import_node_path4.join)(".claude-plugin", "plugin.json");
  return candidates.find((directory) => (0, import_node_fs4.existsSync)((0, import_node_path4.join)(directory, manifest))) ?? null;
}
function checkHooks(file) {
  const parsed = hooksSchema.safeParse(readJson(file));
  if (!parsed.success) return fail(`hooks.json is missing or invalid: ${file}`);
  const missing = HOOK_EVENTS.filter(
    (event) => !parsed.data.hooks[event]?.some(
      (group) => group.hooks.some(
        (hook) => hook.type === "command" && hook.args?.some((arg) => arg.endsWith("dist/hook.js"))
      )
    )
  );
  return missing.length === 0 ? ok(`hooks.json registers all ${HOOK_EVENTS.length} events`) : fail(`hooks.json does not run the hook for: ${missing.join(", ")}`);
}
function checkPlugin(cliDir) {
  const plugin = findPluginDir(cliDir);
  if (!plugin) return [warn("Plugin folder not found next to this CLI; plugin checks skipped.")];
  const required2 = (...parts) => {
    const file = (0, import_node_path4.join)(plugin, ...parts);
    return (0, import_node_fs4.existsSync)(file) ? ok(`${parts.join("/")} is present`) : fail(`Missing ${file} (run "npm run build:bridge")`);
  };
  const manifest = readJson((0, import_node_path4.join)(plugin, ".claude-plugin", "plugin.json"));
  const named = typeof manifest === "object" && manifest !== null && "name" in manifest && manifest.name === "mochi";
  return [
    named ? ok(`Plugin found at ${plugin}`) : fail(`plugin.json in ${plugin} is invalid`),
    checkHooks((0, import_node_path4.join)(plugin, "hooks", "hooks.json")),
    required2("dist", "hook.js"),
    required2("dist", "cli.js"),
    required2("skills", "pet", "SKILL.md")
  ];
}

// src/cli/doctor.ts
function checkNode(version2) {
  const [major = 0, minor = 0] = version2.split(".").map(Number);
  if (major > 22 || major === 22 && minor >= 12) return ok(`Node.js ${version2}`);
  return major >= 18 ? warn(`Node.js ${version2}: hook and CLI work, but building the app needs 22.12 or newer`) : fail(`Node.js ${version2} is too old; install 22.12 or newer`);
}
function checkDataDir(env) {
  const { root } = dataPaths(env);
  try {
    (0, import_node_fs5.mkdirSync)(root, { recursive: true });
    const probe = (0, import_node_path5.join)(root, `.doctor-${process.pid}`);
    (0, import_node_fs5.writeFileSync)(probe, "ok");
    (0, import_node_fs5.rmSync)(probe);
    return ok(`Data folder is writable: ${root}`);
  } catch {
    return fail(`Cannot write to the data folder: ${root}`);
  }
}
async function checkDaemon(env) {
  try {
    const status = await getStatus(env, 2500);
    return ok(`App ${status.version} is reachable on port ${status.port}`);
  } catch (error) {
    return warn(error instanceof Error ? error.message : "App is not reachable");
  }
}
function checkAutoStart(env) {
  const launch = readLaunchInfo(dataPaths(env).launch);
  if (!launch) return warn("Auto-start is unavailable until the app has run once");
  return ok(`Auto-start is ${launch.autoStart ? "on" : "off"}`);
}
async function runDoctor(io, args) {
  const [flag2, petId, ...extra] = args;
  if (flag2 !== void 0 && (flag2 !== "--pet" || petId === void 0 || extra.length > 0)) {
    io.err("Usage: mochi doctor [--pet <id>]");
    return EXIT.usage;
  }
  const checks = [
    checkNode(process.versions.node),
    checkDataDir(io.env),
    await checkDaemon(io.env),
    checkAutoStart(io.env),
    ...checkPlugin(io.cliDir),
    ...petId === void 0 ? [] : checkPet(io.env, io.cliDir, petId)
  ];
  const marks = { ok: "[ok]  ", warn: "[warn]", fail: "[FAIL]" };
  for (const check of checks) io.out(`${marks[check.level]} ${check.text}`);
  const failed = checks.filter((check) => check.level === "fail").length;
  io.out(failed === 0 ? "No problems found." : `${failed} problem(s) found.`);
  return failed === 0 ? EXIT.ok : EXIT.failed;
}

// src/cli/help.ts
var HELP = `mochi - your desktop companion for Claude Code

Usage: mochi <command>

  start                 Start the app
  stop                  Quit the app
  status                Mood, bond and active sessions
  wake | tuck | toggle  Show or hide the pet
  switch <id>           Change pet
  quiet [on|off]        Silence speech bubbles (no argument toggles)
  focus [on|off]        Focus mode (no argument toggles)
  chat                  Open the chat with Claude
  timer [minutes|off]   Focus timer (25 minutes by default)
  wear <item|auto|none> Dress the pet: headphones, beanie, flower, party-hat,
                        halo, wizard-hat, crown
  set key=value         scale, opacity, anchor, autoStart, osNotifications,
                        launchAtLogin, userName, sounds, effects, outfit
  doctor [--pet <id>]   Check the setup, and optionally a pet pack
  simulate [fixture]    Replay sample hook events into the app
  statusline            One-line pet for Claude Code's status line
  help                  Show this text`;

// src/cli/simulate.ts
var import_node_fs6 = require("node:fs");
var import_node_path6 = require("node:path");

// src/core/events.ts
var PET_EVENT_KINDS = [
  "session_start",
  "session_end",
  "prompt",
  "tool_start",
  "tool_end",
  "needs_input",
  "turn_done",
  "subagent_done",
  "compact",
  "task_update"
];
var COMMAND_CLASSES = [
  "test",
  "build",
  "install",
  "git_commit",
  "git_push",
  "lint",
  "dangerous",
  "other"
];
var SESSION_SOURCES = ["startup", "resume", "clear", "fork"];
var text = (max) => string2().check(_minLength(1), _maxLength(max));
var count = () => int().check(_gte(0), _lte(1e7));
var result = () => _enum(["pass", "fail"]);
var signalSchema = strictObject({
  fileExt: optional(text(16)),
  exitCode: optional(int()),
  commandClass: optional(_enum(COMMAND_CLASSES)),
  testResult: optional(result()),
  buildResult: optional(result()),
  /** Whole-list counts (TodoWrite). */
  todo: optional(strictObject({ done: count(), total: count() })),
  /** One task changing (Task tools). `id` is an opaque identifier, never the title. */
  task: optional(strictObject({ id: text(64), done: boolean2() })),
  promptLength: optional(count()),
  failed: optional(boolean2()),
  interrupted: optional(boolean2()),
  /** Only on session_start. */
  source: optional(_enum(SESSION_SOURCES))
});
var petEventSchema = strictObject({
  v: literal(1),
  /** ms epoch of the hook process start. */
  ts: int().check(_gte(0)),
  sessionId: text(128),
  /** Basename of the project folder only. */
  project: text(128),
  kind: _enum(PET_EVENT_KINDS),
  tool: optional(text(128)),
  /** Present when the event comes from a subagent. */
  agentId: optional(text(128)),
  signal: optional(signalSchema)
});

// src/hook/payload.ts
var maybe = (schema) => _catch(optional(schema), void 0);
var str = () => maybe(string2());
var payloadSchema = object({
  hook_event_name: str(),
  session_id: str(),
  cwd: str(),
  agent_id: str(),
  agent_type: str(),
  source: str(),
  prompt: str(),
  tool_name: str(),
  tool_input: maybe(record(string2(), unknown())),
  tool_response: maybe(record(string2(), unknown())),
  error: str(),
  is_interrupt: maybe(boolean2()),
  notification_type: str(),
  task_id: maybe(union([string2(), number2()]))
});

// src/hook/dangerous.ts
var REMOVERS = /* @__PURE__ */ new Set(["remove-item", "rm", "ri", "del", "erase", "rd", "rmdir"]);
function unixForceRemove(args) {
  const short = args.filter((arg) => /^-[rRfivdI]+$/.test(arg)).join("");
  const recursive = /[rR]/.test(short) || args.includes("--recursive");
  const force = short.includes("f") || args.includes("--force");
  return recursive && force;
}
function powerShellForceRemove(args) {
  const names = args.filter((arg) => arg.startsWith("-") && !arg.toLowerCase().endsWith(":$false")).map((arg) => arg.slice(1).split(":")[0]?.toLowerCase() ?? "");
  const has = (full, min) => names.some((name) => name.length >= min && full.startsWith(name));
  return has("recurse", 1) && has("force", 2);
}
function gitSubcommand(args) {
  let i = 0;
  while (args[i]?.startsWith("-")) {
    i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i] ?? "") ? 2 : 1;
  }
  return [args[i] ?? "", args.slice(i + 1)];
}
function isDangerous(program, args, shell) {
  if (program === "rm" && unixForceRemove(args)) return true;
  const removes = REMOVERS.has(program);
  if (removes && (program === "remove-item" || shell === "powershell")) {
    if (powerShellForceRemove(args)) return true;
  }
  if (["del", "erase", "rd", "rmdir"].includes(program)) {
    if (args.some((arg) => /^\/{1,2}s$/i.test(arg))) return true;
  }
  if (program === "format") return args.some((arg) => /^[a-z]:[\\/ ]*$/i.test(arg));
  if (program !== "git") return false;
  const [sub, rest] = gitSubcommand(args);
  if (rest.includes("--dry-run")) return false;
  if (sub === "reset") return rest.includes("--hard");
  return sub === "push" && rest.some((arg) => arg === "--force" || /^-[a-z]*f[a-z]*$/.test(arg));
}

// src/hook/tools.ts
var always = (result2) => () => result2;
var bySub = (table) => (_args, words) => table[words[0] ?? ""] ?? "other";
var bundler = (_args, words) => words[0] === "build" ? "build" : "other";
var maven = (args, words) => {
  const skipped = args.some((arg) => /^-D(skipTests|maven\.test\.skip)(=true)?$/.test(arg));
  const has = (...goals) => goals.some((goal) => words.includes(goal));
  if (!skipped && has("test", "verify", "integration-test")) return "test";
  if (has("compile", "test-compile", "package", "verify", "install")) return "build";
  return has("dependency:resolve", "dependency:go-offline") ? "install" : "other";
};
var gradle = (args) => {
  const tasks = args.filter((arg, i) => !arg.startsWith("-") && args[i - 1] !== "-x").map((task2) => task2.split(":").pop() ?? "");
  if (tasks.some((task2) => /^(test|check)$|Test$/.test(task2))) return "test";
  if (tasks.some((task2) => /^lint/.test(task2))) return "lint";
  return tasks.some((task2) => /^(build|assemble|compile|jar$)/.test(task2)) ? "build" : "other";
};
var make = (args) => {
  if (args.includes("-n") || args.includes("--just-print")) return "other";
  const targets = args.filter(
    (arg, i) => !/^-|=|^\d+$/.test(arg) && !/^-[Cf]$/.test(args[i - 1] ?? "")
  );
  if (targets.some((target) => /^(test|check|tests)$/.test(target))) return "test";
  if (targets.includes("lint")) return "lint";
  if (targets.includes("install")) return "install";
  const builds = targets.length === 0 || targets.some((t) => /^(build|all|compile)$/.test(t));
  return builds ? "build" : "other";
};
var RULES = {
  git: (args) => {
    const [sub, rest] = gitSubcommand(args);
    if (rest.includes("--dry-run") || rest.includes("--help")) return "other";
    return sub === "commit" ? "git_commit" : sub === "push" ? "git_push" : "other";
  },
  vitest: (_args, words) => words[0] === "list" || words[0] === "init" ? "other" : "test",
  jest: always("test"),
  mocha: always("test"),
  pytest: always("test"),
  "py.test": always("test"),
  unittest: always("test"),
  rspec: always("test"),
  phpunit: always("test"),
  playwright: bySub({ test: "test", install: "install" }),
  cypress: bySub({ run: "test", install: "install" }),
  go: (_args, words) => words[0] === "mod" && words[1] === "download" ? "install" : bySub({ test: "test", build: "build", vet: "lint", get: "install", install: "install" })(
    _args,
    words
  ),
  cargo: (args, words) => {
    if (args.includes("--no-run")) return "build";
    return bySub({
      test: "test",
      t: "test",
      nextest: "test",
      build: "build",
      b: "build",
      check: "build",
      clippy: "lint",
      add: "install",
      install: "install",
      fetch: "install"
    })(args, words);
  },
  dotnet: bySub({
    test: "test",
    build: "build",
    publish: "build",
    pack: "build",
    restore: "install",
    add: "install",
    format: "lint"
  }),
  swift: (args, words) => words[0] === "package" && words[1] === "resolve" ? "install" : bySub({ test: "test", build: "build" })(args, words),
  mvn: maven,
  mvnw: maven,
  gradle,
  gradlew: gradle,
  make,
  gmake: make,
  "mingw32-make": make,
  tsc: (args) => args.includes("--init") ? "other" : "build",
  vite: bundler,
  next: bundler,
  "electron-vite": bundler,
  ng: bySub({ build: "build", test: "test", lint: "lint" }),
  webpack: always("build"),
  rollup: always("build"),
  tsup: always("build"),
  esbuild: always("build"),
  eslint: always("lint"),
  stylelint: always("lint"),
  flake8: always("lint"),
  pylint: always("lint"),
  mypy: always("lint"),
  rubocop: always("lint"),
  phpcs: always("lint"),
  phpstan: always("lint"),
  swiftlint: always("lint"),
  "golangci-lint": always("lint"),
  ruff: bySub({ check: "lint" }),
  biome: bySub({ check: "lint", lint: "lint", ci: "lint" }),
  prettier: (args) => args.includes("--check") || args.includes("-c") ? "lint" : "other",
  black: (args) => args.includes("--check") ? "lint" : "other",
  pip: bySub({ install: "install" }),
  pip3: bySub({ install: "install" }),
  pipx: bySub({ install: "install" }),
  conda: bySub({ install: "install" }),
  uv: (_args, words) => words[0] === "add" || words[0] === "sync" || words[1] === "install" ? "install" : "other",
  poetry: bySub({ install: "install", add: "install" }),
  gem: bySub({ install: "install" }),
  bundle: bySub({ install: "install", add: "install" }),
  composer: bySub({ install: "install", require: "install", update: "install" }),
  brew: bySub({ install: "install" }),
  apt: bySub({ install: "install" }),
  "apt-get": bySub({ install: "install" }),
  winget: bySub({ install: "install" }),
  choco: bySub({ install: "install" }),
  "install-module": always("install"),
  "install-package": always("install")
};
var INERT = /^(--version|--help|-h|--collect-only|--co|--listTests|--list-tests|--list|-list|--dry-run|--showConfig|--fixtures|--markers)$/;
function classifyTool(program, args) {
  const rule = Object.hasOwn(RULES, program) ? RULES[program] : void 0;
  if (!rule) return "other";
  const words = args.filter((arg) => !/^[-+]/.test(arg));
  const result2 = rule(args, words);
  const checks = result2 === "test" || result2 === "build" || result2 === "lint";
  return checks && args.some((arg) => INERT.test(arg)) ? "other" : result2;
}

// src/hook/unwrap.ts
var KEYWORDS = /* @__PURE__ */ new Set([
  "if",
  "then",
  "else",
  "elif",
  "do",
  "while",
  "until",
  "!",
  "{",
  "(",
  "}"
]);
var PREFIXES = /* @__PURE__ */ new Set([
  "sudo",
  "doas",
  "time",
  "nice",
  "nohup",
  "command",
  "exec",
  "env",
  "cross-env",
  "stdbuf",
  "winpty",
  "xargs",
  "timeout",
  "npx",
  "bunx",
  "pnpx"
]);
var RUNNERS = {
  npm: ["exec"],
  pnpm: ["exec", "dlx"],
  yarn: ["exec", "dlx"],
  bun: ["x"],
  uv: ["run"],
  poetry: ["run"],
  pipenv: ["run"],
  pdm: ["run"],
  hatch: ["run"],
  rye: ["run"],
  bundle: ["exec"]
};
function programName(word) {
  const base = word.replace(/^[({]+/, "").split(/[\\/]/).pop() ?? "";
  return base.toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, "");
}
function unwrap(words) {
  const rest = words.map((word) => word.replace(/^\(+|\)+$/g, "")).filter((word) => word !== "");
  const skipFlags = () => {
    while (rest[0]?.startsWith("-")) rest.shift();
  };
  for (; ; ) {
    const first = rest[0];
    if (first === void 0) return [];
    const name = programName(first);
    const second = rest[1]?.toLowerCase() ?? "";
    if (KEYWORDS.has(first) || /^([A-Za-z_]\w*|\$[\w:]+)=/.test(first)) {
      rest.shift();
    } else if (first.startsWith("$") && rest[1] === "=") {
      rest.splice(0, 2);
    } else if (PREFIXES.has(name)) {
      rest.shift();
      skipFlags();
      if (name === "timeout" && /^\d/.test(rest[0] ?? "")) rest.shift();
    } else if (name === "cmd" && /^\/{1,2}c$/.test(second)) {
      rest.splice(0, 2);
    } else if (Object.hasOwn(RUNNERS, name) && RUNNERS[name]?.includes(second)) {
      rest.splice(0, 2);
      skipFlags();
    } else if (/^(python[\d.]*|py)$/.test(name)) {
      const flag2 = rest.indexOf("-m");
      if (flag2 < 1 || !rest.slice(1, flag2).every((word) => word.startsWith("-"))) {
        return [name, ...rest.slice(1)];
      }
      rest.splice(0, flag2 + 1);
    } else {
      return [name, ...rest.slice(1)];
    }
  }
}

// src/hook/classify.ts
var PRIORITY = [
  "dangerous",
  "git_commit",
  "git_push",
  "test",
  "build",
  "lint",
  "install",
  "other"
];
var MANAGERS = /* @__PURE__ */ new Set(["npm", "pnpm", "yarn", "bun"]);
var INSTALL = /* @__PURE__ */ new Set(["install", "i", "ci", "add", "update", "upgrade"]);
var VALUE_FLAGS = /^(--prefix|--filter|--workspace|--cwd|--dir|-C|-F)$/;
function classifyScript(script) {
  if (/^(t|tests?|e2e)($|[:._-])/.test(script)) return "test";
  if (/^(build|compile|typecheck|type-check|tsc)($|[:._-])/.test(script)) return "build";
  return /^lint($|[:._-])/.test(script) ? "lint" : null;
}
function classifyManager(manager, args) {
  const inert = args.some((arg) => /^(--version|--help|-h|--dry-run)$/.test(arg));
  let i = 0;
  while (args[i]?.startsWith("-")) {
    const flag2 = args[i] ?? "";
    i += VALUE_FLAGS.test(flag2) || manager === "npm" && flag2 === "-w" ? 2 : 1;
  }
  if (manager === "yarn" && args[i] === "workspace") i += 2;
  let sub = args[i];
  if (sub === void 0) return manager === "yarn" && !inert ? "install" : "other";
  if (sub === "run" || sub === "run-script") {
    do
      i++;
    while (args[i]?.startsWith("-"));
    sub = args[i] ?? "";
  } else if (INSTALL.has(sub)) {
    return "install";
  }
  const script = classifyScript(sub);
  if (script) return inert ? "other" : script;
  return manager === "npm" ? "other" : classifyTool(sub, args.slice(i + 1));
}
function classifySegment(segment, shell) {
  const [program, ...args] = unwrap(segment.words);
  if (program === void 0) return "other";
  if (isDangerous(program, args, shell)) return "dangerous";
  return MANAGERS.has(program) ? classifyManager(program, args) : classifyTool(program, args);
}
function highestClass(classes) {
  return PRIORITY.find((candidate) => classes.includes(candidate)) ?? "other";
}

// src/hook/skip.ts
function skipHereDocs(command, from, delimiters) {
  let i = from;
  while (delimiters.length > 0 && i < command.length) {
    const newline = command.indexOf("\n", i);
    const end = newline === -1 ? command.length : newline;
    if (command.slice(i, end).trim() === delimiters[0]) delimiters.shift();
    i = end + 1;
  }
  delimiters.length = 0;
  return i;
}
function skipQuoted(command, open, bash) {
  const quote = command.charAt(open);
  const escape = bash ? "\\" : "`";
  let substitution = false;
  let i = open + 1;
  while (i < command.length && command.charAt(i) !== quote) {
    if (quote === '"') {
      if (command.charAt(i) === escape) {
        i += 2;
        continue;
      }
      substitution ||= bash && command.startsWith("$(", i);
      if (substitution && command.startsWith("<<", i)) {
        const delimiter = /^<<-?[ \t]*(['"]?)([A-Za-z_][\w-]*)\1/.exec(command.slice(i, i + 200));
        const newline = command.indexOf("\n", i);
        if (delimiter?.[2] && newline !== -1) {
          i = skipHereDocs(command, newline + 1, [delimiter[2]]);
          continue;
        }
      }
    }
    i++;
  }
  return i + 1;
}
function skipPowerShellBlock(command, i) {
  const open = command.slice(i, i + 2);
  if (open === "<#") {
    const end = command.indexOf("#>", i + 2);
    return end === -1 ? command.length : end + 2;
  }
  if ((open === "@'" || open === '@"') && /^[ \t]*\r?\n/.test(command.slice(i + 2, i + 40))) {
    const close = `
${open.charAt(1)}@`;
    const end = command.indexOf(close, i + 2);
    return end === -1 ? command.length : end + close.length;
  }
  return null;
}

// src/hook/shell.ts
var QUOTED = "\0";
function splitCommand(command, shell) {
  const segments = [];
  const heredocs = [];
  const escape = shell === "bash" ? "\\" : "`";
  let words = [];
  let word = "";
  let i = 0;
  const endWord = () => {
    if (word !== "") words.push(word);
    word = "";
  };
  const endSegment = (operator, newline = false) => {
    endWord();
    const last2 = segments[segments.length - 1];
    if (words.length > 0) {
      segments.push({ words, before: last2?.after ?? null, after: operator });
      words = [];
    } else if (last2 && !newline && operator !== ";" && last2.after === ";") {
      last2.after = operator;
    }
  };
  while (i < command.length) {
    const char = command.charAt(i);
    const next = command.charAt(i + 1);
    const block = shell === "powershell" ? skipPowerShellBlock(command, i) : null;
    if (block !== null) {
      if (command.charAt(i) === "@") word += QUOTED;
      i = block;
    } else if (char === escape) {
      if (next === "\r" && command.charAt(i + 2) === "\n") i += 3;
      else {
        if (next !== "\n") word += next;
        i += 2;
      }
    } else if (char === "'" || char === '"') {
      word += QUOTED;
      i = skipQuoted(command, i, shell === "bash");
    } else if (char === "#" && word === "") {
      while (i < command.length && command.charAt(i) !== "\n") i++;
    } else if (shell === "bash" && char === "<" && next === "<") {
      const match = /^<<(-?)[ \t]*(['"]?)([A-Za-z_][\w-]*)\2/.exec(command.slice(i, i + 200));
      if (match?.[3] && command.charAt(i - 1) !== "<") heredocs.push(match[3]);
      const length = match ? match[0].length : command.charAt(i + 2) === "<" ? 3 : 2;
      i += length;
    } else if (char === "\n") {
      endSegment(";", true);
      i = heredocs.length > 0 ? skipHereDocs(command, i + 1, heredocs) : i + 1;
    } else if (char === " " || char === "	" || char === "\r") {
      endWord();
      i++;
    } else if (char === ";") {
      endSegment(";");
      i++;
    } else if (char === "|") {
      if (command.charAt(i - 1) === ">") i++;
      else {
        endSegment(next === "|" ? "||" : "|");
        i += next === "|" || next === "&" ? 2 : 1;
      }
    } else if (char === "&") {
      if (next === "&") {
        endSegment("&&");
        i += 2;
      } else if (next === ">" || /[<>]/.test(command.charAt(i - 1))) {
        word += char;
        i++;
      } else if (shell === "powershell" && words.length === 0 && word === "") {
        i++;
      } else {
        endSegment("&");
        i++;
      }
    } else {
      word += char;
      i++;
    }
  }
  endSegment(null);
  const last = segments[segments.length - 1];
  if (last && last.after !== "&") last.after = null;
  return segments;
}

// src/hook/outcome.ts
var MAX_COMMAND = 64 * 1024;
var UNRELATED_EXITS = /* @__PURE__ */ new Set([124, 126, 127, 130, 137, 143, 9009]);
var UNRELATED_TEXT = /missing script|command not found|is not recognized/i;
var TRIVIAL = /* @__PURE__ */ new Set([
  "",
  "cd",
  "pushd",
  "popd",
  "set-location",
  "sl",
  "export",
  "set",
  "echo",
  "printf",
  "write-host",
  "write-output",
  "clear",
  "true",
  "source",
  ".",
  QUOTED
  // the value left over from a PowerShell assignment
]);
function analyzeCommand(command, shell) {
  const segments = splitCommand(command.slice(0, MAX_COMMAND), shell);
  const classes = segments.map((segment) => classifySegment(segment, shell));
  return {
    commandClass: highestClass(classes),
    segments,
    classes,
    truncated: command.length > MAX_COMMAND
  };
}
var negated = (segment) => segment.words.some((word) => /^\(*!$/.test(word));
function provesSuccess(segments, index) {
  let start = index;
  while (start > 0 && segments[start]?.before === "|") start--;
  if (segments[start]?.before === "||") return false;
  const segment = segments[index];
  if (!segment || negated(segment)) return false;
  return segments.slice(index).every((s) => s.after === null || s.after === "&&");
}
function successResults({ segments, classes, truncated }) {
  const proven = (wanted) => !truncated && classes.some((c, i) => c === wanted && provesSuccess(segments, i));
  return {
    ...proven("test") ? { testResult: "pass" } : {},
    ...proven("build") ? { buildResult: "pass" } : {}
  };
}
function parseExitCode(error) {
  const match = /^Exit code (\d{1,10})[ \t\r]*$/m.exec(error);
  return match ? Number(match[1]) : void 0;
}
function culprit({ segments, classes, truncated }) {
  if (truncated) return null;
  const errexit = segments.some((s) => s.words[0] === "set" && /^-\w*e/.test(s.words[1] ?? ""));
  let start = 0;
  if (!errexit) {
    segments.forEach((s, i) => {
      if (s.after === ";" && i < segments.length - 1) start = i + 1;
    });
  }
  const found = /* @__PURE__ */ new Set();
  for (let i = start; i < segments.length; i++) {
    const segment = segments[i];
    const kind = classes[i];
    if (!segment || kind === void 0) return null;
    if (segment.after === "&" || segment.after === "||") return null;
    if (segment.after === "|") continue;
    if (kind === "other" && TRIVIAL.has(unwrap(segment.words)[0] ?? "")) continue;
    if (negated(segment)) return null;
    found.add(kind);
  }
  const [only] = found;
  return found.size === 1 && only !== void 0 ? only : null;
}
function failureResults(analysis, error) {
  const exitCode = parseExitCode(error);
  if (exitCode === void 0) return {};
  const unrelated = UNRELATED_EXITS.has(exitCode) || UNRELATED_TEXT.test(error);
  const kind = unrelated ? null : culprit(analysis);
  const noTests = exitCode === 5 && analysis.segments.some((s) => s.words.join(" ").includes("pytest"));
  return {
    exitCode,
    ...kind === "test" && !noTests ? { testResult: "fail" } : {},
    ...kind === "build" ? { buildResult: "fail" } : {}
  };
}

// src/hook/toolSignal.ts
function fileExtension(path) {
  const base = path.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const ext = dot > 0 ? base.slice(dot + 1) : "";
  return /^[A-Za-z0-9]{1,10}$/.test(ext) ? `.${ext.toLowerCase()}` : void 0;
}
function todoCounts(todos) {
  if (!Array.isArray(todos)) return void 0;
  const done = todos.filter(
    (todo) => typeof todo === "object" && todo !== null && "status" in todo && todo.status === "completed"
  ).length;
  return { done, total: todos.length };
}
function ranToCompletion(payload) {
  const input = payload.tool_input;
  const response = payload.tool_response;
  return !(input?.["run_in_background"] === true || response?.["interrupted"] === true || response?.["backgroundTaskId"] !== void 0);
}
function toolSignal(payload, phase) {
  const signal = {};
  const input = payload.tool_input;
  const path = input?.["file_path"];
  if (typeof path === "string") {
    const ext = fileExtension(path);
    if (ext) signal.fileExt = ext;
  }
  if (phase === "failure") {
    signal.failed = true;
    if (payload.is_interrupt === true) signal.interrupted = true;
  }
  if (phase === "success" && payload.tool_name === "TodoWrite") {
    const todo = todoCounts(input?.["todos"]);
    if (todo) signal.todo = todo;
  }
  const command = input?.["command"];
  const shell = payload.tool_name === "Bash" ? "bash" : payload.tool_name === "PowerShell" ? "powershell" : null;
  if (!shell || typeof command !== "string") return signal;
  const analysis = analyzeCommand(command, shell);
  signal.commandClass = analysis.commandClass;
  if (phase === "success") {
    if (payload.tool_response?.["interrupted"] === true) signal.interrupted = true;
    if (ranToCompletion(payload)) Object.assign(signal, successResults(analysis));
  } else if (phase === "failure" && payload.is_interrupt !== true) {
    const results = failureResults(analysis, payload.error ?? "");
    if (input?.["run_in_background"] === true) {
      delete results.testResult;
      delete results.buildResult;
    }
    Object.assign(signal, results);
  }
  return signal;
}

// src/hook/normalize.ts
var INPUT_TOOLS = /* @__PURE__ */ new Set(["AskUserQuestion", "ExitPlanMode"]);
var INPUT_NOTIFICATIONS = /* @__PURE__ */ new Set([
  "permission_prompt",
  "elicitation_dialog",
  "elicitation_url_dialog",
  "agent_needs_input"
]);
var identifier = (value, max) => value && /^[\w.:@-]+$/.test(value) ? value.slice(0, max) : void 0;
function projectName(directory) {
  const parts = directory.split(/[\\/]+/).filter((part) => part !== "");
  return (parts.pop() ?? "unknown").slice(0, 128);
}
function task(payload, done) {
  const id = identifier(String(payload.task_id ?? ""), 64);
  return id ? { kind: "task_update", signal: { task: { id, done } } } : null;
}
function draft(payload) {
  switch (payload.hook_event_name) {
    case "SessionStart": {
      if (payload.source === "compact") return null;
      const source = SESSION_SOURCES.find((known) => known === payload.source);
      return { kind: "session_start", ...source ? { signal: { source } } : {} };
    }
    case "SessionEnd":
      return { kind: "session_end" };
    case "UserPromptSubmit": {
      const length = payload.prompt?.length;
      return {
        kind: "prompt",
        ...length === void 0 ? {} : { signal: { promptLength: Math.min(length, 1e7) } }
      };
    }
    case "PreToolUse":
      return INPUT_TOOLS.has(payload.tool_name ?? "") ? { kind: "needs_input" } : { kind: "tool_start", signal: toolSignal(payload, "start") };
    case "PermissionRequest":
      return { kind: "needs_input", signal: toolSignal(payload, "start") };
    case "PostToolUse":
      return { kind: "tool_end", signal: toolSignal(payload, "success") };
    case "PostToolUseFailure":
      return { kind: "tool_end", signal: toolSignal(payload, "failure") };
    case "Notification":
      return INPUT_NOTIFICATIONS.has(payload.notification_type ?? "") ? { kind: "needs_input" } : null;
    case "Stop":
      return { kind: "turn_done" };
    case "StopFailure":
      return { kind: "turn_done", signal: { failed: true } };
    case "SubagentStop":
      return payload.agent_type ? { kind: "subagent_done" } : null;
    case "PreCompact":
      return { kind: "compact" };
    case "TaskCreated":
      return task(payload, false);
    case "TaskCompleted":
      return task(payload, true);
    default:
      return null;
  }
}
function normalize(input, context) {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) return null;
  const payload = parsed.data;
  const sessionId2 = payload.session_id?.slice(0, 128);
  const result2 = sessionId2 ? draft(payload) : null;
  if (!result2) return null;
  const tool = identifier(payload.tool_name, 128);
  const agentId = identifier(payload.agent_id, 128);
  const event = petEventSchema.safeParse({
    v: 1,
    ts: context.ts,
    sessionId: sessionId2,
    project: projectName(context.projectDir || payload.cwd || ""),
    kind: result2.kind,
    ...tool ? { tool } : {},
    ...agentId ? { agentId } : {},
    ...result2.signal && Object.keys(result2.signal).length > 0 ? { signal: result2.signal } : {}
  });
  return event.success ? event.data : null;
}

// src/cli/simulate.ts
var DEFAULT_DELAY_MS = 400;
function fixtureFiles(cliDir, target) {
  const root = findAppRoot(cliDir);
  const fixtures = root ? (0, import_node_path6.join)(root, "fixtures") : null;
  const candidates = target === void 0 ? [fixtures] : [
    (0, import_node_path6.resolve)(target),
    fixtures && (0, import_node_path6.join)(fixtures, target),
    fixtures && (0, import_node_path6.join)(fixtures, `${target}.json`)
  ];
  const found = candidates.find((path) => !!path && (0, import_node_fs6.existsSync)(path));
  if (!found) return [];
  if (!(0, import_node_fs6.statSync)(found).isDirectory()) return [found];
  return (0, import_node_fs6.readdirSync)(found).filter((name) => name.endsWith(".json")).sort().map((name) => (0, import_node_path6.join)(found, name));
}
async function runSimulate(io, args) {
  if (args.length > 1) {
    io.err("Usage: mochi simulate [fixture file or folder]");
    return EXIT.usage;
  }
  const files = fixtureFiles(io.cliDir, args[0]);
  if (files.length === 0) {
    io.err(`No fixtures found${args[0] ? ` at "${args[0]}"` : ""}.`);
    return EXIT.failed;
  }
  const delay = Number(io.env["MOCHI_SIMULATE_DELAY_MS"] ?? DEFAULT_DELAY_MS) || 0;
  let sent = 0;
  for (const file of files) {
    const event = normalize(readJson(file), { ts: Date.now() });
    if (event) {
      await sendEvent(io.env, event);
      sent++;
      if (files.length > 1) await new Promise((done) => setTimeout(done, delay));
    }
    io.out(`${(0, import_node_path6.basename)(file)} -> ${event?.kind ?? "(ignored)"}`);
  }
  io.out(`Sent ${sent} event(s).`);
  return EXIT.ok;
}

// src/hook/spawn.ts
var import_node_child_process = require("node:child_process");
var import_node_os2 = require("node:os");
function spawnDetached(command, args) {
  const env = { ...process.env };
  delete env["ELECTRON_RUN_AS_NODE"];
  const child = (0, import_node_child_process.spawn)(command, [...args], {
    detached: true,
    stdio: "ignore",
    // `true` would ask Windows to hide the app's first window. A GUI program opens no console.
    windowsHide: false,
    // Never keep the user's project folder locked (Windows) by inheriting it as cwd.
    cwd: (0, import_node_os2.homedir)(),
    env
  });
  child.on("error", () => {
  });
  child.unref();
  return child;
}

// src/cli/start.ts
var DEFAULTS = { waitMs: 15e3, spawn: spawnDetached };
var POLL_MS = 250;
var PROBE_MS = 1e3;
async function isRunning(env) {
  try {
    await getStatus(env, PROBE_MS);
    return true;
  } catch (error) {
    return error instanceof DaemonError && error.reason !== "offline";
  }
}
async function runStart(io, options = DEFAULTS) {
  if (await isRunning(io.env)) {
    io.out("Mochi is already running.");
    return EXIT.ok;
  }
  const plan = planLaunch(io.env, io.cliDir);
  if ("problems" in plan) {
    for (const problem of plan.problems) io.err(problem);
    return EXIT.failed;
  }
  let spawnError = null;
  const child = options.spawn(plan.command, plan.args);
  child.on("error", (error) => spawnError = error.message);
  const deadline = Date.now() + options.waitMs;
  while (spawnError === null && Date.now() < deadline) {
    await new Promise((resolve3) => setTimeout(resolve3, POLL_MS));
    if (await isRunning(io.env)) {
      io.out("Mochi is awake.");
      return EXIT.ok;
    }
  }
  io.err(
    spawnError === null ? 'Started the app, but it has not answered yet. Check with "mochi status" or "mochi doctor".' : `Could not start the app: ${spawnError}`
  );
  return EXIT.failed;
}

// src/cli/text.ts
function printable(text2) {
  return text2.replace(/[\u0000-\u001f\u007f-\u009f]/g, "");
}

// src/cli/status.ts
var flag = (value) => value ? "on" : "off";
function formatStatus(status) {
  const pet = status.pets.find((entry) => entry.id === status.petId);
  const lines = [
    `Mochi ${status.version} is running on port ${status.port}`,
    `Pet:      ${pet?.name ?? status.petId} (${status.visible ? "awake" : "tucked away"})`,
    `Mood:     ${status.emotion}`,
    `Bond:     ${status.bond.levelName} (${Math.floor(status.bond.value)}/100)`,
    `Streak:   ${status.streakDays} day(s)`,
    `Quiet:    ${flag(status.quiet)}    Focus: ${flag(status.focus)}`,
    `Pets:     ${status.pets.map((entry) => entry.id).join(", ")}`,
    status.sessions.length === 0 ? "Sessions: none" : `Sessions: ${status.sessions.length}`
  ];
  for (const session of status.sessions) {
    const tool = session.tool ? ` (${session.tool})` : "";
    lines.push(`  ${session.project}: ${session.activity}${tool}`);
  }
  return lines.map(printable);
}
async function runStatus(io) {
  const status = await getStatus(io.env);
  for (const line of formatStatus(status)) io.out(line);
  return EXIT.ok;
}

// src/core/types.ts
var ACTIVITY_STATES = ["waiting", "error", "working", "thinking", "done", "idle"];

// src/cli/statusline.ts
var STATUSLINE_TIMEOUT_MS = 300;
var STDIN_TIMEOUT_MS = 200;
var MAX_STDIN = 1024 * 1024;
var inputSchema = object({ session_id: string2() });
var ACTIVITY2 = {
  waiting: ["\u{1F64B}", "needs you"],
  error: ["\u{1F63F}", "hit an error"],
  working: ["\u{1F528}", "working"],
  thinking: ["\u{1F914}", "thinking"],
  done: ["\u2705", "done"]
};
function readSome(stream) {
  if (stream.isTTY) return Promise.resolve("");
  return new Promise((resolve3) => {
    let text2 = "";
    const finish = () => {
      clearTimeout(timer);
      stream.destroy();
      resolve3(text2);
    };
    const timer = setTimeout(finish, STDIN_TIMEOUT_MS);
    stream.on("data", (chunk) => {
      if (text2.length < MAX_STDIN) text2 += chunk.toString();
    });
    stream.on("end", finish);
    stream.on("error", finish);
  });
}
function sessionId(raw) {
  try {
    const parsed = inputSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.session_id : void 0;
  } catch {
    return void 0;
  }
}
function statusLine(status, id) {
  const order = ACTIVITY_STATES;
  const session = status.sessions.find((entry) => entry.sessionId === id) ?? [...status.sessions].sort((a, b) => order.indexOf(a.activity) - order.indexOf(b.activity))[0];
  const name = status.pets.find((entry) => entry.id === status.petId)?.name ?? "Mochi";
  const [emoji2, state] = ACTIVITY2[session?.activity ?? ""] ?? [
    status.emotion === "sleepy" ? "\u{1F634}" : "\u{1F361}",
    status.emotion
  ];
  const tool = session?.activity === "working" && session.tool ? ` (${session.tool})` : "";
  return printable(`${emoji2} ${name}: ${state}${tool}`);
}
async function runStatusline(io) {
  try {
    const raw = await readSome(io.stdin);
    const status = await getStatus(io.env, STATUSLINE_TIMEOUT_MS);
    io.out(statusLine(status, sessionId(raw)));
  } catch {
    io.out("\u{1F4A4} Mochi: off");
  }
  return EXIT.ok;
}

// src/cli/run.ts
async function dispatch(name, args, io) {
  switch (name) {
    case "help":
    case "--help":
    case "-h":
      io.out(HELP);
      return EXIT.ok;
    case "start":
      return runStart(io);
    case "status":
      return runStatus(io);
    case "doctor":
      return runDoctor(io, args);
    case "simulate":
      return runSimulate(io, args);
    case "statusline":
      return runStatusline(io);
    case "stop":
    case "wake":
    case "tuck":
    case "toggle":
    case "switch":
    case "quiet":
    case "focus":
    case "set":
    case "timer":
    case "wear":
    case "chat": {
      const parsed = parseControl(name, args);
      if ("command" in parsed) return runControl(io, parsed.command);
      io.err(`Usage: ${parsed.usage}`);
      return EXIT.usage;
    }
    default:
      io.err(`Unknown command "${name}".

${HELP}`);
      return EXIT.usage;
  }
}
async function run(argv, io) {
  const [name = "help", ...args] = argv;
  try {
    return await dispatch(name, args, io);
  } catch (error) {
    if (error instanceof DaemonError) io.err(error.message);
    else io.err(`mochi: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT.failed;
  }
}

// src/cli/index.ts
void run(process.argv.slice(2), {
  out: (text2) => process.stdout.write(`${text2}
`),
  err: (text2) => process.stderr.write(`${text2}
`),
  env: process.env,
  cliDir: __dirname,
  stdin: process.stdin
}).then((code) => {
  process.exitCode = code;
});
