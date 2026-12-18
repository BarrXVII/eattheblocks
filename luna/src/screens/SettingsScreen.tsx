import { useRef, useState } from 'react';
import Stepper from '../components/Stepper';
import { exportBackup, importBackup, saveSettings, wipeAll } from '../lib/db';
import type { Settings } from '../lib/types';
import { today } from '../lib/dates';
import { DISCLAIMER } from '../lib/phases';

export default function SettingsScreen({ settings, onChange }: { settings: Settings; onChange: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function update(patch: Partial<Settings>) {
    await saveSettings({ ...settings, ...patch });
    onChange();
  }

  async function doExport() {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `luna-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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
    if (!confirm('Cancellare TUTTI i dati di Luna da questo dispositivo? L\'operazione non si può annullare.')) return;
    await wipeAll();
    onChange();
  }

  return (
    <div className="settings">
      <h1>Impostazioni</h1>

      <div className="card">
        <h3>Il tuo ciclo</h3>
        <p className="muted small">Questi valori servono come base: Luna li affina con i cicli che registri.</p>
        <label className="row">Durata del ciclo</label>
        <Stepper value={settings.cycleLength} min={15} max={60} unit="giorni" onChange={(v) => update({ cycleLength: v })} />
        <label className="row">Durata delle mestruazioni</label>
        <Stepper value={settings.periodLength} min={1} max={12} unit="giorni" onChange={(v) => update({ periodLength: v })} />
      </div>

      <div className="card">
        <h3>🔒 Privacy e dati</h3>
        <p className="muted small">Tutti i tuoi dati sono salvati solo su questo dispositivo. Luna non usa server, account, pubblicità o tracciamento.</p>
        <button className="btn" onClick={doExport}>⬇️ Esporta backup</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>⬆️ Importa backup</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])}
        />
        <button className="btn danger" onClick={doWipe}>🗑️ Cancella tutti i dati</button>
        {msg && <p className="small">{msg}</p>}
      </div>

      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  );
}
