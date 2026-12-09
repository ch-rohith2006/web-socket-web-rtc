
"use client";

import { useState } from "react";
import Link from "next/link";

export default function CreateCoursePage() {
  const [form, setForm] = useState({
    title: "",
    slug: "",
    description: "",
    thumbnail: "",
    category: "",
    level: "",
    price: "0",
    isPublished: false,
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(
    field: keyof typeof form,
    value: string | boolean
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleTitleChange(value: string) {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    setForm((previous) => ({
      ...previous,
      title: value,
      slug,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
    publish: boolean
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Please enter a course title.");
      return;
    }

    if (!form.category.trim()) {
      setError("Please enter a course category.");
      return;
    }

    if (!form.level) {
      setError("Please select a course level.");
      return;
    }

    if (Number(form.price) < 0 || !Number.isFinite(Number(form.price))) {
      setError("Please enter a valid course price.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Backend API connection will be added here.
      // The database course fields are:
      // title, slug, description, thumbnail, category,
      // level, price, isPublished.

      const courseData = {
        ...form,
        price: Math.round(Number(form.price)),
        isPublished: publish,
      };

      console.log("Course data:", courseData);

      setSuccess(
        publish
          ? "Course details are ready to publish. Backend connection is not configured yet."
          : "Course details are ready to save as a draft. Backend connection is not configured yet."
      );
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-gray-700";

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <Link
            href="/teacher/courses"
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
          >
            <span>←</span>
            Back to My Courses
          </Link>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-sm font-medium text-blue-600">
                Teacher Workspace
              </p>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Create Course
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                Add course information and create your new learning experience.
              </p>
            </div>

            <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              New Course
            </div>
          </div>
        </div>

        <form
          onSubmit={(event) => handleSubmit(event, true)}
          className="space-y-6"
        >
          {/* Basic Information */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">
                Basic Information
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Enter the basic details of your course.
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <label className={labelClass}>
                  Course Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Full Stack Web Development"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Course URL Slug</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => updateField("slug", e.target.value)}
                  placeholder="full-stack-web-development"
                  className={inputClass}
                />
                <p className="mt-2 text-xs text-gray-400">
                  Automatically generated from your course title. You can edit it.
                </p>
              </div>

              <div>
                <label className={labelClass}>Course Description</label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) =>
                    updateField("description", e.target.value)
                  }
                  placeholder="Describe what students will learn in this course..."
                  className={`${inputClass} resize-y`}
                />
              </div>
            </div>
          </section>

          {/* Course Details */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">
                Course Details
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Choose the category, level, and price.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Category <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) =>
                    updateField("category", e.target.value)
                  }
                  placeholder="e.g. Development"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Course Level <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.level}
                  onChange={(e) => updateField("level", e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Select course level</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="All Levels">All Levels</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Course Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
                <p className="mt-2 text-xs text-gray-400">
                  Enter 0 for a free course.
                </p>
              </div>
            </div>
          </section>

          {/* Thumbnail */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 border-b border-gray-100 pb-4">
              <h2 className="text-lg font-bold text-gray-900">
                Course Thumbnail
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Add an image URL to represent your course.
              </p>
            </div>

            <div>
              <label className={labelClass}>Thumbnail Image URL</label>
              <input
                type="url"
                value={form.thumbnail}
                onChange={(e) =>
                  updateField("thumbnail", e.target.value)
                }
                placeholder="https://example.com/course-image.jpg"
                className={inputClass}
              />

              {form.thumbnail && (
                <div className="mt-4">
                  <p className="mb-2 text-sm font-medium text-gray-600">
                    Image Preview
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.thumbnail}
                    alt="Course thumbnail preview"
                    className="h-48 w-full rounded-lg border border-gray-200 object-cover sm:w-80"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    onLoad={(e) => {
                      e.currentTarget.style.display = "block";
                    }}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Publishing */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-gray-900">
              Publishing
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Save your course as a draft or publish it.
            </p>

            <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-semibold text-gray-800">
                {form.isPublished ? "Ready to publish" : "Draft course"}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {form.isPublished
                  ? "Your course will be marked as published when submitted."
                  : "You can save this course as a draft and publish it later."}
              </p>
              <label className="mt-4 flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    updateField("isPublished", e.target.checked)
                  }
                  className="h-4 w-4 accent-blue-600"
                />
                <span className="text-sm font-medium text-gray-700">
                  Publish course
                </span>
              </label>
            </div>
          </section>

          {/* Messages */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse justify-end gap-3 pb-8 sm:flex-row">
            <Link
              href="/teacher/courses"
              className="rounded-lg border border-gray-300 bg-white px-6 py-3 text-center text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Cancel
            </Link>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={(event) => {
                const formElement = event.currentTarget.form;
                if (!formElement) return;

                setForm((previous) => ({
                  ...previous,
                  isPublished: false,
                }));

                const formData = new FormData(formElement);
                void formData;

                handleSubmit(
                  {
                    preventDefault: () => {},
                  } as React.FormEvent<HTMLFormElement>,
                  false
                );
              }}
              className="rounded-lg border border-blue-600 px-6 py-3 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
            >
              Save as Draft
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              onClick={() =>
                setForm((previous) => ({
                  ...previous,
                  isPublished: true,
                }))
              }
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Publish Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
