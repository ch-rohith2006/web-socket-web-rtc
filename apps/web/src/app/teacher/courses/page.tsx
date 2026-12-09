
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  BookOpen,
  Plus,
  Search,
  Users,
  Clock,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";

import { client } from "../../../utils/orpc";

type Course = {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  category: string | null;
  level: string | null;
  price: number;
  isPublished: boolean;
  studentCount: number;
  lessonCount: number | null;
  durationWeeks: number | null;
  progressPercentage: number;
};

type CourseStatus = "all" | "published" | "draft";

const filters: { label: string; value: CourseStatus }[] = [
  { label: "All", value: "all" },
  { label: "Published", value: "published" },
  { label: "Draft", value: "draft" },
];

const categoryColors = [
  "bg-blue-100 text-blue-700",
  "bg-purple-100 text-purple-700",
  "bg-emerald-100 text-emerald-700",
  "bg-orange-100 text-orange-700",
  "bg-pink-100 text-pink-700",
];

export default function TeacherCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);

  const [overview, setOverview] = useState({
    totalCourses: 0,
    totalStudents: 0,
    publishedCourses: 0,
  });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CourseStatus>("all");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCourses, setTotalCourses] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchCourses() {
      setLoading(true);
      setError("");

      try {
        const result = await client.teacher.courses.list({
          search: search.trim() || undefined,
          status: filter,
          page,
          limit: 9,
        });

        if (cancelled) return;

        setCourses(result.courses);
        setOverview(result.overview);
        setTotalPages(result.pagination.totalPages);
        setTotalCourses(result.pagination.totalCourses);
      } catch (err) {
        if (cancelled) return;

        console.error("Failed to fetch teacher courses:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load courses. Please try again."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCourses();

    return () => {
      cancelled = true;
    };
  }, [search, filter, page, retryCount]);

  function getCategoryColor(category: string | null) {
    if (!category) return "bg-slate-100 text-slate-700";

    const index = category
      .split("")
      .reduce((total, char) => total + char.charCodeAt(0), 0);

    return categoryColors[index % categoryColors.length];
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Teacher Workspace
            </p>

            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Courses
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Create, organize and manage your learning courses.
            </p>
          </div>

          <Link
            href="/teacher/courses/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Create Course
          </Link>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Courses"
            value={overview.totalCourses}
            icon={<BookOpen size={21} />}
            color="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="Total Students"
            value={overview.totalStudents}
            icon={<Users size={21} />}
            color="bg-purple-50 text-purple-600"
          />

          <StatCard
            title="Published Courses"
            value={overview.publishedCourses}
            icon={<GraduationCap size={21} />}
            color="bg-emerald-50 text-emerald-600"
          />
        </div>

        {/* Search and Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search courses..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setFilter(item.value);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    filter === item.value
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Course List */}
        <div>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Your Courses
            </h2>

            <p className="text-sm text-slate-500">
              {totalCourses} courses found
            </p>
          </div>

          {/* Loading */}
          {loading && (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

              <p className="mt-4 text-sm text-slate-500">
                Loading your courses...
              </p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
              <p className="font-semibold text-red-700">
                Failed to load courses
              </p>

              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-4 rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && courses.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
              <BookOpen
                className="mx-auto text-slate-400"
                size={36}
              />

              <h3 className="mt-4 font-semibold text-slate-800">
                No courses found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Create your first course or try another search.
              </p>

              <Link
                href="/teacher/courses/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Create Course
              </Link>
            </div>
          )}

          {/* Course Cards */}
          {!loading && !error && courses.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  {/* Thumbnail */}
                  <div className="flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 to-blue-100">
                    {course.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={course.thumbnail}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen
                        size={48}
                        className="text-blue-400"
                      />
                    )}
                  </div>

                  <div className="space-y-4 p-5">
                    {/* Category and Status */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${getCategoryColor(course.category)}`}
                      >
                        {course.category || "Uncategorized"}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          course.isPublished
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-orange-700"
                        }`}
                      >
                        {course.isPublished ? "Published" : "Draft"}
                      </span>
                    </div>

                    {/* Course Details */}
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {course.title}
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                        {course.description || "No description available."}
                      </p>
                    </div>

                    {/* Course Statistics */}
                    <div className="flex flex-wrap gap-4 border-y border-slate-100 py-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Users size={15} />
                        {course.studentCount} Students
                      </span>

                      <span className="flex items-center gap-1.5">
                        <BookOpen size={15} />
                        {course.lessonCount ?? 0} Lessons
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Clock size={15} />
                        {course.durationWeeks
                          ? `${course.durationWeeks} weeks`
                          : "Not set"}
                      </span>
                    </div>

                    {/* Course Completion */}
                    <div>
                      <div className="mb-2 flex justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          Course completion
                        </span>

                        <span className="font-semibold text-slate-900">
                          {course.progressPercentage}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${course.progressPercentage}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Price */}
                    <p className="text-sm font-semibold text-slate-700">
                      {course.price === 0
                        ? "Free Course"
                        : `₹${course.price.toLocaleString("en-IN")}`}
                    </p>

                    {/* Manage Course */}
                    <Link
                      href={`/teacher/courses/${course.id}` as Route}
                      className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      Manage Course
                      <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`rounded-xl p-3 ${color}`}>
        {icon}
      </div>

      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}
