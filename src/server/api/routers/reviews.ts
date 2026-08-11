import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";

const reviewInput = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(12, "Tell us a little more.").max(600),
  role: z.string().trim().max(60).optional(),
});

/** Shape the landing page consumes. Never leaks email or user id. */
function toPublicReview(review: {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  role: string | null;
  createdAt: Date;
  user: { name: string };
}) {
  const [first = "", second = ""] = review.user.name.trim().split(/\s+/);

  return {
    id: review.id,
    rating: review.rating,
    title: review.title,
    body: review.body,
    role: review.role,
    createdAt: review.createdAt,
    // "Anurag S." — enough to feel human, not enough to identify anyone.
    author: second ? `${first} ${second.charAt(0).toUpperCase()}.` : first,
  };
}

export type PublicReview = ReturnType<typeof toPublicReview>;

export const reviewsRouter = createTRPCRouter({
  /**
   * Top-rated reviews for the landing marquee. Public — the landing page is
   * reachable signed out, so this must not require a session.
   */
  listTop: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(24).default(12) }).optional())
    .query(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();

      const reviews = await prisma.review.findMany({
        where: { rating: { gte: 4 } },
        orderBy: [
          { featured: "desc" },
          { rating: "desc" },
          { createdAt: "desc" },
        ],
        take: input?.limit ?? 12,
        include: { user: { select: { name: true } } },
      });

      return reviews.map(toPublicReview);
    }),

  list: publicProcedure
    .input(
      z
        .object({
          limit: z.number().int().min(1).max(50).default(20),
          offset: z.number().int().min(0).default(0),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();

      const [reviews, total] = await Promise.all([
        prisma.review.findMany({
          orderBy: { createdAt: "desc" },
          take: input?.limit ?? 20,
          skip: input?.offset ?? 0,
          include: { user: { select: { name: true } } },
        }),
        prisma.review.count(),
      ]);

      return { reviews: reviews.map(toPublicReview), total };
    }),

  stats: publicProcedure.query(async ({ ctx }) => {
    const prisma = await ctx.getPrisma();

    const [aggregate, total] = await Promise.all([
      prisma.review.aggregate({ _avg: { rating: true } }),
      prisma.review.count(),
    ]);

    return {
      average: aggregate._avg.rating ?? 0,
      total,
    };
  }),

  /** The signed-in user's own review, so the form can prefill for editing. */
  mine: protectedProcedure.query(async ({ ctx }) => {
    const prisma = await ctx.getPrisma();

    return prisma.review.findUnique({
      where: { userId: ctx.session.user.id },
    });
  }),

  /** One review per user — resubmitting edits in place instead of duplicating. */
  submit: protectedProcedure
    .input(reviewInput)
    .mutation(async ({ ctx, input }) => {
      const prisma = await ctx.getPrisma();
      const userId = ctx.session.user.id;

      const data = {
        rating: input.rating,
        title: input.title || null,
        body: input.body,
        role: input.role || null,
      };

      const review = await prisma.review.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
      });

      await prisma.auditLog.create({
        data: {
          userId,
          action: "REVIEW_SUBMITTED",
          details: { reviewId: review.id, rating: review.rating },
        },
      });

      return review;
    }),

  remove: protectedProcedure.mutation(async ({ ctx }) => {
    const prisma = await ctx.getPrisma();

    await prisma.review.deleteMany({
      where: { userId: ctx.session.user.id },
    });

    return { success: true };
  }),
});
