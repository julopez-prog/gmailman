import { handleLogout } from '../_lib/broker.js';

export function onRequest(context) {
  return handleLogout(context.request, context.env);
}
