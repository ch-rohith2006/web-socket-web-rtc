
export const redisKeys = {
  // Student
  student: (id: string) => `student:${id}`,

  // Instructor
  instructor: (id: string) => `instructor:${id}`,

  // Courses
  course: (id: string) => `course:${id}`,
  courses: "courses:all",

    // Quizzes
    quiz:(quizId: string) =>  `quiz:${quizId}`,
    quizzes: "quizzes:all",

  // Enrollment
  enrollment: (studentId: string, courseId: string) =>
    `enrollment:${studentId}:${courseId}`,

  // Learning progress
  progress: (studentId: string, courseId: string) =>
    `progress:${studentId}:${courseId}`,

  // Dashboard
  dashboard: (studentId: string) =>
    `dashboard:${studentId}`,
};
