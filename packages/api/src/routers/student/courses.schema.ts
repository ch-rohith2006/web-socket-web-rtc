import { z } from "zod";

export const coursesInputSchema = z.object({
  search: z.string().trim().max(100).default(""),
  category: z.string().trim().optional(),

  level: z.enum([
    "beginner",
    "intermediate",
    "advanced",
  ]).optional(),

  sortBy: z.enum([
    "newest",
    "oldest",
    "rating",
    "title",
    "price-low",
    "price-high",
  ]).default("newest"),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(9),
});
export const coursesResponseSchema = z.object({
  categories: z.array(
    z.object({
      name: z.string(),
      count: z.number(),
    })
  ),
courses: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      description: z.string().nullable(),
      thumbnail: z.string().nullable(),
      category: z.string().nullable(),
      level: z.string().nullable(),
      price: z.number(),
      rating: z.number(),
      badge: z.string().nullable(),
      totalLessons: z.number(),
      durationHours: z.number(),
      studentCount: z.number(),
      instructor: z.object({
        id: z.string(),
        name: z.string(),
        image: z.string().nullable(),
      }),

      createdAt: z.string(),
    })
  ),

  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    totalCourses: z.number(),
    totalPages: z.number(),
  }),
});

export type CoursesInput = z.infer<typeof coursesInputSchema>;
export type CoursesResponse = z.infer<typeof coursesResponseSchema>;