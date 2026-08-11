import { authRouter } from "./routers/auth";
import { usersRouter } from "./routers/users";
import { reconciliationRouter } from "./routers/reconciliation";
import { auditRouter } from "./routers/audit";
import { reviewsRouter } from "./routers/reviews";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  users: usersRouter,
  reconciliation: reconciliationRouter,
  audit: auditRouter,
  reviews: reviewsRouter,
});

export type AppRouter = typeof appRouter;
