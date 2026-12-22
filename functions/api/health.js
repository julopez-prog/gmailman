import { handleHealth } from '../_lib/broker.js';

export function onRequest(context) {
  return handleHealth(context.request, context.env);
}
