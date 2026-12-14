import React, { useEffect, useState } from 'react';
import { RequestLogEntry } from '../types/ecoops';

interface IntegracaoViewProps {
  apiOnline: boolean;
  apiUrl: string;
  telSource: 'local' | 'api';
  log: RequestLogEntry[];
  onSaveUrl: (url: string) => void;
  onRetry: () => void;
}

export const IntegracaoView: React.FC<IntegracaoViewProps> = ({
  apiOnline,
  apiUrl,
  telSource,
  log,
  onSaveUrl,
  onRetry,
}) => {
  const [draftUrl, setDraftUrl] = useState(apiUrl);

  useEffect(() => {
    setDraftUrl(apiUrl);
  }, [apiUrl]);

  return (
    <div className="g2 view-anim">
      <div className="card pad">
        <div className="hd">
          <div>
            <h3>Status da conexão</h3>
            <div className="sub">
              {apiOnline
                ? 'A plataforma está conversando com o protótipo.'
                : 'Sem resposta da API: a plataforma roda em modo demonstração.'}
            </div>
          </div>
          <span className={`chip ${apiOnline ? 'neon' : 'solar'}`}>
            {apiOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        <label className="fld">
          <small>URL base da API</small>
          <input
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            placeholder="http://localhost:8000"
          />
        </label>

        <div className="filters" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn neon"
            onClick={() => onSaveUrl(draftUrl)}
          >
            Testar e conectar
          </button>
          <button type="button" className="btn" onClick={onRetry}>
            Testar de novo
          </button>
        </div>

        <div style={{ marginTop: 16 }}>
          <div className="ep">
            <span className="mth get">GET</span>
            <code>/</code>
            <span className="d">health check</span>
          </div>
          <div className="ep">
            <span className="mth get">GET</span>
            <code>/api/grid-telemetry</code>
            <span className="d">
              curva de 24 h ·{' '}
              {telSource === 'api' ? 'em uso' : 'usando cópia local'}
            </span>
          </div>
          <div className="ep">
            <span className="mth post">POST</span>
            <code>/api/schedule</code>
            <span className="d">janela ótima dentro do SLA</span>
          </div>
        </div>

        <pre>
          <span className="c"># rodar o protótipo</span>
          {'\n'}
          python -m venv .venv &amp;&amp; source .venv/bin/activate
          {'\n'}
          pip install -r requirements.txt
          {'\n'}
          uvicorn backend.main:app --reload --port 8000
        </pre>

        <p className="note">
          O backend já libera CORS para qualquer origem, então este arquivo pode
          ser aberto direto do computador. Se ele for aberto por um endereço{' '}
          <span className="code">https://</span>, alguns navegadores bloqueiam
          chamadas para <span className="code">http://localhost</span>: nesse
          caso, abra o arquivo localmente.
        </p>
      </div>

      <div className="card pad">
        <div className="hd">
          <div>
            <h3>Log de requisições</h3>
            <div className="sub">
              Tudo que a plataforma pediu à API nesta sessão
            </div>
          </div>
        </div>

        <div className="log">
          {log.length ? (
            log.map((e) => (
              <div key={e.id}>
                <span className="dim">
                  {e.time.toLocaleTimeString('pt-BR')}
                </span>{' '}
                {e.method.padEnd(4, ' ')} {e.path}{' '}
                <span
                  className={
                    typeof e.status === 'number' && e.status < 400
                      ? 'ok'
                      : 'bad'
                  }
                >
                  {e.status}
                </span>{' '}
                <span className="dim">{e.ms} ms</span>
              </div>
            ))
          ) : (
            <span className="dim">nenhuma requisição ainda</span>
          )}
        </div>

        <div className="sp" />

        {/* <h3 className="mf" style={{ fontSize: 16, marginBottom: 6 }}>
          Papel na arquitetura
        </h3>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th />
                <th>Celery · RQ · Airflow</th>
                <th>ECOOPS</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <b>Papel</b>
                </td>
                <td>Executa a tarefa</td>
                <td>Escolhe o momento</td>
              </tr>
              <tr>
                <td>
                  <b>Gatilho</b>
                </td>
                <td>Fila, atraso ou cron</td>
                <td>Previsão de energia limpa + SLA</td>
              </tr>
              <tr>
                <td>
                  <b>Critério</b>
                </td>
                <td>CPU, memória, vazão</td>
                <td>gCO₂/kWh, tarifa e risco de corte</td>
              </tr>
              <tr>
                <td>
                  <b>Métrica</b>
                </td>
                <td>Tarefas/s, latência</td>
                <td>kgCO₂ evitado, horas limpas, R$</td>
              </tr>
            </tbody>
          </table>
        </div> */}

      </div>
      
    </div>
  );
};
