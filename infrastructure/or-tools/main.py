from fastapi import FastAPI
from .models import SeatingRequest, SeatingResponse
from .solver import optimize_seating

app = FastAPI(title='GP-ECSAAMS OR-Tools Service', version='1.0.0')


@app.get('/health')
def health_check() -> dict[str, str]:
    return {'status': 'ok'}


@app.post('/optimize/seating', response_model=SeatingResponse)
def optimize_seating_endpoint(request: SeatingRequest) -> SeatingResponse:
    return optimize_seating(request)
