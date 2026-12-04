// Card #49: runs the shared test server on the folder named by the first argument and prints its URL.
// Started by site.js's serveInChild(); it runs until killed.
import { serve } from '../kit-build.js';

const server = await serve(process.argv[2]);
process.stdout.write(`${server.url}\n`);
