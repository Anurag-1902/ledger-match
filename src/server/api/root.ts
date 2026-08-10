import { authRouter } from "./routers/auth";
import { usersRouter } from "./routers/users";
import { reconciliationRouter } from "./routers/reconciliation";
import { auditRouter } from "./routers/audit";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  users: usersRouter,
  reconciliation: reconciliationRouter,
  audit: auditRouter,
});

export type AppRouter = typeof appRouter;
