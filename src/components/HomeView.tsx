import React from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  Home as HomeIcon,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  PawPrint,
  ShoppingCart,
} from 'lucide-react';
import type { AppConfig, Ficha, Servico, TabId, TasksState } from '../types';
import {
  buildDailyReportText,
  buildWhatsAppReminderUrl,
  calcFicha,
  fmt,
  fmtDateBR,
  getAllPetNames,
  getPetsDisplayName,
  getServiceMeta,
  getTodayISO,
  getTomorrowISO,
  isFichaInMonth,
  isStayingNow,
  normalizeDateISO,
  summarizePayments,
} from '../utils/petHelpers';

interface HomeViewProps {
  fichas: Ficha[];
  servicos: Servico[];
  tasks: TasksState;
  config: AppConfig;
  onNavigate: (tab: TabId) => void;
  onOpenFicha: (id: number) => void;
  onToast: (msg: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  fichas,
  servicos,
  tasks,
  config,
  onNavigate,
  onOpenFicha,
  onToast,
}) => {
  const now = new Date();
  const h = now.getHours();
  const saudacao = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  const dateLabel = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  const timeLabel = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const activeFichas = fichas.filter((f) => f.status !== 'cancelled' && f.status !== 'completed' && !f._isService);
  const staying = activeFichas.filter(isStayingNow);

  const todayNoon = new Date();
  todayNoon.setHours(12, 0, 0, 0);
  const upcoming = activeFichas
    .filter((f) => {
      const ent = normalizeDateISO(f.dataEntrada);
      if (!ent) return false;
      const d = new Date(`${ent}T12:00:00`);
      const diff = (d.getTime() - todayNoon.getTime()) / 86400000;
      return diff >= 0 && diff <= 7;
    })
    .sort((a, b) => (normalizeDateISO(a.dataEntrada) || '').localeCompare(normalizeDateISO(b.dataEntrada) || ''));

  const currentMesAno = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const receitaPendenteMes = activeFichas
    .filter((f) => isFichaInMonth(f, currentMesAno) && !f.pagamentoRealizado)
    .reduce((sum, f) => {
      const liq = calcFicha(f).liquido;
      return sum + summarizePayments(liq, f).saldoRestante;
    }, 0);

  const todayStr = getTodayISO();
  const tomorrowStr = getTomorrowISO();

  const checkoutsToday = activeFichas
    .filter((f) => normalizeDateISO(f.dataSaida) === todayStr)
    .sort((a, b) => (a.horaSaida || '23:59').localeCompare(b.horaSaida || '23:59'));

  const lembretes = [
    ...activeFichas
      .filter((f) => normalizeDateISO(f.dataEntrada) === tomorrowStr && f.agendarLembrete)
      .map((f) => ({ item: f, isFicha: true })),
    ...servicos
      .filter((s) => normalizeDateISO(s.dataInicio) === tomorrowStr && s.agendarLembrete)
      .map((s) => ({ item: s, isFicha: false })),
  ];

  const pendingAltaTasks = tasks.alta.filter((t) => !t.feito);

  const handleCopyReport = async () => {
    const text = buildDailyReportText(fichas, servicos);
    try {
      await navigator.clipboard.writeText(text);
      onToast('Relatório do dia copiado!');
    } catch {
      onToast('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="boutique-hero relative overflow-hidden rounded-2xl p-5 text-white sm:p-7">
        <PawPrint className="pointer-events-none absolute -right-4 -bottom-6 h-36 w-36 -rotate-12 text-white/[0.06]" />
        <div className="relative flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {saudacao}!
            </h1>
            <p className="mt-1 text-xs text-white/85 capitalize sm:text-sm">
              {dateLabel} · {timeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:min-h-[44px] sm:w-auto"
          >
            <ClipboardCopy className="h-4 w-4" />
            Copiar Relatório do Dia
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { tab: 'import' as TabId, label: 'Importar Ficha', icon: Download },
          { tab: 'cal' as TabId, label: 'Abrir Agenda', icon: Calendar },
          { tab: 'db' as TabId, label: 'Banco de Fichas', icon: FileText },
          { tab: 'dashboard' as TabId, label: 'Dashboard', icon: LayoutDashboard },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.tab}
              type="button"
              onClick={() => onNavigate(action.tab)}
              className="boutique-card group flex min-h-[92px] flex-col items-center justify-center gap-2.5 p-4 text-center transition-all hover:-translate-y-0.5 hover:border-[#D36F44]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4DFD5] text-[#D36F44] transition-colors group-hover:bg-[#D36F44] group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-semibold text-[#3D2618] sm:text-sm">{action.label}</span>
            </button>
          );
        })}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-3xl font-bold text-[#D36F44]">
            {activeFichas.length + servicos.length}
          </div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Total Ativas
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-3xl font-bold text-[#3D2618]">{staying.length}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Hospedados Agora
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-3xl font-bold text-[#D36F44]">{upcoming.length}</div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            Check-ins (7 dias)
          </div>
        </div>
        <div className="boutique-card p-4 text-center">
          <div className="font-display text-2xl font-bold text-[#3D2618] sm:text-3xl">
            {fmt(receitaPendenteMes)}
          </div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A6052]">
            A Receber (Mês)
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="boutique-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E6DFD5] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4DFD5] text-[#D36F44]">
                <ShoppingCart className="h-4 w-4" />
              </span>
              <h2 className="font-display text-xl font-bold text-[#3D2618]">
                Prioridades Máximas Pendentes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="min-h-[36px] whitespace-nowrap text-xs font-semibold text-[#D36F44] hover:underline"
            >
              Ver todas →
            </button>
          </div>
          {pendingAltaTasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#7A6052]">
              Tudo em ordem. Nenhuma prioridade máxima pendente.
            </p>
          ) : (
            <ul className="divide-y divide-dashed divide-[#E6DFD5]">
              {pendingAltaTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between py-2.5 text-sm font-medium text-[#3D2618]"
                >
                  <span>• {t.texto}</span>
                  <span className="rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#C0392B]">
                    Alta
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="boutique-card p-5">
          <div className="mb-3 flex items-center gap-2.5 border-b border-[#E6DFD5] pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#1E7E48]">
              <Bell className="h-4 w-4" />
            </span>
            <h2 className="font-display text-xl font-bold text-[#3D2618]">
              Lembretes de Véspera (WhatsApp)
            </h2>
          </div>
          {lembretes.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#7A6052]">
              Nenhum lembrete agendado para amanhã.
            </p>
          ) : (
            <div className="space-y-3">
              {lembretes.map(({ item, isFicha }) => {
                const url = buildWhatsAppReminderUrl(item, isFicha);
                const title = isFicha ? getPetsDisplayName(item as Ficha) : (item as Servico).petNome;
                const tipoLabel = isFicha
                  ? 'Hospedagem'
                  : getServiceMeta((item as Servico).tipo).label;
                const tutor = (item as Ficha).ownerNome || (item as Servico).contato || '—';
                const photo = item.foto;
                return (
                  <div
                    key={`${isFicha ? 'f' : 's'}-${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A7F3D0] bg-[#F8F3ED] p-3.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#F4DFD5] text-xs font-bold text-[#3D2618] shadow-xs">
                        {photo ? (
                          <img
                            src={photo}
                            alt={title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          title.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#3D2618]">{title}</div>
                        <div className="text-xs text-[#7A6052]">
                          {tipoLabel} · Tutor: {tutor} · Amanhã
                        </div>
                      </div>
                    </div>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1E7E48] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Enviar WhatsApp
                      </a>
                    ) : (
                      <span className="text-xs font-medium text-[#C0392B]">Sem telefone</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="boutique-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E6DFD5] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4DFD5] text-[#D36F44]">
              <LogOut className="h-4 w-4" />
            </span>
            <h2 className="font-display text-xl font-bold text-[#3D2618]">
              Saídas de Hoje (Check-outs)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cal')}
            className="min-h-[36px] whitespace-nowrap text-xs font-semibold text-[#D36F44] hover:underline"
          >
            Ver calendário →
          </button>
        </div>
        {checkoutsToday.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#7A6052]">Nenhuma saída prevista para hoje.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {checkoutsToday.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onOpenFicha(f.id)}
                className="flex w-full items-start gap-3.5 rounded-xl border border-[#E6DFD5] bg-[#F8F3ED] p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#D36F44]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#F4DFD5] text-sm font-bold text-[#3D2618] shadow-xs">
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
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#3D2618]">{getPetsDisplayName(f)}</span>
                    <span className="rounded-md bg-[#F4DFD5] px-2 py-0.5 text-[11px] font-bold text-[#D36F44]">
                      {f.horaSaida ? `Saída ${f.horaSaida}` : 'Sai hoje'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#7A6052]">
                    Tutor: {f.ownerNome || '—'} · {f.ownerTel || 'Sem WhatsApp'}
                  </p>
                  {f.itensTrouxe && f.itensTrouxe.length > 0 ? (
                    <div className="mt-2.5">
                      <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#7A6052]">
                        Devolver ao tutor:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {f.itensTrouxe.map((item) => (
                          <span
                            key={item}
                            className="rounded-lg border border-[#E6DFD5] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#3D2618]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs italic text-[#7A6052]">Nenhum item registrado.</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="boutique-card p-5">
          <div className="mb-3 flex items-center gap-2.5 border-b border-[#E6DFD5] pb-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4DFD5] text-[#D36F44]">
              <Calendar className="h-4 w-4" />
            </span>
            <h2 className="font-display text-xl font-bold text-[#3D2618]">
              Próximos Check-ins (7 dias)
            </h2>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#7A6052]">
              Nenhum check-in agendado para os próximos 7 dias.
            </p>
          ) : (
            <div className="divide-y divide-[#E6DFD5]">
              {upcoming.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOpenFicha(f.id)}
                  className="flex min-h-[58px] w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-[#F8F3ED]/60"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#F4DFD5] text-xs font-bold text-[#3D2618] shadow-xs">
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
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#3D2618]">{getAllPetNames(f)}</div>
                    <div className="text-xs text-[#7A6052]">
                      Tutor: {f.ownerNome || '—'} · {f.numDias} diária(s)
                    </div>
                  </div>
                  <div className="whitespace-nowrap rounded-lg bg-[#EFEBE9] px-2.5 py-1 text-xs font-semibold text-[#3D2618] tabular-nums">
                    {fmtDateBR(f.dataEntrada)}
                    {f.horaEntrada ? ` ${f.horaEntrada}` : ''}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="boutique-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E6DFD5] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFEBE9] text-[#3D2618]">
                <HomeIcon className="h-4 w-4" />
              </span>
              <h2 className="font-display text-xl font-bold text-[#3D2618]">Hospedados Agora</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('db')}
              className="min-h-[36px] whitespace-nowrap text-xs font-semibold text-[#D36F44] hover:underline"
            >
              Ver fichas →
            </button>
          </div>
          {staying.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#7A6052]">Nenhum pet hospedado no momento.</p>
          ) : (
            <div className="divide-y divide-[#E6DFD5]">
              {staying.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOpenFicha(f.id)}
                  className="flex min-h-[58px] w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-[#F8F3ED]/60"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#F4DFD5] text-xs font-bold text-[#3D2618] shadow-xs">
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
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#3D2618]">
                      <span>{getPetsDisplayName(f)}</span>
                      {f.pagamentoRealizado && <CheckCircle2 className="h-3.5 w-3.5 text-[#1E7E48]" />}
                    </div>
                    <div className="text-xs text-[#7A6052]">Tutor: {f.ownerNome || '—'}</div>
                  </div>
                  <div className="whitespace-nowrap rounded-lg bg-[#EFEBE9] px-2.5 py-1 text-xs font-semibold text-[#3D2618] tabular-nums">
                    {fmtDateBR(f.dataEntrada)} → {fmtDateBR(f.dataSaida)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
