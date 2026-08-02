import { sql } from "./db.js";
import { HttpError } from "./HttpError.js";
import {
  getTranscriptSegments,
  isTranscriptUnavailableError,
} from "./youtubeTranscript.js";

const CACHE_LANGUAGE = "en";

export async function getCourseTranscriptSegments(courseId, { refresh = false } = {}) {
  const courses = await sql`
    SELECT course_id, youtube_video_id
    FROM courses
    WHERE course_id = ${courseId};
  `;
  if (courses.length === 0) throw new HttpError(404, "Course not found");

  const course = courses[0];
  if (!refresh) {
    const cached = await sql`
      SELECT segments
      FROM course_transcripts
      WHERE course_id = ${course.course_id}
        AND language = ${CACHE_LANGUAGE}
        AND youtube_video_id = ${course.youtube_video_id};
    `;
    if (cached.length > 0 && Array.isArray(cached[0].segments) && cached[0].segments.length > 0) {
      return cached[0].segments;
    }
  }

  let segments;
  try {
    segments = await getTranscriptSegments(course.youtube_video_id, {
      language: CACHE_LANGUAGE,
      allowLanguageFallback: true,
    });
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      message: "YouTube transcript fetch failed",
      courseId: Number(course.course_id),
      youtubeVideoId: course.youtube_video_id,
      errorName: error?.constructor?.name,
      error: error?.message,
    }));

    if (isTranscriptUnavailableError(error)) {
      throw new HttpError(422, "This video doesn't have captions available.");
    }
    throw new HttpError(503, "The transcript provider is temporarily unavailable.");
  }

  await sql`
    INSERT INTO course_transcripts
      (course_id, youtube_video_id, language, segments, fetched_at)
    VALUES
      (${course.course_id}, ${course.youtube_video_id}, ${CACHE_LANGUAGE}, ${sql.json(segments)}, now())
    ON CONFLICT (course_id, language) DO UPDATE
      SET youtube_video_id = EXCLUDED.youtube_video_id,
          segments = EXCLUDED.segments,
          fetched_at = now();
  `;

  return segments;
}

export async function getCourseTranscriptText(courseId) {
  const segments = await getCourseTranscriptSegments(courseId);
  return segments.map((segment) => segment.text).join(" ");
}
