import { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, HardDriveDownload, Trash2, Upload } from 'lucide-react';
import { clearAudioCache, downloadAllAudio, getCachedAudioCount } from '../lib/audio';
import { isIos, resolveSpeechCheck } from '../lib/speech';
import { SPEECH_MODEL_SIZE } from '../lib/speechModelInfo';
import type { DictionaryData, PronunciationStyle, ThemeMode, UserSettings } from '../lib/types';

interface SettingsViewProps {
  data: DictionaryData;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => void;
  onToast: (msg: string) => void;
}

export function SettingsView({
  data,
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onToast,
}: SettingsViewProps) {
  const [cachedCount, setCachedCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void getCachedAudioCount().then(setCachedCount);
  }, []);

  const handleDownloadAudio = async () => {
    if (downloading) {
      abortRef.current?.abort();
      setDownloading(false);
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setDownloading(true);
    const result = await downloadAllAudio(
      data.entries,
      (done, total) => setProgress({ done, total }),
      ctrl.signal
    );
    setDownloading(false);
    const count = await getCachedAudioCount();
    setCachedCount(count);
    if (result.aborted) {
      onToast(`Paused — ${count.toLocaleString()} clips cached`);
    } else {
      onToast(`Offline audio ready (${count.toLocaleString()} clips)`);
    }
  };

  const handleClearAudio = async () => {
    await clearAudioCache();
    setCachedCount(0);
    setProgress(null);
    onToast('Cleared cached audio');
  };

  const speechCheck = resolveSpeechCheck(settings.speechCheck);
  const totalAudio = data.meta.audioCount || data.entries.length;
  const pct =
    progress && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : Math.round((cachedCount / totalAudio) * 100);

  return (
    <div className="view">
      <div className="view-header with-pad">
        <h1 className="view-title">More</h1>
      </div>

      <div className="scroll-area">
        <div className="settings-group">
          <div className="settings-group-label">Display</div>
          <div className="settings-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <div className="settings-row-title">Pronunciation</div>
              <div className="settings-row-desc">
                {settings.pronunciation === 'franco' && 'Franco / Arabizi (3aayish, 7aya)'}
                {settings.pronunciation === 'simple' && 'Plain phonetics (aayish, haya)'}
                {settings.pronunciation === 'linguistic' && 'ECAV linguistic (3āyiš, ɧáya)'}
              </div>
            </div>
            <div className="segmented">
              {([
                ['franco', 'Franco'],
                ['simple', 'Simple'],
                ['linguistic', 'ECAV'],
              ] as [PronunciationStyle, string][]).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`seg-btn${settings.pronunciation === val ? ' active' : ''}`}
                  onClick={() => onUpdateSettings({ pronunciation: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-title">Theme</div>
            <div className="segmented">
              {([
                ['system', 'Auto'],
                ['light', 'Light'],
                ['dark', 'Dark'],
              ] as [ThemeMode, string][]).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`seg-btn${settings.theme === val ? ' active' : ''}`}
                  onClick={() => onUpdateSettings({ theme: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-title">Show Vowel Marks</div>
              <div className="settings-row-desc">Display Arabic tashkeel in lists and cards</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showTashkeel}
              className={`toggle${settings.showTashkeel ? ' on' : ''}`}
              onClick={() => onUpdateSettings({ showTashkeel: !settings.showTashkeel })}
            />
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group-label">Flashcards</div>
          <div className="settings-row">
            <div className="settings-row-title">Front Side</div>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn${settings.flashcardPrompt === 'arabic' ? ' active' : ''}`}
                onClick={() => onUpdateSettings({ flashcardPrompt: 'arabic' })}
              >
                Arabic
              </button>
              <button
                type="button"
                className={`seg-btn${settings.flashcardPrompt === 'english' ? ' active' : ''}`}
                onClick={() => onUpdateSettings({ flashcardPrompt: 'english' })}
              >
                English
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-title">Pronunciation on Front</div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showPronunciationOnCard}
              className={`toggle${settings.showPronunciationOnCard ? ' on' : ''}`}
              onClick={() =>
                onUpdateSettings({ showPronunciationOnCard: !settings.showPronunciationOnCard })
              }
            />
          </div>

          <div className="settings-row">
            <div className="settings-row-title">Auto-Play Audio</div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoPlayAudio}
              className={`toggle${settings.autoPlayAudio ? ' on' : ''}`}
              onClick={() => onUpdateSettings({ autoPlayAudio: !settings.autoPlayAudio })}
            />
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-title">Play When Ringer Is Off (iPhone)</div>
              <div className="settings-row-desc">
                {settings.ignoreRinger
                  ? 'Playing a word stops your music, and it won’t restart by itself.'
                  : 'Words play over your music, but are silent when the ringer is off.'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.ignoreRinger}
              aria-label="Play when ringer is off"
              className={`toggle${settings.ignoreRinger ? ' on' : ''}`}
              onClick={() => onUpdateSettings({ ignoreRinger: !settings.ignoreRinger })}
            />
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group-label">Read Aloud</div>
          <div className="settings-row" style={{ flexWrap: 'wrap' }}>
            <div>
              <div className="settings-row-title">Speech Checker</div>
              <div className="settings-row-desc">
                {speechCheck === 'device'
                  ? `Runs in this app and works offline, after one ${SPEECH_MODEL_SIZE} download.`
                  : isIos()
                    ? 'Uses Apple’s speech recognition. From the Home Screen, it opens Safari.'
                    : 'Uses this browser’s speech recognition, where it has one.'}
              </div>
            </div>
            <div className="segmented">
              {([
                ['browser', isIos() ? 'Apple' : 'Browser'],
                ['device', 'In-App'],
              ] as ['browser' | 'device', string][]).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={speechCheck === val}
                  className={`seg-btn${speechCheck === val ? ' active' : ''}`}
                  onClick={() => onUpdateSettings({ speechCheck: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group-label">Offline Audio</div>
          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div className="settings-row-title tabular">
                {cachedCount.toLocaleString()} / {totalAudio.toLocaleString()} clips cached
              </div>
              <span className="index-row-meta tabular">{Math.min(100, pct)}%</span>
            </div>
            <div className="progress-track" style={{ margin: 0 }}>
              <div className="progress-fill" style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn${downloading ? '' : ' primary'}`}
                onClick={() => void handleDownloadAudio()}
              >
                <HardDriveDownload size={14} />
                {downloading
                  ? `Pause (${progress?.done ?? 0}/${progress?.total ?? totalAudio})`
                  : cachedCount >= totalAudio
                  ? 'Verify Pack'
                  : 'Download All (~56 MB)'}
              </button>
              {cachedCount > 0 && !downloading && (
                <button type="button" className="btn" onClick={() => void handleClearAudio()}>
                  <Trash2 size={14} />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group-label">Backup</div>
          <div className="settings-row" style={{ justifyContent: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn primary" onClick={onExportBackup}>
              <Download size={14} />
              Export JSON
            </button>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              <Upload size={14} />
              Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') onImportBackup(reader.result);
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div className="settings-group" style={{ borderBottom: 'none' }}>
          <div className="settings-group-label">About & Attribution</div>
          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
            <div className="settings-row-desc" style={{ marginTop: 0 }}>
              <strong>iPhone/iPad:</strong> Safari → Share → Add to Home Screen.{' '}
              <strong>Android:</strong> Chrome → ⋮ → Install app.
            </div>
            <div className="settings-row-desc">
              Dictionary entries and audio originate from the AnkiWeb shared deck{' '}
              <strong>“Misr words Egyptian”</strong> (ECAV & core 3amiya). Full credit to the original authors and voice contributors.
            </div>
            <div className="settings-row-desc">
              Added words were cross-checked with Wiktionary (CC BY-SA), ArzEn-MultiGenre by Rania
              Al-Sabbagh (CC BY 4.0), an Egyptian Arabic Wikipedia corpus (CC BY-SA 4.0), FineWeb2
              (ODC-By). Some everyday words and phrases were filled in with the help of Lisaan Masry
              (www.lisaanmasry.org, Copyright © 2007-2020 Mike Green), for non-commercial use.
            </div>
            <a
              href={data.meta.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
            >
              AnkiWeb source
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
