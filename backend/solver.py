"""
Módulo de otimização (solver) do EcoSync.

Fornece a lógica de otimização de agendamento por janela deslizante para carbono e custo
com suporte a rotação circular de 24 horas (módulo 24).
"""

from typing import Any, Union
from backend.schemas import (
    GridTelemetryItem,
    HourlySlotBreakdown,
    SavingsSummary,
    ScheduleRequest,
    ScheduleResponse,
    ScheduleWindowMetrics,
)


def _normalize_telemetry(
    grid_telemetry: list[Union[dict[str, Any], GridTelemetryItem, Any]]
) -> dict[int, dict[str, Any]]:
    """Indexa os itens de telemetria da rede pela hora (0-23)."""
    telemetry_map = {}
    for item in grid_telemetry:
        if isinstance(item, dict):
            hour = item["hour"]
            telemetry_map[hour] = item
        else:
            hour = getattr(item, "hour")
            telemetry_map[hour] = {
                "hour": hour,
                "carbon_intensity_g_kwh": getattr(item, "carbon_intensity_g_kwh"),
                "primary_source": getattr(item, "primary_source"),
                "tariff_brl_kwh": getattr(item, "tariff_brl_kwh"),
            }
    return telemetry_map


def _evaluate_window(
    start_offset: int,
    request: ScheduleRequest,
    telemetry_map: dict[int, dict[str, Any]],
) -> ScheduleWindowMetrics:
    """Avalia as métricas de carbono e custo para uma janela de execução candidata."""
    start_hour = (request.current_hour + start_offset) % 24
    end_hour = (start_hour + request.duration_hours) % 24

    hourly_breakdown: list[HourlySlotBreakdown] = []
    total_carbon_g = 0.0
    total_cost_brl = 0.0
    total_intensity = 0.0

    for i in range(request.duration_hours):
        slot_hour = (start_hour + i) % 24
        telemetry = telemetry_map.get(slot_hour, {
            "hour": slot_hour,
            "carbon_intensity_g_kwh": 0.0,
            "primary_source": "Desconhecida",
            "tariff_brl_kwh": 0.0,
        })

        carbon_intensity = float(telemetry["carbon_intensity_g_kwh"])
        tariff = float(telemetry["tariff_brl_kwh"])
        primary_source = str(telemetry["primary_source"])

        # Cálculos horários (duração de 1 hora por intervalo)
        slot_carbon_g = request.estimated_power_kw * carbon_intensity
        slot_cost_brl = request.estimated_power_kw * tariff

        total_carbon_g += slot_carbon_g
        total_cost_brl += slot_cost_brl
        total_intensity += carbon_intensity

        hourly_breakdown.append(
            HourlySlotBreakdown(
                hour=slot_hour,
                primary_source=primary_source,
                carbon_intensity_g_kwh=round(carbon_intensity, 2),
                tariff_brl_kwh=round(tariff, 4),
                hourly_carbon_g=round(slot_carbon_g, 2),
                hourly_cost_brl=round(slot_cost_brl, 2),
            )
        )

    avg_intensity = (
        total_intensity / request.duration_hours if request.duration_hours > 0 else 0.0
    )

    return ScheduleWindowMetrics(
        start_hour=start_hour,
        end_hour=end_hour,
        delay_hours=start_offset,
        total_carbon_g=round(total_carbon_g, 2),
        total_cost_brl=round(total_cost_brl, 2),
        avg_carbon_intensity_g_kwh=round(avg_intensity, 2),
        hourly_breakdown=hourly_breakdown,
    )


def optimize_schedule(
    request: ScheduleRequest,
    grid_telemetry: list[Union[dict[str, Any], GridTelemetryItem, Any]],
) -> ScheduleResponse:
    """
    Encontra a janela ótima de início de execução minimizando as emissões totais de carbono,
    utilizando custo financeiro e horário de início como critérios de desempate secundários.
    """
    telemetry_map = _normalize_telemetry(grid_telemetry)

    # 1. Agendamento Imediato (k = 0)
    immediate_metrics = _evaluate_window(0, request, telemetry_map)

    # 2. Busca por Janela Deslizante: deslocamentos k em [0, prazo - duração]
    max_offset = request.deadline_hours_from_now - request.duration_hours

    best_metrics = immediate_metrics
    for offset in range(max_offset + 1):
        candidate_metrics = _evaluate_window(offset, request, telemetry_map)
        
        # Objetivo principal: menor carbono; Secundário: menor custo; Terciário: início mais cedo
        is_better = (
            (candidate_metrics.total_carbon_g < best_metrics.total_carbon_g)
            or (
                candidate_metrics.total_carbon_g == best_metrics.total_carbon_g
                and candidate_metrics.total_cost_brl < best_metrics.total_cost_brl
            )
            or (
                candidate_metrics.total_carbon_g == best_metrics.total_carbon_g
                and candidate_metrics.total_cost_brl == best_metrics.total_cost_brl
                and candidate_metrics.delay_hours < best_metrics.delay_hours
            )
        )
        if is_better:
            best_metrics = candidate_metrics

    # 3. Cálculo de Economia
    carbon_saved_g = max(0.0, round(immediate_metrics.total_carbon_g - best_metrics.total_carbon_g, 2))
    cost_saved_brl = max(0.0, round(immediate_metrics.total_cost_brl - best_metrics.total_cost_brl, 2))

    carbon_saved_percent = (
        round((carbon_saved_g / immediate_metrics.total_carbon_g) * 100.0, 2)
        if immediate_metrics.total_carbon_g > 0
        else 0.0
    )

    cost_saved_percent = (
        round((cost_saved_brl / immediate_metrics.total_cost_brl) * 100.0, 2)
        if immediate_metrics.total_cost_brl > 0
        else 0.0
    )

    savings = SavingsSummary(
        carbon_saved_g=carbon_saved_g,
        carbon_saved_percent=carbon_saved_percent,
        cost_saved_brl=cost_saved_brl,
        cost_saved_percent=cost_saved_percent,
    )

    # 4. Geração da Mensagem de Recomendação em Português
    if best_metrics.delay_hours == 0 or (carbon_saved_g == 0.0 and cost_saved_brl == 0.0):
        recommendation_summary = (
            f"Execute a tarefa '{request.task_name}' imediatamente às {best_metrics.start_hour:02d}:00. "
            "A janela atual já é a opção mais eficiente em carbono."
        )
    else:
        dominant_sources = list(
            dict.fromkeys(slot.primary_source for slot in best_metrics.hourly_breakdown)
        )
        sources_str = ", ".join(dominant_sources)
        recommendation_summary = (
            f"Desloque a tarefa '{request.task_name}' em {best_metrics.delay_hours}h para iniciar às "
            f"{best_metrics.start_hour:02d}:00 (término às {best_metrics.end_hour:02d}:00). "
            f"Isso evita o horário de pico de carbono, reduzindo emissões em {carbon_saved_percent:.1f}% "
            f"({carbon_saved_g:.1f}g CO2eq) e custos em {cost_saved_percent:.1f}% (R$ {cost_saved_brl:.2f}) "
            f"aproveitando a geração por {sources_str}."
        )

    total_energy_kwh = round(request.duration_hours * request.estimated_power_kw, 2)

    return ScheduleResponse(
        task_name=request.task_name,
        duration_hours=request.duration_hours,
        estimated_power_kw=request.estimated_power_kw,
        total_energy_kwh=total_energy_kwh,
        immediate_schedule=immediate_metrics,
        optimal_schedule=best_metrics,
        savings=savings,
        recommendation_summary=recommendation_summary,
    )
