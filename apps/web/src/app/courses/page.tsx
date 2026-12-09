
"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/utils/orpc";

type CourseStatus = "all" | "published" | "draft";

export default function TeacherCoursesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CourseStatus>("all");
  const [page, setPage] = useState(1);

  const limit = 9;

  // Fetch real courses from the backend.
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery(
    orpc.teacher.courses.list.queryOptions({
      input: {
        search: search.trim() || undefined,
        status,
        page,
        limit,
      },
    })
  );

  const overview = data?.overview;
  const courses = data?.courses ?? [];
  const pagination = data?.pagination;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Teacher Workspace
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              My Courses
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, organize and manage your courses.
            </p>
          </div>

          <Link
            href="/teacher/courses/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <span className="text-lg">+</span>
            Create Course
          </Link>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Courses"
            value={overview?.totalCourses ?? 0}
            icon="📚"
            color="blue"
          />

          <StatCard
            title="Total Students"
            value={overview?.totalStudents ?? 0}
            icon="👨‍🎓"
            color="purple"
          />

          <StatCard
            title="Published Courses"
            value={overview?.publishedCourses ?? 0}
            icon="🎓"
            color="green"
          />
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="relative w-full sm:max-w-md">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-slate-400">
              ⌕
            </span>

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search courses..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { label: "All", value: "all" },
                { label: "Published", value: "published" },
                { label: "Draft", value: "draft" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setStatus(item.value);
                  setPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  status === item.value
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Course List Heading */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Your Courses
          </h2>

          <span className="text-sm text-slate-500">
            {pagination?.totalCourses ?? 0} courses found
          </span>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
            <p className="mt-4 text-sm text-slate-500">
              Loading your courses...
            </p>
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="font-semibold text-red-600">
              Failed to load courses
            </p>

            <p className="mt-2 text-sm text-slate-500">
              {error.message}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Course Cards */}
        {!isLoading && !isError && courses.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {courses.map((course) => (
              <div
                key={course.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {/* Thumbnail */}
                {course.thumbnail ? (
                  <div className="h-36 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-36 items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
                    <span className="text-5xl">📚</span>
                  </div>
                )}

                <div className="space-y-4 p-5">

                  {/* Category and Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                      {course.category || "Uncategorized"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        course.isPublished
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {course.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>

                  {/* Title */}
                  <div>
                    <h3 className="line-clamp-2 font-bold text-slate-900">
                      {course.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                      {course.description || "No description added yet."}
                    </p>
                  </div>

                  {/* Course Information */}
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span>
                      👨‍🎓 {course.studentCount} Students
                    </span>

                    <span>
                      📖 {course.lessonCount ?? "—"} Lessons
                    </span>

                    <span>
                      💰 {course.price === 0 ? "Free" : course.price}
                    </span>
                  </div>

                  {/* Progress */}
                  <div>
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        Student progress
                      </span>

                      <span className="font-semibold text-slate-700">
                        {course.progressPercentage}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{
                          width: `${course.progressPercentage}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Manage Button */}
                  <Link
                    href={`/teacher/courses/${course.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Manage Course
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && courses.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="text-5xl">📚</div>

            <h3 className="mt-4 font-semibold text-slate-800">
              No courses found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              You haven't created any courses matching this search.
            </p>

            <Link
              href="/teacher/courses/create"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              + Create Your First Course
            </Link>
          </div>
        )}

        {/* Pagination */}
        {!isLoading &&
          !isError &&
          pagination &&
          pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
      </div>
    </div>
  );
}

// Statistics Card
function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: string;
  color: "blue" | "purple" | "green";
}) {
  const colors = {
    blue: "bg-blue-50",
    purple: "bg-purple-50",
    green: "bg-emerald-50",
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${colors[color]}`}
      >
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
