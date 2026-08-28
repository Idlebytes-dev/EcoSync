"""
Testes unitários para o solver e lógica de agendamento consciente de carbono do EcoSync.
Verifica rotação na meia-noite, prazos exatos, consumo zero de energia, critérios de desempate e validação.
"""

import json
import unittest
from pathlib import Path
from pydantic import ValidationError

from backend.schemas import GridTelemetryItem, ScheduleRequest
from backend.solver import optimize_schedule


class TestEcoSyncSolver(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        telemetry_path = Path(__file__).resolve().parent.parent / "backend" / "data" / "grid_telemetry.json"
        with open(telemetry_path, "r", encoding="utf-8") as f:
            cls.telemetry = json.load(f)

    def test_rollover_across_midnight(self):
        """
        Verifica se uma tarefa iniciada tarde (hora 22) com duração 4 rotaciona
        corretamente pela meia-noite para as horas [22, 23, 0, 1].
        """
        request = ScheduleRequest(
            task_name="Night Batch Job",
            duration_hours=4,
            deadline_hours_from_now=6,
            estimated_power_kw=10.0,
            current_hour=22,
        )

        response = optimize_schedule(request, self.telemetry)

        # Verificação do agendamento imediato
        immediate = response.immediate_schedule
        self.assertEqual(immediate.start_hour, 22)
        self.assertEqual(immediate.end_hour, 2)
        self.assertEqual(immediate.delay_hours, 0)
        self.assertEqual(len(immediate.hourly_breakdown), 4)

        # Os horários dos intervalos devem rotacionar: 22, 23, 0, 1
        wrapped_hours = [slot.hour for slot in immediate.hourly_breakdown]
        self.assertEqual(wrapped_hours, [22, 23, 0, 1])

        # Cálculo manual: Hora 22 (95g), 23 (70g), 0 (55g), 1 (45g) -> Total: 265g * 10kW = 2650g
        expected_immediate_carbon = (95 + 70 + 55 + 45) * 10.0
        self.assertAlmostEqual(immediate.total_carbon_g, expected_immediate_carbon, places=2)

        # O agendamento ótimo deve mudar para horários ainda mais limpos, se disponíveis na janela (deslocamento 0..2)
        self.assertLessEqual(response.optimal_schedule.total_carbon_g, immediate.total_carbon_g)
        self.assertGreaterEqual(response.savings.carbon_saved_g, 0.0)

    def test_equal_duration_and_deadline(self):
        """
        Quando a duração é igual ao prazo limite (D = W), o único deslocamento viável é 0 (imediato).
        A economia deve ser 0% e o agendamento ótimo deve ser idêntico ao imediato.
        """
        request = ScheduleRequest(
            task_name="Urgent Processing",
            duration_hours=5,
            deadline_hours_from_now=5,
            estimated_power_kw=2.5,
            current_hour=10,
        )

        response = optimize_schedule(request, self.telemetry)

        self.assertEqual(response.optimal_schedule.delay_hours, 0)
        self.assertEqual(response.optimal_schedule.start_hour, 10)
        self.assertEqual(response.optimal_schedule.end_hour, 15)
        self.assertEqual(
            response.optimal_schedule.total_carbon_g,
            response.immediate_schedule.total_carbon_g,
        )
        self.assertEqual(response.savings.carbon_saved_g, 0.0)
        self.assertEqual(response.savings.carbon_saved_percent, 0.0)
        self.assertEqual(response.savings.cost_saved_brl, 0.0)
        self.assertEqual(response.savings.cost_saved_percent, 0.0)
        self.assertIn("already the most carbon-efficient", response.recommendation_summary)

    def test_zero_power_workload(self):
        """
        Uma tarefa com consumo de 0.0 kW não deve causar erro de divisão por zero
        e deve retornar 0 emissões, 0 custo e 0% de economia de forma limpa.
        """
        request = ScheduleRequest(
            task_name="No-op Probe",
            duration_hours=3,
            deadline_hours_from_now=8,
            estimated_power_kw=0.0,
            current_hour=18,
        )

        response = optimize_schedule(request, self.telemetry)

        self.assertEqual(response.total_energy_kwh, 0.0)
        self.assertEqual(response.immediate_schedule.total_carbon_g, 0.0)
        self.assertEqual(response.immediate_schedule.total_cost_brl, 0.0)
        self.assertEqual(response.optimal_schedule.total_carbon_g, 0.0)
        self.assertEqual(response.optimal_schedule.total_cost_brl, 0.0)
        self.assertEqual(response.savings.carbon_saved_g, 0.0)
        self.assertEqual(response.savings.carbon_saved_percent, 0.0)
        self.assertEqual(response.savings.cost_saved_brl, 0.0)
        self.assertEqual(response.savings.cost_saved_percent, 0.0)

    def test_cost_and_offset_tie_breakers(self):
        """
        Garante que quando as janelas candidatas possuem emissões de carbono idênticas:
        1. O solver desempata estritamente selecionando a janela de menor custo financeiro.
        2. Se os custos também forem idênticos, desempata selecionando o menor deslocamento temporal (início mais cedo).
        """
        # Caso 1: Carbono idêntico, tarifas diferentes (desempate por menor custo)
        synthetic_telemetry_cost = [
            GridTelemetryItem(hour=h, carbon_intensity_g_kwh=50.0, primary_source="Grid", tariff_brl_kwh=1.50)
            for h in range(24)
        ]
        # Define a hora 2 com tarifa menor (0.50)
        synthetic_telemetry_cost[2] = GridTelemetryItem(
            hour=2, carbon_intensity_g_kwh=50.0, primary_source="Grid", tariff_brl_kwh=0.50
        )

        req_cost_tie = ScheduleRequest(
            task_name="Tie Breaker Cost Task",
            duration_hours=1,
            deadline_hours_from_now=4,
            estimated_power_kw=10.0,
            current_hour=0,
        )

        res_cost = optimize_schedule(req_cost_tie, synthetic_telemetry_cost)
        # Carbono é igual (500g em todas), mas a hora 2 tem menor custo (R$ 5.00 vs R$ 15.00)
        self.assertEqual(res_cost.optimal_schedule.delay_hours, 2)
        self.assertEqual(res_cost.optimal_schedule.start_hour, 2)
        self.assertEqual(res_cost.optimal_schedule.total_cost_brl, 5.0)
        self.assertEqual(res_cost.savings.cost_saved_brl, 10.0)

        # Caso 2: Carbono e custos idênticos (desempate por menor offset / início mais cedo)
        synthetic_telemetry_equal = [
            GridTelemetryItem(hour=h, carbon_intensity_g_kwh=50.0, primary_source="Grid", tariff_brl_kwh=1.0)
            for h in range(24)
        ]

        req_offset_tie = ScheduleRequest(
            task_name="Tie Breaker Offset Task",
            duration_hours=2,
            deadline_hours_from_now=6,
            estimated_power_kw=5.0,
            current_hour=0,
        )

        res_offset = optimize_schedule(req_offset_tie, synthetic_telemetry_equal)
        # Todas as janelas têm 500g e R$ 10.00; deve escolher o primeiro offset viável (offset 0)
        self.assertEqual(res_offset.optimal_schedule.delay_hours, 0)
        self.assertEqual(res_offset.optimal_schedule.start_hour, 0)

    def test_invalid_deadline_smaller_than_duration(self):
        """
        Garante que o validador do Pydantic V2 rejeita estritamente requisições onde prazo < duração.
        """
        with self.assertRaises(ValidationError):
            ScheduleRequest(
                task_name="Invalid Window Task",
                duration_hours=8,
                deadline_hours_from_now=4,
                estimated_power_kw=5.0,
                current_hour=12,
            )


if __name__ == "__main__":
    unittest.main()
