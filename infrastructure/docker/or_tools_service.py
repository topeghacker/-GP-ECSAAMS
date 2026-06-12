from fastapi import FastAPI
from pydantic import BaseModel, Field
import uvicorn

app = FastAPI(title='GP-ECSAAMS OR-Tools Service', version='1.0.0')


class SeatingRequest(BaseModel):
    examinationId: str = Field(..., min_length=1)
    roomId: str = Field(..., min_length=1)
    candidates: list[str] = Field(default_factory=list)


@app.get('/health')
async def health() -> dict[str, str]:
    return {'status': 'ok'}


@app.post('/optimize/seating')
async def optimize(payload: SeatingRequest) -> dict[str, object]:
    return {
        'status': 'accepted',
        'algorithm': 'cp-sat-ready',
        'examinationId': payload.examinationId,
        'roomId': payload.roomId,
        'candidateCount': len(payload.candidates),
    }


if __name__ == '__main__':
    uvicorn.run(app, host='0.0.0.0', port=8001)
