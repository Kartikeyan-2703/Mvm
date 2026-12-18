export class RequestError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function ensure(valid, status = 400, message = 'Invalid request') {
  if (!valid) throw new RequestError(status, message);
}
