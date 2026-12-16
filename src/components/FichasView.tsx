import React, { useMemo, useState } from 'react';
import { BarChart3, Check, CheckCircle2, Eye, Plus, Search, X, XCircle } from 'lucide-react';
import type { AppConfig, Ficha } from '../types';
import {
  buildMonthlyStats,
  calcFicha,
  fmt,
  fmtDateBR,
  getAllPetNames,
  getFichaCategory,
  getPetsDisplayName,
  getPetsList,
  getServiceMeta,
  isFichaInMonth,
} from '../utils/petHelpers';

interface FichasViewProps {
  fichas: Ficha[];
  config: AppConfig;
  onOpenFicha: (id: number) => void;
  onCreateFicha: () => void;
  onMarkPaid: (id: number) => void;
}

type FilterMode = 'ativas' | 'all' | 'hospedado' | 'pendente' | 'completed' | 'cancelled';

export const FichasView: React.FC<FichasViewProps> = ({
  fichas,
  onOpenFicha,
  onCreateFicha,
  onMarkPaid,
}) => {
  const [search, setSearch] = useState('');
  const [mesFiltro, setMesFiltro] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterMode>('ativas');

  const meses = useMemo(() => {
    return Array.from(new Set(fichas.map((f) => f.mesAno || '').filter(Boolean))).sort((a, b) => {
      const [ma, ya] = a.split('/');
      const [mb, yb] = b.split('/');
      return new Date(`${ya}-${ma}-01`).getTime() - new Date(`${yb}-${mb}-01`).getTime();
    });
  }, [fichas]);

  const baseMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fichas.filter((f) => {
      if (q && !getAllPetNames(f).toLowerCase().includes(q) && !(f.ownerNome || '').toLowerCase().includes(q)) {
        return false;
      }
      if (mesFiltro && !isFichaInMonth(f, mesFiltro)) return false;
      return true;
    });
  }, [fichas, search, mesFiltro]);

  const filtered = useMemo(() => {
    return baseMatches
      .filter((f) => {
        if (statusFilter === 'ativas') return f.status !== 'cancelled' && f.status !== 'completed';
        if (statusFilter === 'hospedado') return f.status === 'hospedado';
        if (statusFilter === 'pendente') return f.status !== 'cancelled' && !f.pagamentoRealizado;
        if (statusFilter === 'completed') return f.status === 'completed';
        if (statusFilter === 'cancelled') return f.status === 'cancelled';
        return true;
      })
      .reverse();
  }, [baseMatches, statusFilter]);

  const finalizadasSection = useMemo(
    () => (statusFilter === 'ativas' ? baseMatches.filter((f) => f.status === 'completed').reverse() : []),
    [baseMatches, statusFilter],
  );
  const canceladasSection = useMemo(
    () => (statusFilter === 'ativas' ? baseMatches.filter((f) => f.status === 'cancelled').reverse() : []),
    [baseMatches, statusFilter],
  );

  const activeCount = fichas.filter((f) => f.status !== 'cancelled' && f.status !== 'completed').length;
  const faturamentoTotal = fichas
    .filter((f) => f.status !== 'cancelled')
    .reduce((sum, f) => sum + calcFicha(f).liquido, 0);
  const aReceberTotal = fichas
    .filter((f) => f.status !== 'cancelled' && !f.pagamentoRealizado)
    .reduce((sum, f) => {
      const liq = calcFicha(f).liquido;
      return sum + Math.max(0, liq - (Number(f.valorPago) || 0));
    }, 0);

  const monthlyReceivables = useMemo(
    () => buildMonthlyStats(fichas.filter((f) => f.status !== 'cancelled' && f.status !== 'completed')).filter((m) => m.pendente > 0.01),
    [fichas],
  );
  const maxPending = Math.max(...monthlyReceivables.map((m) => m.pendente), 1);

  const filterTabs: Array<{ id: FilterMode; label: string }> = [
    { id: 'ativas', label: 'Ativas' },
    { id: 'hospedado', label: 'Hospedadas' },
    { id: 'pendente', label: 'Pendentes' },
    { id: 'completed', label: 'Finalizadas' },
    { id: 'cancelled', label: 'Canceladas' },
    { id: 'all', label: 'Todas' },
  ];

  const renderFichaCard = (f: Ficha) => {
    const c = calcFicha(f);
    const firstPet = getPetsList(f)[0];
    const cat = getFichaCategory(f);
    const meta = getServiceMeta(cat);
    const isCancelled = f.status === 'cancelled';
    const isCompleted = f.status === 'completed';
    const isHospedado = f.status === 'hospedado';
    const remaining = Math.max(0, c.liquido - (Number(f.valorPago) || 0));

    return (
      <div
        key={f.id}
        onClick={() => onOpenFicha(f.id)}
        className={`boutique-card flex cursor-pointer flex-wrap items-center justify-between gap-4 p-4 transition-all hover:-translate-y-0.5 ${
          isCancelled
            ? 'border-[#F2C7C2] bg-[#FDF8F7] opacity-85'
            : isCompleted
              ? 'border-[#C8E6C9] bg-[#F4FAF5]'
              : 'hover:border-[#D36F44]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-[#F4DFD5] text-base font-bold text-[#3D2618] shadow-xs">
            {f.foto ? (
              <img
                src={f.foto}
                alt={getPetsDisplayName(f)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              getPetsDisplayName(f).slice(0, 2).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xl font-bold text-[#3D2618]">
                {getPetsDisplayName(f)}
              </span>
              {f.source === 'client_form' && (
                <span className="rounded-md border border-[#D36F44]/40 bg-[#FFF8F3] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#D36F44]">
                  VIA LINK
                </span>
              )}
              {isCancelled && (
                <span className="rounded-md bg-[#C0392B] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                  CANCELADA
                </span>
              )}
              {isCompleted && (
                <span className="rounded-md bg-[#1E7E48] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                  FINALIZADA
                </span>
              )}
              {isHospedado && (
                <span className="rounded-md bg-[#F4DFD5] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#D36F44]">
                  HOSPEDADO AGORA
                </span>
              )}
            </div>

            <div className="mt-0.5 text-xs text-[#7A6052]">
              <strong className="text-[#3D2618]">{meta.label}</strong>
              {firstPet?.petEspecie ? ` · ${firstPet.petEspecie}` : ''}
              {firstPet?.petRaca ? ` (${firstPet.petRaca})` : ''} · Tutor:{' '}
              {f.ownerNome || '—'}
              {f.ownerTel ? ` · ${f.ownerTel}` : ''}
            </div>

            <div className="mt-1 text-xs text-[#7A6052] tabular-nums">
              Ficha #{f.num} · {fmtDateBR(f.dataEntrada)}
              {f.horaEntrada ? ` ${f.horaEntrada}` : ''} → {fmtDateBR(f.dataSaida)}
              {!f._isService && f.numDias ? ` · ${f.numDias} diária${f.numDias > 1 ? 's' : ''}` : ''} ·{' '}
              <strong className={c.isPL ? 'text-[#D36F44]' : 'text-[#3D2618]'}>
                {c.isPL ? 'Pet Love' : 'Particular'}
              </strong>
            </div>

            {!isCancelled && (
              <div className="mt-1 text-[11px] font-medium tabular-nums">
                {f.valorDiaria === 0 && f.source === 'client_form' && !f._isService ? (
                  <span className="text-[#D36F44]">Ficha enviada pelo cliente · toque para definir o valor da diária</span>
                ) : f.pagamentoRealizado ? (
                  <span className="text-[#1E7E48]">
                    Pago em {fmtDateBR(f.dataPagamento)} · {f.formaPagamento || 'Forma não informada'}
                    {f.pagamentoAdiantado ? ' · Adiantado' : ''}
                  </span>
                ) : f.pagamentoAdiantado ? (
                  <span className="text-[#9A6B16]">
                    Adiantamento recebido: {fmt(f.valorPago)} · Falta {fmt(remaining)}
                  </span>
                ) : (
                  <span className="text-[#C0392B]">Pagamento pendente</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 tabular-nums">
          <div className="text-right">
            <div className="font-display text-xl font-bold text-[#3D2618]">
              {isCancelled ? '—' : fmt(c.liquido)}
            </div>
            {!isCancelled && (
              <div
                className={`text-[11px] font-bold ${
                  f.pagamentoRealizado ? 'text-[#1E7E48]' : f.valorDiaria === 0 && f.source === 'client_form' ? 'text-[#D36F44]' : 'text-[#C0392B]'
                }`}
              >
                {f.pagamentoRealizado ? 'PAGO' : f.valorDiaria === 0 && f.source === 'client_form' ? 'DEFINIR DIÁRIA' : 'A RECEBER'}
              </div>
            )}
          </div>

          {!f.pagamentoRealizado && !isCancelled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMarkPaid(f.id);
              }}
              title="Confirmar pagamento integral"
              className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#1E7E48] hover:bg-[#D1FAE5]"
            >
              <Check className="h-3.5 w-3.5" />
              Pagar
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFicha(f.id);
            }}
            className="hidden min-h-[40px] items-center gap-1 rounded-xl bg-[#3D2618] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 sm:inline-flex"
          >
            <Eye className="h-3.5 w-3.5" />
            Ver
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#3D2618]">Banco de Fichas</h1>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A6052]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar pet ou tutor..."
              className="min-h-[44px] w-full rounded-xl border border-[#E6DFD5] bg-white pl-9 pr-3.5 text-sm text-[#3D2618] outline-none focus:border-[#D36F44]"
            />
          </div>
          <button
            type="button"
            onClick={onCreateFicha}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#3D2618] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Nova Ficha
          </button>
        </div>
      </div>

      <section className="boutique-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-xl bg-[#F8F3ED] p-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#3D2618] text-white'
                    : 'text-[#7A6052] hover:text-[#3D2618]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
              className="min-h-[40px] rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] px-3 py-1.5 text-xs font-semibold text-[#3D2618] outline-none focus:border-[#D36F44]"
            >
              <option value="">Todos os meses</option>
              {meses.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            {(mesFiltro || search || statusFilter !== 'ativas') && (
              <button
                type="button"
                onClick={() => {
                  setMesFiltro('');
                  setSearch('');
                  setStatusFilter('ativas');
                }}
                className="min-h-[40px] rounded-xl border border-[#E6DFD5] px-3 py-1.5 text-xs font-semibold text-[#3D2618] hover:bg-[#F8F3ED]"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-3xl font-bold text-[#D36F44]">{activeCount}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Total Ativas
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-3xl font-bold text-[#D36F44]">{filtered.length}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Exibidas
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-2xl font-bold text-[#D36F44] sm:text-3xl">
            {fmt(faturamentoTotal)}
          </div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Faturamento Total
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-2xl font-bold text-[#3D2618] sm:text-3xl">
            {fmt(aReceberTotal)}
          </div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            A Receber (Pendente)
          </div>
        </div>
      </section>

      {monthlyReceivables.length > 0 && (
        <section className="boutique-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD5] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4DFD5] text-[#D36F44]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-[#3D2618]">A Receber por Mês</h2>
                <p className="text-xs text-[#7A6052]">
                  Clique em um mês para filtrar as fichas abaixo · Comparativo Particular × Pet Love
                </p>
              </div>
            </div>
            {mesFiltro && (
              <button
                type="button"
                onClick={() => setMesFiltro('')}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#D36F44] bg-[#F4DFD5]/60 px-3 py-1 text-xs font-semibold text-[#3D2618]"
              >
                <X className="h-3.5 w-3.5" />
                Mês: {mesFiltro} (Mostrar todos)
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 tabular-nums">
            {monthlyReceivables.map((m) => {
              const isSelected = mesFiltro === m.mesAno;
              const partPct = m.pendente > 0 ? Math.round((m.particularPendente / m.pendente) * 100) : 0;
              const plPct = 100 - partPct;
              const fillPct = Math.max(8, Math.round((m.pendente / maxPending) * 100));

              return (
                <button
                  key={m.mesAno}
                  type="button"
                  onClick={() => setMesFiltro((prev) => (prev === m.mesAno ? '' : m.mesAno))}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#D36F44] bg-[#F4DFD5]/45 shadow-xs'
                      : 'border-[#E6DFD5] bg-[#F8F3ED]/70 hover:border-[#D36F44]/70 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#7A6052]">
                        {m.mesAno}
                      </div>
                      <div className="mt-0.5 font-display text-2xl font-bold text-[#3D2618]">
                        {fmt(m.pendente)}
                      </div>
                    </div>
                    <span className="rounded-md border border-[#E6DFD5] bg-white px-2 py-0.5 text-[11px] font-bold text-[#D36F44]">
                      {m.pendingCount > 0 ? `${m.pendingCount} em aberto` : `${m.staysCount} estadia(s)`}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full bg-[#3D2618] transition-all"
                        style={{ width: `${((partPct / 100) * fillPct).toFixed(1)}%` }}
                      />
                      <div
                        className="h-full bg-[#D36F44] transition-all"
                        style={{ width: `${((plPct / 100) * fillPct).toFixed(1)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-[#7A6052]">
                      <span>
                        Particular: <strong className="text-[#3D2618]">{fmt(m.particularPendente)}</strong>
                      </span>
                      <span>
                        Pet Love: <strong className="text-[#D36F44]">{fmt(m.petlovePendente)}</strong>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <div className="boutique-card py-14 text-center text-sm text-[#7A6052]">
          Nenhuma ficha encontrada para os filtros selecionados.
        </div>
      ) : (
        <div className="space-y-3">{filtered.map(renderFichaCard)}</div>
      )}

      {finalizadasSection.length > 0 && (
        <section className="boutique-card border-[#C8E6C9] bg-[#F7FBF8] p-5">
          <div className="mb-3 flex items-center gap-2.5 border-b border-[#C8E6C9] pb-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#1E7E48]" />
            <h2 className="font-display text-xl font-bold text-[#1E7E48]">
              Checkouts Finalizados ({finalizadasSection.length})
            </h2>
          </div>
          <div className="space-y-3">{finalizadasSection.map(renderFichaCard)}</div>
        </section>
      )}

      {canceladasSection.length > 0 && (
        <section className="boutique-card bg-[#FCFAF9] p-5 opacity-90">
          <div className="mb-3 flex items-center gap-2.5 border-b border-[#E6DFD5] pb-2.5">
            <XCircle className="h-5 w-5 text-[#C0392B]" />
            <h2 className="font-display text-xl font-bold text-[#7A6052]">
              Cancelamentos ({canceladasSection.length})
            </h2>
          </div>
          <div className="space-y-3">{canceladasSection.map(renderFichaCard)}</div>
        </section>
      )}
    </div>
  );
};
