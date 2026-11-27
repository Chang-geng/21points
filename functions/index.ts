import { createDatabaseClient, createSiteContext, errorResponse, BackendError } from './_qoder/backend.mjs';
import { application } from './routes.ts';

const handle = application({ db: createDatabaseClient(), BackendError });

Deno.serve(async (request: Request) => {
  let context: { request: Request; requestId?: string } | undefined;
  try {
    context = createSiteContext(request);
    return await handle(context);
  } catch (error) {
    return errorResponse(error, context?.requestId);
  }
});
