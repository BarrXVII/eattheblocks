import { useRef, useState } from 'react';
import Stepper from '../components/Stepper';
import { IconBell, IconLock } from '../components/Icons';
import { exportBackup, importBackup, saveSettings, wipeAll } from '../lib/db';
import type { Reminders, Settings } from '../lib/types';
import { today } from '../lib/dates';
import { DISCLAIMER } from '../lib/phases';
import { askPermission, notificationsSupported } from '../lib/reminders';
import { buildICS } from '../lib/ics';
import type { CycleStats } from '../lib/cycle';

function download(name: string, content: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {sub && <span className="muted block small">{sub}</span>}
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <i className="switch" />
    </label>
  );
}

export default function SettingsScreen({ settings, stats, onChange }: { settings: Settings; stats: CycleStats; onChange: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'denied'));
  const r = settings.reminders;

  async function update(patch: Partial<Settings>) {
    await saveSettings({ ...settings, ...patch });
    onChange();
  }
  async function updateR(patch: Partial<Reminders>) {
    if (Object.values(patch).includes(true) && perm === 'default') setPerm(await askPermission());
    await update({ reminders: { ...r, ...patch } });
  }

  async function doExport() {
    download(`luna-backup-${today()}.json`, JSON.stringify(await exportBackup(), null, 2), 'application/json');
    setMsg('Backup scaricato ✓');
  }

  async function doImport(file: File) {
    try {
      const json = JSON.parse(await file.text());
      if (!confirm('Importare il backup? I dati attuali verranno sostituiti.')) return;
      await importBackup(json);
      setMsg('Backup importato ✓');
      onChange();
    } catch (e) {
      setMsg(`Errore: ${(e as Error).message}`);
    }
  }

  async function doWipe() {
    if (!confirm("Cancellare TUTTI i dati di Luna da questo dispositivo? L'operazione non si può annullare.")) return;
    await wipeAll();
    localStorage.clear();
    onChange();
  }

  return (
    <div className="settings">
      <header className="top">
        <div>
          <span className="eyebrow">Profilo</span>
          <h1 className="display">Impostazioni</h1>
        </div>
      </header>

      <div className="card">
        <h3>Il tuo ciclo</h3>
        <p className="muted small">Valori di partenza: Luna li affina con i cicli che registri.</p>
        <div className="set-row">
          <span>Durata del ciclo</span>
          <Stepper compact value={settings.cycleLength} min={15} max={60} unit="gg" onChange={(v) => update({ cycleLength: v })} />
        </div>
        <div className="set-row">
          <span>Mestruazioni</span>
          <Stepper compact value={settings.periodLength} min={1} max={12} unit="gg" onChange={(v) => update({ periodLength: v })} />
        </div>
      </div>

      <div className="card">
        <h3 className="with-icon"><IconBell /> Promemoria</h3>
        <Toggle on={r.period} onChange={(v) => updateR({ period: v })} label="Ciclo in arrivo" sub={`${r.periodDaysBefore} ${r.periodDaysBefore === 1 ? 'giorno' : 'giorni'} prima`} />
        {r.period && (
          <div className="set-row sub">
            <span>Giorni di anticipo</span>
            <Stepper compact value={r.periodDaysBefore} min={0} max={7} unit="gg" onChange={(v) => updateR({ periodDaysBefore: v })} />
          </div>
        )}
        <Toggle on={r.fertile} onChange={(v) => updateR({ fertile: v })} label="Finestra fertile" sub="Quando inizia" />
        <Toggle on={r.pill} onChange={(v) => updateR({ pill: v })} label="Pillola" sub="Ogni giorno" />
        {r.pill && (
          <div className="set-row sub">
            <span>Orario</span>
            <input type="time" className="time-input" value={r.pillTime} onChange={(e) => updateR({ pillTime: e.target.value })} />
          </div>
        )}

        <div className="notice">
          {!notificationsSupported() || perm === 'denied' ? (
            <span>Le notifiche non sono attive in questo browser: vedrai i promemoria come banner dentro l'app.</span>
          ) : (
            <span>Le notifiche di una web app arrivano quando Luna è aperta o in background. Su iPhone servono iOS 16.4+ e Luna aggiunta alla schermata Home.</span>
          )}
          <strong>Per avvisi sempre affidabili, aggiungili al calendario del telefono:</strong>
        </div>
        <button
          className="btn"
          onClick={() => {
            download('luna-promemoria.ics', buildICS(settings, stats), 'text/calendar');
            setMsg('File calendario scaricato: aprilo per aggiungere gli eventi ✓');
          }}
        >
          📅 Aggiungi al calendario
        </button>
        <p className="muted small">
          Il file contiene solo {['le date previste dei prossimi 6 cicli', r.fertile && 'le finestre fertili', r.pill && 'la pillola giornaliera'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' e $1')}: nessun sintomo o nota. Riesportalo ogni tanto, perché le previsioni migliorano.
        </p>
      </div>

      <div className="card">
        <h3 className="with-icon"><IconLock /> Privacy e dati</h3>
        <p className="muted small">Tutto è salvato solo su questo dispositivo. Nessun server, account, pubblicità o tracciamento. Anche i font sono inclusi nell'app.</p>
        <button className="btn" onClick={doExport}>⬇️ Esporta backup</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>⬆️ Importa backup</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
        <button className="btn danger" onClick={doWipe}>🗑️ Cancella tutti i dati</button>
        {msg && <p className="small toast-msg">{msg}</p>}
      </div>

      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  );
}
