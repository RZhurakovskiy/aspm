import axios from 'axios';

class DemoResponse {
  constructor(status, body) {
    this.status = status;
    this.body = body;
  }
}

export function respond(status, body) {
  return new DemoResponse(status, body);
}

export function failure(status, message, details) {
  return respond(status, { message, ...details });
}

export function toAxiosResponse(result, config) {
  const { status, body } = result instanceof DemoResponse ? result : respond(200, result);
  const response = { config, status, statusText: '', headers: {}, data: body };
  if (config.validateStatus && !config.validateStatus(status)) {
    const code = status >= 500 ? axios.AxiosError.ERR_BAD_RESPONSE : axios.AxiosError.ERR_BAD_REQUEST;
    throw new axios.AxiosError(body?.message, code, config, null, response);
  }
  return response;
}

export const equalId = (left, right) => String(left) === String(right);
export const find = (items, id) => items.find((item) => equalId(item.id, id));
export const nextId = (items) => Math.max(0, ...items.map((item) => Number(item.id))) + 1;
export const success = (message = 'Успешно') => ({ message });
export const DEMO_USER_ID = 801;
