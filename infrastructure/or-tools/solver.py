from __future__ import annotations

from collections import defaultdict
from math import fabs
from ortools.sat.python import cp_model
from .models import SeatingRequest, SeatingResponse, Assignment, Stats


def optimize_seating(request: SeatingRequest) -> SeatingResponse:
    active_seats = [seat for seat in request.seats if seat.status == 'active']
    if len(active_seats) < len(request.students):
        return SeatingResponse(assignments=[], stats=Stats(utilization=0.0, violations=1, score=0), feasible=False)

    model = cp_model.CpModel()
    students = request.students
    seats = active_seats
    assign = {}
    for student_index, _ in enumerate(students):
        for seat_index, _ in enumerate(seats):
            assign[(student_index, seat_index)] = model.NewBoolVar(f'assign_{student_index}_{seat_index}')

    for student_index, _ in enumerate(students):
        model.Add(sum(assign[(student_index, seat_index)] for seat_index, _ in enumerate(seats)) == 1)

    for seat_index, _ in enumerate(seats):
        model.Add(sum(assign[(student_index, seat_index)] for student_index, _ in enumerate(students)) <= 1)

    adjacent_pairs = []
    for left_index, left_seat in enumerate(seats):
        for right_index, right_seat in enumerate(seats):
            if left_index >= right_index:
                continue
            distance = abs(left_seat.row - right_seat.row) + abs(left_seat.col - right_seat.col)
            if distance == 1:
                adjacent_pairs.append((left_index, right_index))

    if request.constraints.separateSection:
        for left_student_index, left_student in enumerate(students):
            for right_student_index, right_student in enumerate(students):
                if left_student_index >= right_student_index:
                    continue
                if left_student.section != right_student.section:
                    continue
                for left_seat_index, right_seat_index in adjacent_pairs:
                    model.Add(assign[(left_student_index, left_seat_index)] + assign[(right_student_index, right_seat_index)] <= 1)
                    model.Add(assign[(left_student_index, right_seat_index)] + assign[(right_student_index, left_seat_index)] <= 1)

    if request.constraints.separateSiblings:
        student_lookup = {student.id: index for index, student in enumerate(students)}
        for student_index, student in enumerate(students):
            for sibling_id in student.siblingIds:
                sibling_index = student_lookup.get(sibling_id)
                if sibling_index is None or sibling_index <= student_index:
                    continue
                for left_seat_index, left_seat in enumerate(seats):
                    for right_seat_index, right_seat in enumerate(seats):
                        distance = abs(left_seat.row - right_seat.row) + abs(left_seat.col - right_seat.col)
                        if distance < request.constraints.minDistance:
                            model.Add(assign[(student_index, left_seat_index)] + assign[(sibling_index, right_seat_index)] <= 1)

    seat_row_groups = defaultdict(list)
    for seat_index, seat in enumerate(seats):
        seat_row_groups[seat.row].append(seat_index)

    row_diversity_bools = []
    if request.constraints.gradeMixing:
        grades = sorted({student.grade for student in students})
        for row, row_seat_indexes in seat_row_groups.items():
            del row
            for left_grade_index, left_grade in enumerate(grades):
                for right_grade in grades[left_grade_index + 1 :]:
                    pair_bool = model.NewBoolVar(f'row_grade_mix_{left_grade}_{right_grade}_{len(row_diversity_bools)}')
                    left_present = []
                    right_present = []
                    for student_index, student in enumerate(students):
                        for seat_index in row_seat_indexes:
                            if student.grade == left_grade:
                                left_present.append(assign[(student_index, seat_index)])
                            if student.grade == right_grade:
                                right_present.append(assign[(student_index, seat_index)])
                    if left_present and right_present:
                        model.Add(sum(left_present) >= 1).OnlyEnforceIf(pair_bool)
                        model.Add(sum(right_present) >= 1).OnlyEnforceIf(pair_bool)
                        row_diversity_bools.append(pair_bool)

    utilization_score = int((len(students) / len(seats)) * 1000)
    objective_terms = [utilization_score]
    if row_diversity_bools:
        objective_terms.extend(bool_var * 15 for bool_var in row_diversity_bools)
    model.Maximize(sum(objective_terms))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 30
    solver.parameters.num_search_workers = 8
    status = solver.Solve(model)

    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return SeatingResponse(assignments=[], stats=Stats(utilization=0.0, violations=1, score=0), feasible=False)

    assignments = []
    for student_index, student in enumerate(students):
        for seat_index, seat in enumerate(seats):
            if solver.Value(assign[(student_index, seat_index)]) == 1:
                assignments.append(Assignment(studentId=student.id, seatId=seat.id))
                break

    violations = _count_violations(assignments, students, seats, request)
    return SeatingResponse(
        assignments=assignments,
        stats=Stats(
            utilization=round(len(assignments) / len(seats), 2),
            violations=violations,
            score=int(solver.ObjectiveValue()),
        ),
        feasible=True,
    )


def _count_violations(assignments, students, seats, request: SeatingRequest) -> int:
    student_lookup = {student.id: student for student in students}
    seat_lookup = {seat.id: seat for seat in seats}
    violations = 0
    for index, assignment in enumerate(assignments):
        left_student = student_lookup[assignment.studentId]
        left_seat = seat_lookup[assignment.seatId]
        for next_assignment in assignments[index + 1 :]:
            right_student = student_lookup[next_assignment.studentId]
            right_seat = seat_lookup[next_assignment.seatId]
            distance = abs(left_seat.row - right_seat.row) + abs(left_seat.col - right_seat.col)
            if request.constraints.separateSection and left_student.section == right_student.section and distance == 1:
                violations += 1
            if request.constraints.separateSiblings and right_student.id in left_student.siblingIds and distance < request.constraints.minDistance:
                violations += 1
    return violations
