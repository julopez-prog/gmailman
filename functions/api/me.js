import { handleMe } from '../_lib/broker.js';

export function onRequest(context) {
  return handleMe(context.request, context.env);
}
