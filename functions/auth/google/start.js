import { handleStart } from '../../_lib/broker.js';

export function onRequest(context) {
  return handleStart(context.request, context.env);
}
