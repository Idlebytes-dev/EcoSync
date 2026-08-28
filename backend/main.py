from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import TypeAdapter

from backend.schemas import GridTelemetryItem, ScheduleRequest, ScheduleResponse
from backend.solver import optimize_schedule

# Carrega e valida a telemetria da rede uma única vez na inicialização
DATA_PATH = Path(__file__).parent / "data" / "grid_telemetry.json"

_telemetry_adapter = TypeAdapter(list[GridTelemetryItem])
with open(DATA_PATH, "r", encoding="utf-8") as f:
    GRID_TELEMETRY: list[GridTelemetryItem] = _telemetry_adapter.validate_json(f.read())

app = FastAPI(
    title="EcoSync API",
    version="1.0.0",
    description="Carbon-Aware Workload Scheduler Backend API",
)

# Habilita o CORS para integração com o frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def health_check() -> dict[str, str]:
    """Verificação de saúde (health check) e metadados da API."""
    return {
        "status": "healthy",
        "service": "EcoSync API",
        "version": "1.0.0",
    }


@app.get("/api/grid-telemetry", response_model=list[GridTelemetryItem], tags=["Telemetry"])
def get_grid_telemetry() -> list[GridTelemetryItem]:
    """Retorna a telemetria de 24 horas da rede com intensidade de carbono e tarifas."""
    return GRID_TELEMETRY


@app.post("/api/schedule", response_model=ScheduleResponse, tags=["Scheduler"])
def schedule_workload(request: ScheduleRequest) -> ScheduleResponse:
    """
    Calcula o agendamento ótimo considerando emissões de carbono dentro da janela limite,
    comparando as emissões de carbono e tarifas elétricas entre o agendamento imediato e o ótimo.
    """
    return optimize_schedule(request, GRID_TELEMETRY)