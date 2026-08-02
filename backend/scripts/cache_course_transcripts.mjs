import { sql } from "../helpers/db.js";
import { getCourseTranscriptSegments } from "../helpers/courseTranscript.js";

const courses = await sql`
  SELECT course_id, title, youtube_video_id
  FROM courses
  ORDER BY course_id;
`;

let cached = 0;
const failures = [];

try {
  for (const course of courses) {
    try {
      const segments = await getCourseTranscriptSegments(course.course_id, { refresh: true });
      cached += 1;
      console.log(`cached course ${course.course_id}: ${segments.length} segments`);
    } catch (error) {
      failures.push({
        courseId: Number(course.course_id),
        youtubeVideoId: course.youtube_video_id,
        error: error.message,
      });
      console.error(`failed course ${course.course_id}: ${error.message}`);
    }
  }
} finally {
  await sql.end();
}

console.log(JSON.stringify({ total: courses.length, cached, failed: failures.length, failures }));
if (failures.length > 0) process.exitCode = 1;
