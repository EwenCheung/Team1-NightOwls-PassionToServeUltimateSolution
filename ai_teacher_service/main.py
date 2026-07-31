from fastapi import FastAPI

from ai_teacher_service.schemas import CoursesResponse
from ai_teacher_service.courses import get_courses

app = FastAPI()


@app.get("/courses", response_model=CoursesResponse)
def list_courses():
    return {"courses": get_courses()}
