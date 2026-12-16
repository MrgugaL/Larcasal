import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, PawPrint, Plus, ShoppingCart, Trash2, TrendingUp } from 'lucide-react';
import type { AppConfig, Ficha, TaskPriority, TasksState } from '../types';
import { buildMonthlyStats, calcFicha, fmt } from '../utils/petHelpers';

interface DashboardViewProps {
  fichas: Ficha[];
  tasks: TasksState;
  config: AppConfig;
  onUpdateTasks: (next: TasksState) => void;
}

type ChartMetric = 'liquido' | 'pendente' | 'guests';

export const DashboardView: React.FC<DashboardViewProps> = ({ fichas, tasks, onUpdateTasks }) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('alta');
  const [metric, setMetric] = useState<ChartMetric>('liquido');
  const [selectedMes, setSelectedMes] = useState<string>('');

  const handleAddTask = () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const next: TasksState = {
      ...tasks,
      [priority]: [...tasks[priority], { id: Date.now(), texto: trimmed, feito: false }],
    };
    onUpdateTasks(next);
    setNewTaskText('');
  };

  const handleToggle = (prio: TaskPriority, id: number) => {
    onUpdateTasks({
      ...tasks,
      [prio]: tasks[prio].map((t) => (t.id === id ? { ...t, feito: !t.feito } : t)),
    });
  };

  const handleDelete = (prio: TaskPriority, id: number) => {
    onUpdateTasks({
      ...tasks,
      [prio]: tasks[prio].filter((t) => t.id !== id),
    });
  };

  const monthlyStats = useMemo(() => buildMonthlyStats(fichas), [fichas]);

  const totals = useMemo(() => {
    const valid = fichas.filter((f) => f.status !== 'cancelled');
    let totalReceita = 0;
    let totalRecebido = 0;
    let totalPendente = 0;
    let particularTotal = 0;
    let petloveTotal = 0;
    let particularCount = 0;
    let petloveCount = 0;
    let totalGuests = 0;

    for (const f of valid) {
      const c = calcFicha(f);
      const paid = f.pagamentoRealizado ? c.liquido : Math.min(c.liquido, Number(f.valorPago) || 0);
      const pend = Math.max(0, c.liquido - paid);
      totalReceita += c.liquido;
      totalRecebido += paid;
      totalPendente += pend;
      totalGuests += Math.max(1, (f.pets?.length || 0) || (1 + (f.petsAdicionaisData?.length || 0)));
      if (c.isPL) {
        petloveTotal += c.liquido;
        petloveCount += 1;
      } else {
        particularTotal += c.liquido;
        particularCount += 1;
      }
    }

    const totalStays = particularCount + petloveCount;
    const particularShare = totalReceita > 0 ? Math.round((particularTotal / totalReceita) * 100) : 0;
    const petloveShare = totalReceita > 0 ? 100 - particularShare : 0;
    const receivedPct = totalReceita > 0 ? Math.round((totalRecebido / totalReceita) * 100) : 0;

    return {
      totalReceita,
      totalRecebido,
      totalPendente,
      particularTotal,
      petloveTotal,
      particularCount,
      petloveCount,
      totalStays,
      totalGuests,
      particularShare,
      petloveShare,
      receivedPct,
    };
  }, [fichas]);

  const activeBucket =
    monthlyStats.find((m) => m.mesAno === selectedMes) ||
    monthlyStats[monthlyStats.length - 1] ||
    null;

  const getMetricValue = (m: (typeof monthlyStats)[number]) => {
    if (metric === 'guests') return m.guests;
    if (metric === 'pendente') return m.pendente;
    return m.liquido;
  };

  const maxMetricVal = Math.max(...monthlyStats.map(getMetricValue), 1);

  const columns: Array<{ key: TaskPriority; label: string; accent: string; badgeBg: string }> = [
    { key: 'alta', label: 'Prioridade Máxima', accent: 'text-[#C0392B]', badgeBg: 'bg-[#FBE8E6] text-[#C0392B]' },
    { key: 'media', label: 'Prioridade Média', accent: 'text-[#9A6B16]', badgeBg: 'bg-[#FFF7E6] text-[#9A6B16]' },
    { key: 'baixa', label: 'Prioridade Mínima', accent: 'text-[#7A6052]', badgeBg: 'bg-[#EFEBE9] text-[#5D4037]' },
  ];

  const chartHeight = 176;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-3xl font-bold text-[#3D2618]">Dashboard do Hotel</h1>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 tabular-nums">
        <div className="boutique-card p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6052]">
            <span>Faturamento Total</span>
            <TrendingUp className="h-4 w-4 text-[#D36F44]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#3D2618] sm:text-3xl">
            {fmt(totals.totalReceita)}
          </div>
          <div className="mt-1 text-xs text-[#7A6052]">{totals.totalStays} estadias válidas</div>
        </div>

        <div className="boutique-card p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6052]">
            <span>Já Recebido</span>
            <CheckCircle2 className="h-4 w-4 text-[#1E7E48]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#1E7E48] sm:text-3xl">
            {fmt(totals.totalRecebido)}
          </div>
          <div className="mt-1 text-xs text-[#7A6052]">{totals.receivedPct}% do total faturado</div>
        </div>

        <div className="boutique-card p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6052]">
            <span>A Receber</span>
            <Clock className="h-4 w-4 text-[#D36F44]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#D36F44] sm:text-3xl">
            {fmt(totals.totalPendente)}
          </div>
          <div className="mt-1 text-xs text-[#7A6052]">Saldo pendente de tutores</div>
        </div>

        <div className="boutique-card p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6052]">
            <span>Hóspedes</span>
            <PawPrint className="h-4 w-4 text-[#3D2618]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#3D2618] sm:text-3xl">
            {totals.totalGuests} pets
          </div>
          <div className="mt-1 text-xs text-[#7A6052]">
            {totals.particularCount} Particular · {totals.petloveCount} Pet Love
          </div>
        </div>
      </section>

      <section className="boutique-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD5] pb-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEBE9] text-[#3D2618]">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-[#3D2618]">
                Evolução Mensal Interativa
              </h2>
              <p className="text-xs text-[#7A6052]">
                Clique em qualquer coluna para inspecionar os números e a divisão Particular × Pet Love do mês
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl bg-[#F8F3ED] p-1">
            {(
              [
                { id: 'liquido', label: 'Receita Total' },
                { id: 'pendente', label: 'A Receber' },
                { id: 'guests', label: 'Hóspedes' },
              ] as Array<{ id: ChartMetric; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  metric === opt.id ? 'bg-[#3D2618] text-white' : 'text-[#7A6052] hover:text-[#3D2618]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {monthlyStats.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#7A6052]">
            Ainda não há dados de estadias para exibir.
          </p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3 tabular-nums">
            <div className="lg:col-span-2">
              <div className="overflow-x-auto rounded-xl border border-[#E6DFD5] bg-[#F8F3ED]/60 p-4">
                <div
                  className="flex min-w-[440px] items-end gap-2.5 pt-6"
                  style={{ height: `${chartHeight + 56}px` }}
                >
                  {monthlyStats.map((m) => {
                    const val = getMetricValue(m);
                    const ratio = val > 0 ? Math.max(0.06, val / maxMetricVal) : 0;
                    const barPx = Math.round(ratio * chartHeight);
                    const isActive = activeBucket?.mesAno === m.mesAno;

                    return (
                      <button
                        key={m.mesAno}
                        type="button"
                        onClick={() => setSelectedMes(m.mesAno)}
                        className={`group flex flex-1 flex-col items-center justify-end gap-1.5 rounded-lg px-1 py-1 transition-colors ${
                          isActive ? 'bg-white shadow-xs' : 'hover:bg-white/60'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold transition-opacity ${
                            isActive ? 'text-[#D36F44] opacity-100' : 'text-[#7A6052] opacity-80 group-hover:opacity-100'
                          }`}
                        >
                          {metric === 'guests' ? `${val}` : `R$${Math.round(val)}`}
                        </span>

                        {metric === 'guests' ? (
                          <div
                            className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                              isActive ? 'bg-[#D36F44]' : 'bg-[#3D2618] group-hover:bg-[#5D4037]'
                            }`}
                            style={{ height: `${Math.max(6, barPx)}px` }}
                          />
                        ) : (
                          (() => {
                            const partVal = metric === 'pendente' ? m.particularPendente : m.particularLiquido;
                            const plVal = metric === 'pendente' ? m.petlovePendente : m.petloveLiquido;
                            const partH = val > 0 ? Math.round((partVal / val) * barPx) : 0;
                            const plH = Math.max(0, barPx - partH);
                            return (
                              <div
                                className={`flex w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-t-lg border transition-all ${
                                  isActive ? 'border-[#D36F44]' : 'border-transparent'
                                }`}
                                style={{ height: `${Math.max(6, barPx)}px` }}
                              >
                                {plH > 0 && <div className="w-full bg-[#D36F44]" style={{ height: `${plH}px` }} />}
                                {partH > 0 && <div className="w-full bg-[#3D2618]" style={{ height: `${partH}px` }} />}
                              </div>
                            );
                          })()
                        )}

                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-[#D36F44]' : 'text-[#3D2618]'
                          }`}
                        >
                          {m.mesAno}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {metric !== 'guests' && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-t border-[#E6DFD5] pt-2.5 text-xs text-[#7A6052]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#3D2618]" />
                      Particular
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#D36F44]" />
                      Pet Love
                    </span>
                  </div>
                )}
              </div>
            </div>

            {activeBucket && (
              <div className="flex flex-col justify-between rounded-xl border border-[#D36F44]/40 bg-[#F8F3ED] p-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#D36F44]">
                    Detalhe do Mês
                  </div>
                  <div className="font-display text-2xl font-bold text-[#3D2618]">{activeBucket.mesAno}</div>

                  <div className="mt-3 space-y-2 border-y border-dashed border-[#E6DFD5] py-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#7A6052]">Receita do mês</span>
                      <strong className="text-[#3D2618]">{fmt(activeBucket.liquido)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7A6052]">A receber</span>
                      <strong className="text-[#D36F44]">{fmt(activeBucket.pendente)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7A6052]">Hóspedes / Estadias</span>
                      <strong className="text-[#3D2618]">
                        {activeBucket.guests} pets · {activeBucket.staysCount} estadias
                      </strong>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-[#E6DFD5] bg-white px-3 py-2">
                      <span className="font-semibold text-[#3D2618]">Particular ({activeBucket.particularCount})</span>
                      <strong className="text-[#3D2618]">{fmt(activeBucket.particularLiquido)}</strong>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-[#D36F44]/30 bg-white px-3 py-2">
                      <span className="font-semibold text-[#D36F44]">Pet Love ({activeBucket.petloveCount})</span>
                      <strong className="text-[#D36F44]">{fmt(activeBucket.petloveLiquido)}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="boutique-card p-5 sm:p-6 tabular-nums">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DFD5] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#3D2618]">
              Comparativo Particular × Pet Love
            </h2>
            <p className="text-xs text-[#7A6052]">
              Participação na receita e no volume de reservas (valores integrais)
            </p>
          </div>
          <span className="text-xs font-bold text-[#3D2618]">
            {totals.particularShare}% Particular · {totals.petloveShare}% Pet Love
          </span>
        </div>

        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#F8F3ED]">
          <div
            className="h-full bg-[#3D2618] transition-all"
            style={{ width: `${totals.particularShare}%` }}
          />
          <div
            className="h-full bg-[#D36F44] transition-all"
            style={{ width: `${totals.petloveShare}%` }}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#3D2618]">Particular</span>
              <span className="text-xs font-semibold text-[#7A6052]">{totals.particularCount} fichas</span>
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold text-[#3D2618]">
              {fmt(totals.particularTotal)}
            </div>
          </div>

          <div className="rounded-xl border border-[#D36F44]/40 bg-[#F4DFD5]/45 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D36F44]">Pet Love</span>
              <span className="text-xs font-semibold text-[#7A6052]">{totals.petloveCount} fichas</span>
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold text-[#D36F44]">
              {fmt(totals.petloveTotal)}
            </div>
          </div>
        </div>
      </section>

      <section className="boutique-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3 border-b border-[#E6DFD5] pb-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4DFD5] text-[#D36F44]">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-[#3D2618]">
              Lista de Compras e Tarefas
            </h2>
            <p className="text-xs text-[#7A6052]">
              Sincronizada na nuvem junto com as fichas e serviços
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2 rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] p-3">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask();
            }}
            placeholder="Ex: Ração, Brinquedo, Remédio..."
            className="min-h-[44px] min-w-[200px] flex-1 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2 text-sm text-[#3D2618] outline-none focus:border-[#D36F44]"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="min-h-[44px] rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-sm font-medium text-[#3D2618] outline-none focus:border-[#D36F44]"
          >
            <option value="alta">Prioridade Alta</option>
            <option value="media">Prioridade Média</option>
            <option value="baixa">Prioridade Baixa</option>
          </select>
          <button
            type="button"
            onClick={handleAddTask}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#3D2618] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Adicionar
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {columns.map((col) => {
            const pendingCount = tasks[col.key].filter((t) => !t.feito).length;
            return (
              <div key={col.key} className="rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className={`text-sm font-bold ${col.accent}`}>{col.label}</h3>
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${col.badgeBg}`}>
                    {pendingCount} pendente{pendingCount === 1 ? '' : 's'}
                  </span>
                </div>
                {tasks[col.key].length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#7A6052]">Nenhum item</p>
                ) : (
                  <div className="space-y-2">
                    {tasks[col.key].map((item) => (
                      <div
                        key={item.id}
                        className={`flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[#E6DFD5] bg-white px-3 py-2 transition-all hover:border-[#D36F44] ${
                          item.feito ? 'opacity-60' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={item.feito}
                          onChange={() => handleToggle(col.key, item.id)}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-[#D36F44]"
                          aria-label={`Marcar ${item.texto}`}
                        />
                        <span
                          className={`flex-1 text-sm font-medium text-[#3D2618] ${
                            item.feito ? 'text-[#7A6052] line-through' : ''
                          }`}
                        >
                          {item.texto}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(col.key, item.id)}
                          className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-[#C0392B] hover:bg-[#FBE8E6]"
                          aria-label={`Remover ${item.texto}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
