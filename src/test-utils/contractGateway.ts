import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';

import { apiClient } from '@/core/api/client';

import contract from './providerContract.json';

// A stand-in for the gateway that refuses any request the published Swagger
// does not describe: unknown route, missing account header, undocumented query
// parameter or body field, wrong type. `providerContract.json` is extracted from
//   https://gateway.dev2.loktore.com/loktore-centerprovider/api-docs/
//   https://gateway.dev2.loktore.com/loktore-identity/api-docs/

interface Schema {
  type?: string;
  enum?: unknown[];
  format?: string;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  nullable?: boolean;
  required?: string[] | boolean;
  properties?: Record<string, Schema>;
  items?: Schema;
}
interface Operation {
  method: string;
  path: string;
  query: Record<string, Schema>;
  accountHeader: boolean;
  body?: Schema;
}
const operations = contract as unknown as Operation[];

/** Fields the web portal sends that the published schema leaves out. */
const UNDOCUMENTED: Record<string, string[]> = { availability: ['modes'] };

const FORMATS: Record<string, RegExp> = {
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  date: /^\d{4}-\d{2}-\d{2}$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
};

export function schemaErrors(value: unknown, schema: Schema, at = 'body', extra: string[] = []): string[] {
  if (value === null) return schema.nullable ? [] : [at + ' is null'];
  const { type } = schema;
  if (type === 'object' || schema.properties) {
    if (typeof value !== 'object' || Array.isArray(value)) return [at + ' is not an object'];
    const entries = Object.entries(value);
    const required = Array.isArray(schema.required) ? schema.required : [];
    return [
      ...required.filter(key => !(key in value)).map(key => `${at}.${key} is missing`),
      ...entries.flatMap(([key, item]) => {
        const property = schema.properties?.[key];
        if (property) return schemaErrors(item, property, at + '.' + key);
        return extra.includes(key) ? [] : [`${at}.${key} is undocumented`];
      }),
    ];
  }
  if (type === 'array') {
    if (!Array.isArray(value)) return [at + ' is not an array'];
    if (value.length < (schema.minItems ?? 0)) return [at + ' is too short'];
    return value.flatMap((item, i) => schemaErrors(item, schema.items ?? {}, `${at}[${i}]`));
  }
  if (type === 'integer' ? !Number.isInteger(value) : type !== undefined && typeof value !== type)
    return [`${at} is not ${type}`];
  if (schema.enum && !schema.enum.includes(value)) return [at + ' is not an allowed value'];
  if (typeof value === 'number')
    return value < (schema.minimum ?? -Infinity) || value > (schema.maximum ?? Infinity) ? [at + ' is out of range'] : [];
  if (typeof value !== 'string') return [];
  const format = schema.format ? FORMATS[schema.format] : undefined;
  return (format && !format.test(value)) ||
    (schema.pattern && !new RegExp(schema.pattern).test(value)) ||
    value.length < (schema.minLength ?? 0) ||
    value.length > (schema.maxLength ?? Infinity)
    ? [at + ' has an invalid format']
    : [];
}

const matches = (template: string, path: string): boolean =>
  new RegExp('^' + template.replace(/\{\w+\}/g, '[^/]+') + '$').test(path);

/** Everything about a request that differs from the published contract. */
export function contractErrors(config: InternalAxiosRequestConfig): string[] {
  const path = config.url ?? '';
  const candidates = operations.filter(op => op.method === config.method?.toLowerCase() && matches(op.path, path));
  // Literal routes win over parameters, as in `/me/centers`.
  const operation = candidates.sort((a, b) => a.path.split('{').length - b.path.split('{').length)[0];
  if (!operation) return ['no such operation'];
  const errors: string[] = [];
  const params: Record<string, unknown> = config.params ?? {};
  for (const [name, schema] of Object.entries(operation.query)) {
    if (params[name] !== undefined) errors.push(...schemaErrors(params[name], schema, 'query.' + name));
    else if (schema.required === true) errors.push(`query.${name} is missing`);
  }
  for (const name of Object.keys(params)) if (!operation.query[name]) errors.push(`query.${name} is undocumented`);
  if (operation.accountHeader !== config.headers.has('x-account-id')) errors.push('wrong x-account-id header');
  const body: unknown = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
  if (operation.body) {
    const collection = operation.path.split('/').find(part => part in UNDOCUMENTED) ?? '';
    errors.push(...schemaErrors(body ?? {}, operation.body, 'body', UNDOCUMENTED[collection]));
  } else if (body !== undefined) errors.push('unexpected body');
  return errors;
}

export interface GatewayRequest {
  /** `GET /provider/me`, without the service prefix. */
  route: string;
  params: Record<string, unknown>;
  body: Record<string, unknown>;
  token: string | null;
}
export interface GatewayReply {
  status?: number;
  body?: unknown;
  errorCode?: string;
}

/** Installs the gateway on the shared client. Returns its log and a restore function. */
export function installContractGateway(respond: (request: GatewayRequest) => GatewayReply) {
  const original = apiClient.defaults.adapter;
  const requests: GatewayRequest[] = [];
  const violations: string[] = [];
  const adapter: AxiosAdapter = async config => {
    const route =
      (config.method ?? 'get').toUpperCase() + ' ' + (config.url ?? '').replace(/^\/loktore-\w+\/api\/v\d/, '');
    violations.push(...contractErrors(config).map(error => route + ': ' + error));
    const authorization = config.headers.Authorization;
    const request: GatewayRequest = {
      route,
      params: config.params ?? {},
      body: typeof config.data === 'string' ? JSON.parse(config.data) : {},
      token: typeof authorization === 'string' ? authorization.replace('Bearer ', '') : null,
    };
    requests.push(request);
    const { status = 200, body = null, errorCode = null } = respond(request);
    const upstream = { status: status < 300, body, message: 'Example', errorCode };
    const response = {
      config,
      status,
      statusText: '',
      headers: {},
      data: status < 300 ? { status: true, body: upstream, message: 'Decrypted successfully', errorCode: null } : upstream,
    };
    if (status >= 300) throw new AxiosError('Request failed', undefined, config, null, response);
    return response;
  };
  apiClient.defaults.adapter = adapter;
  return {
    requests,
    violations,
    restore: () => {
      apiClient.defaults.adapter = original;
    },
  };
}
