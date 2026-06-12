from typing import List
from pydantic import BaseModel, Field


class Student(BaseModel):
    id: str
    grade: str
    section: str
    siblingIds: List[str] = Field(default_factory=list)
    examNumber: str | None = None


class Seat(BaseModel):
    id: str
    row: int
    col: int
    status: str = 'active'
    seatNumber: str | None = None


class Constraints(BaseModel):
    separateSection: bool = True
    separateSiblings: bool = True
    gradeMixing: bool = True
    minDistance: int = 2


class SeatingRequest(BaseModel):
    students: List[Student]
    seats: List[Seat]
    constraints: Constraints


class Assignment(BaseModel):
    studentId: str
    seatId: str


class Stats(BaseModel):
    utilization: float
    violations: int
    score: int


class SeatingResponse(BaseModel):
    assignments: List[Assignment]
    stats: Stats
    feasible: bool
