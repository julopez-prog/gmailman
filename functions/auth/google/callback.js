import { handleCallback } from '../../_lib/broker.js';

export function onRequest(context) {
  return handleCallback(context.request, context.env);
}
