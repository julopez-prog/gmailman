import { handleSend } from '../_lib/broker.js';

export function onRequest(context) {
  return handleSend(context.request, context.env);
}
