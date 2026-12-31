'use strict';

const http = require('http');
const { PassThrough } = require('stream');

module.exports = class ServerlessRequest extends http.IncomingMessage {
  constructor({ method, url, headers, body, remoteAddress }) {
    // Create a real readable socket for IncomingMessage instead of a stub.
    const socket = new PassThrough();
    socket.encrypted = true;
    socket.remoteAddress = remoteAddress;
    socket.address = () => ({ port: 443 });

    super(socket);

    if (typeof headers['content-length'] === 'undefined') {
      headers['content-length'] = Buffer.byteLength(body);
    }

    Object.assign(this, {
      complete: true,
      httpVersion: '1.1',
      httpVersionMajor: '1',
      httpVersionMinor: '1',
      method,
      headers,
      body,
      url,
    });

    // Make the request stream readable by pushing the body when consumed.
    this._read = () => {
      if (typeof body !== 'undefined' && body !== null) {
        this.push(body);
      }
      this.push(null);
    };

    // If there's no body, emit 'end' on next tick so on-finished(req) fires
    // even when no one consumes the stream.
    if (!body || Buffer.byteLength(body) === 0) {
      setImmediate(() => this.emit('end'));
    }
  }

  // Defined on the prototype, not the instance, so that it does not shadow the
  // `ip` getter that Express adds, which respects the `trust proxy` setting.
  get ip() {
    return this.socket.remoteAddress;
  }

  set ip(value) {
    Object.defineProperty(this, 'ip', {
      value,
      configurable: true,
      enumerable: true,
      writable: true,
    });
  }
};
