import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Home, PawPrint, Plus, Sparkles } from 'lucide-react';
import type { AppConfig, Ficha, ServiceCategory, Servico } from '../types';
import {
  calcFicha,
  fmt,
  fmtDateBR,
  getFichaCategory,
  getPetsDisplayName,
  getServiceMeta,
  getTodayISO,
  isServiceActiveOnDate,
  isStayingOnDate,
  normalizeDateISO,
} from '../utils/petHelpers';

interface CalendarViewProps {
  fichas: Ficha[];
  servicos: Servico[];
  config: AppConfig;
  onOpenFicha: (id: number) => void;
  onOpenService: (serviceId: number | null, defaultDate?: string) => void;
  onOpenDayDetails: (dateStr: string) => void;
}

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const CalendarView: React.FC<CalendarViewProps> = ({
  fichas,
  servicos,
  onOpenFicha,
  onOpenService,
  onOpenDayDetails,
}) => {
  const [calDate, setCalDate] = useState(() => new Date());
  const [monthFilter, setMonthFilter] = useState<'all' | ServiceCategory>('all');

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startDow = first.getDay();
  const totalDays = last.getDate();
  const prevLast = new Date(year, month, 0).getDate();

  const serviceIdSet = new Set(servicos.map((s) => s.id));
  const activeFichas = fichas.filter(
    (f) => f.status !== 'cancelled' && (!f._isService || !f._serviceId || !serviceIdSet.has(f._serviceId)),
  );
  const nowNoon = new Date();
  nowNoon.setHours(12, 0, 0, 0);

  const startOfMonth = new Date(year, month, 1, 0, 0, 0);
  const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59);

  const monthItems: Array<{
    isFicha: boolean;
    id: number;
    petNome: string;
    dataInicio: string;
    dataFim?: string;
    valor: number;
    endereco?: string;
    tipo: ServiceCategory;
    pago: boolean;
  }> = [];

  for (const f of activeFichas) {
    const ent = normalizeDateISO(f.dataEntrada);
    if (!ent) continue;
    const sai = normalizeDateISO(f.dataSaida) || ent;
    const s = new Date(`${ent}T00:00:00`);
    let e = new Date(`${sai}T23:59:59`);
    if (e < s) e = new Date(`${ent}T23:59:59`);
    if (s <= endOfMonth && e >= startOfMonth) {
      monthItems.push({
        isFicha: true,
        id: f.id,
        petNome: getPetsDisplayName(f),
        dataInicio: ent,
        dataFim: sai,
        valor: calcFicha(f).liquido,
        endereco: f.ownerEnd,
        tipo: getFichaCategory(f),
        pago: Boolean(f.pagamentoRealizado),
      });
    }
  }

  for (const s of servicos) {
    const ini = normalizeDateISO(s.dataInicio);
    if (!ini) continue;
    const fim = normalizeDateISO(s.dataFim) || ini;
    const st = new Date(`${ini}T00:00:00`);
    let en = new Date(`${fim}T23:59:59`);
    if (en < st) en = new Date(`${ini}T23:59:59`);
    if (st <= endOfMonth && en >= startOfMonth) {
      monthItems.push({
        isFicha: false,
        id: s.id,
        petNome: s.petNome,
        dataInicio: ini,
        dataFim: fim,
        valor: Number(s.valor) || 0,
        endereco: s.endereco,
        tipo: s.tipo,
        pago: Boolean(s.pagamentoRealizado),
      });
    }
  }

  monthItems.sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
  const filteredMonthItems =
    monthFilter === 'all' ? monthItems : monthItems.filter((item) => item.tipo === monthFilter);
  const monthTotal = filteredMonthItems.reduce((sum, item) => sum + item.valor, 0);

  const countByCat = {
    all: monthItems.length,
    hospedagem: monthItems.filter((i) => i.tipo === 'hospedagem').length,
    creche: monthItems.filter((i) => i.tipo === 'creche').length,
    petsitter: monthItems.filter((i) => i.tipo === 'petsitter').length,
  };

  const jumpOptions: Array<{ value: string; label: string }> = [];
  for (let i = -6; i <= 18; i++) {
    const d = new Date(year, month + i, 1);
    const val = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    jumpOptions.push({ value: val, label: `${MESES[d.getMonth()]} ${d.getFullYear()}` });
  }
  const currentJumpVal = `${String(month + 1).padStart(2, '0')}/${year}`;

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const futureList: Array<{ id: number; pet: string; date: Date; tipo: string; isFicha: boolean }> = [];
  for (const f of activeFichas) {
    const ent = normalizeDateISO(f.dataEntrada);
    if (!ent) continue;
    const d = new Date(`${ent}T12:00:00`);
    if (d >= todayMidnight) {
      futureList.push({
        id: f.id,
        pet: getPetsDisplayName(f),
        date: d,
        tipo: getFichaCategory(f),
        isFicha: true,
      });
    }
  }
  for (const s of servicos) {
    const ini = normalizeDateISO(s.dataInicio);
    if (!ini) continue;
    const d = new Date(`${ini}T12:00:00`);
    if (d >= todayMidnight) {
      futureList.push({
        id: s.id,
        pet: s.petNome,
        date: d,
        tipo: s.tipo,
        isFicha: false,
      });
    }
  }
  futureList.sort((a, b) => a.date.getTime() - b.date.getTime());

  const futureGroups: Record<string, typeof futureList> = {};
  for (const item of futureList) {
    const k = `${String(item.date.getMonth() + 1).padStart(2, '0')}/${item.date.getFullYear()}`;
    (futureGroups[k] ||= []).push(item);
  }

  const totalCells = startDow + totalDays;
  const trailingDays = (7 - (totalCells % 7)) % 7;

  const renderModalityIcon = (tipo: string) => {
    if (tipo === 'creche') return <Sparkles className="h-4 w-4" />;
    if (tipo === 'petsitter') return <PawPrint className="h-4 w-4" />;
    return <Home className="h-4 w-4" />;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#3D2618] capitalize">
          {MESES[month]} {year}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currentJumpVal}
            onChange={(e) => {
              const [m, y] = e.target.value.split('/');
              setCalDate(new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1));
            }}
            className="min-h-[44px] rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-sm font-semibold text-[#3D2618] outline-none focus:border-[#D36F44]"
          >
            {jumpOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setCalDate(new Date(year, month - 1, 1))}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2 text-sm font-semibold text-[#3D2618] hover:border-[#3D2618]"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setCalDate(new Date())}
            className="min-h-[44px] rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2 text-sm font-semibold text-[#3D2618] hover:border-[#3D2618]"
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => setCalDate(new Date(year, month + 1, 1))}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2 text-sm font-semibold text-[#3D2618] hover:border-[#3D2618]"
          >
            Próximo
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenService(null, getTodayISO())}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#D36F44] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo Serviço
          </button>
        </div>
      </div>

      {monthItems.length > 0 && (
        <section className="boutique-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#E6DFD5] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4DFD5] text-[#D36F44]">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-[#3D2618]">
                  Serviços e Estadias de {MESES[month]}
                </h2>
                <p className="text-xs text-[#7A6052]">
                  {filteredMonthItems.length} registro(s) no período selecionado
                </p>
              </div>
            </div>
            <span className="font-display text-xl font-bold text-[#D36F44] tabular-nums">
              {fmt(monthTotal)}
            </span>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Todos (${countByCat.all})` },
                { id: 'hospedagem', label: `Hospedagem (${countByCat.hospedagem})` },
                { id: 'creche', label: `Creche (${countByCat.creche})` },
                { id: 'petsitter', label: `Petsitter (${countByCat.petsitter})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMonthFilter(opt.id)}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  monthFilter === opt.id
                    ? 'bg-[#3D2618] text-white'
                    : 'bg-[#F8F3ED] text-[#7A6052] hover:text-[#3D2618]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {filteredMonthItems.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#7A6052]">
              Nenhum registro nesta categoria em {MESES[month]}.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredMonthItems.map((item) => {
                const meta = getServiceMeta(item.tipo);
                return (
                  <button
                    key={`${item.isFicha ? 'f' : 's'}-${item.id}`}
                    type="button"
                    onClick={() => (item.isFicha ? onOpenFicha(item.id) : onOpenService(item.id))}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] px-3.5 py-2.5 text-left transition-all hover:translate-x-0.5 hover:border-[#D36F44]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {renderModalityIcon(item.tipo)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#3D2618]">
                          {meta.label} · {item.petNome}
                        </div>
                        <div className="text-xs text-[#7A6052]">
                          {fmtDateBR(item.dataInicio)} até{' '}
                          {item.dataFim ? fmtDateBR(item.dataFim) : fmtDateBR(item.dataInicio)}
                          {item.endereco ? ` · ${item.endereco}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="whitespace-nowrap text-right tabular-nums">
                      <div className="text-sm font-bold text-[#3D2618]">{fmt(item.valor)}</div>
                      <div
                        className={`text-[11px] font-semibold ${
                          item.pago ? 'text-[#1E7E48]' : 'text-[#C0392B]'
                        }`}
                      >
                        {item.pago ? 'PAGO' : 'PENDENTE'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="boutique-card p-2.5 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
            <div
              key={d}
              className="py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-[#7A6052] sm:text-[11px]"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: startDow }).map((_, idx) => (
            <div
              key={`prev-${idx}`}
              className="min-h-[72px] rounded-xl bg-[#F8F3ED]/50 p-1 opacity-35 sm:min-h-[96px] sm:p-1.5"
            >
              <span className="text-[11px] font-bold text-[#3D2618] sm:text-xs">
                {prevLast - startDow + idx + 1}
              </span>
            </div>
          ))}
          {Array.from({ length: totalDays }).map((_, idx) => {
            const d = idx + 1;
            const date = new Date(year, month, d, 12);
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const isToday = date.getTime() === nowNoon.getTime();

            const dayFichas = activeFichas.filter((f) => isStayingOnDate(f, date));
            const dayServs = servicos.filter((s) => isServiceActiveOnDate(s, date));
            const chips = [
              ...dayFichas.map((f) => ({
                key: `f-${f.id}`,
                id: f.id,
                name: getPetsDisplayName(f),
                color: getServiceMeta(getFichaCategory(f)).color,
                isFicha: true,
                completed: f.status === 'completed',
              })),
              ...dayServs.map((s) => ({
                key: `s-${s.id}`,
                id: s.id,
                name: s.petNome,
                color: getServiceMeta(s.tipo).color,
                isFicha: false,
                completed: false,
              })),
            ];

            return (
              <div
                key={dateStr}
                onClick={() => (chips.length > 0 ? onOpenDayDetails(dateStr) : onOpenService(null, dateStr))}
                className={`flex min-h-[72px] min-w-0 cursor-pointer flex-col gap-0.5 overflow-hidden rounded-xl border p-1 transition-colors sm:min-h-[96px] sm:gap-1 sm:p-1.5 ${
                  isToday
                    ? 'border-[#D36F44] bg-[#F4DFD5]/65'
                    : 'border-transparent bg-[#F8F3ED] hover:border-[#D36F44] hover:bg-[#F4DFD5]/30'
                }`}
              >
                <div className="flex items-center justify-between gap-0.5">
                  <span
                    className={`text-[11px] font-bold tabular-nums sm:text-xs ${
                      isToday ? 'text-[#D36F44]' : 'text-[#3D2618]'
                    }`}
                  >
                    {d}
                  </span>
                  {chips.length > 0 && (
                    <span className="rounded bg-white/80 px-1 text-[9px] font-bold text-[#7A6052] tabular-nums sm:hidden">
                      {chips.length}
                    </span>
                  )}
                </div>
                {chips.slice(0, 2).map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (chip.isFicha) onOpenFicha(chip.id);
                      else onOpenService(chip.id);
                    }}
                    className={`block w-full truncate rounded px-1 py-0.5 text-left text-[9px] leading-tight font-semibold text-white transition-transform hover:scale-[1.02] sm:px-1.5 sm:text-[11px] ${
                      chip.completed ? 'opacity-60' : ''
                    }`}
                    style={{ backgroundColor: chip.color }}
                    title={chip.name}
                  >
                    {chip.name}
                  </button>
                ))}
                {chips.length > 2 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDayDetails(dateStr);
                    }}
                    className="text-left text-[9px] font-bold text-[#D36F44] underline sm:text-[10px]"
                  >
                    +{chips.length - 2} mais
                  </button>
                )}
              </div>
            );
          })}
          {Array.from({ length: trailingDays }).map((_, idx) => (
            <div
              key={`next-${idx}`}
              className="min-h-[72px] rounded-xl bg-[#F8F3ED]/50 p-1 opacity-35 sm:min-h-[96px] sm:p-1.5"
            >
              <span className="text-[11px] font-bold text-[#3D2618] sm:text-xs">{idx + 1}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#7A6052]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3D2618]" />
            Hospedagem
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#8B6F5C]" />
            Petsitter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D36F44]" />
            Creche
          </span>
          <span>Toque em um pet para abrir a ficha ou em um dia para agendar/ver todos</span>
        </div>
      </section>

      <section className="boutique-card p-5">
        <div className="mb-3 flex items-center gap-2.5 border-b border-[#E6DFD5] pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFEBE9] text-[#3D2618]">
            <CalendarDays className="h-4 w-4" />
          </span>
          <h2 className="font-display text-xl font-bold text-[#3D2618]">
            Previsão de Reservas Futuras
          </h2>
        </div>
        {Object.keys(futureGroups).length === 0 ? (
          <p className="py-6 text-center text-sm text-[#7A6052]">Nenhuma reserva futura agendada.</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(futureGroups).map(([key, items]) => {
              const [mStr, yStr] = key.split('/');
              return (
                <div key={key}>
                  <h3 className="mb-2 border-b border-dashed border-[#E6DFD5] pb-1 font-display text-lg font-bold text-[#3D2618]">
                    {MESES[parseInt(mStr, 10) - 1]} {yStr}
                  </h3>
                  <div className="divide-y divide-[#E6DFD5]">
                    {items.map((item) => {
                      const meta = getServiceMeta(item.tipo);
                      return (
                        <button
                          key={`${item.isFicha ? 'f' : 's'}-${item.id}`}
                          type="button"
                          onClick={() => (item.isFicha ? onOpenFicha(item.id) : onOpenService(item.id))}
                          className="flex min-h-[50px] w-full items-center justify-between gap-3 py-2 text-left hover:bg-[#F8F3ED]/60"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: meta.color }}
                            >
                              {renderModalityIcon(item.tipo)}
                            </span>
                            <div>
                              <span className="font-semibold text-[#3D2618]">{item.pet}</span>
                              <span className="ml-2 text-xs text-[#7A6052]">· {meta.label}</span>
                            </div>
                          </div>
                          <span className="rounded-lg bg-[#EFEBE9] px-2.5 py-1 text-xs font-semibold text-[#3D2618] tabular-nums">
                            {item.date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
