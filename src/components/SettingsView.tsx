import { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, HardDriveDownload, Smartphone, Trash2, Upload } from 'lucide-react';
import { clearAudioCache, downloadAllAudio, getCachedAudioCount } from '../lib/audio';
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

  const totalAudio = data.meta.audioCount || data.entries.length;
  const pct = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : Math.round((cachedCount / totalAudio) * 100);

  return (
    <div className="view">
      <div className="view-header">
        <h1 className="view-title">More</h1>
        <div className="view-subtitle">Display preferences, offline audio, backup & credits</div>
      </div>

      <div className="scroll-area">
        <div className="content-narrow">
          <div className="settings-group">
            <div className="section-label">Display</div>
            <div className="settings-card">
              <div className="settings-row" style={{ flexWrap: 'wrap' }}>
                <div>
                  <div className="settings-row-title">Pronunciation Style</div>
                  <div className="settings-row-desc">
                    {settings.pronunciation === 'franco' && 'Egyptian Arabizi (e.g. 3aayish, 7aya)'}
                    {settings.pronunciation === 'simple' && 'Plain English-friendly (e.g. aayish, haya)'}
                    {settings.pronunciation === 'linguistic' && 'Exact ECAV symbols (e.g. 3āyiš, ɧáya)'}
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
                <div>
                  <div className="settings-row-title">Theme</div>
                  <div className="settings-row-desc">Match your device or lock light/dark</div>
                </div>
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
                  <div className="settings-row-title">Show Vowel Marks (Tashkeel)</div>
                  <div className="settings-row-desc">
                    Display fatha, kasra, damma, and shadda in lists and cards
                  </div>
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
          </div>

          <div className="settings-group">
            <div className="section-label">Flashcards</div>
            <div className="settings-card">
              <div className="settings-row">
                <div>
                  <div className="settings-row-title">Card Front Prompt</div>
                  <div className="settings-row-desc">Show Arabic or English first</div>
                </div>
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
                <div>
                  <div className="settings-row-title">Show Pronunciation on Front</div>
                  <div className="settings-row-desc">Turn off to test pure Arabic reading</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showPronunciationOnCard}
                  className={`toggle${settings.showPronunciationOnCard ? ' on' : ''}`}
                  onClick={() =>
                    onUpdateSettings({
                      showPronunciationOnCard: !settings.showPronunciationOnCard,
                    })
                  }
                />
              </div>

              <div className="settings-row">
                <div>
                  <div className="settings-row-title">Auto-Play Audio</div>
                  <div className="settings-row-desc">Play clip automatically during reviews</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autoPlayAudio}
                  className={`toggle${settings.autoPlayAudio ? ' on' : ''}`}
                  onClick={() => onUpdateSettings({ autoPlayAudio: !settings.autoPlayAudio })}
                />
              </div>
            </div>
          </div>

          <div className="settings-group">
            <div className="section-label">Offline Audio Pack</div>
            <div className="settings-card">
              <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div className="settings-row-title">
                      {cachedCount.toLocaleString()} / {totalAudio.toLocaleString()} clips saved offline
                    </div>
                    <div className="settings-row-desc">
                      About 56 MB total. Audio also caches automatically every time you play a word.
                    </div>
                  </div>
                  <span className="deck-pill">{Math.min(100, pct)}%</span>
                </div>
                <div className="progress-track" style={{ margin: 0 }}>
                  <div className="progress-fill" style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`action-btn${downloading ? '' : ' primary'}`}
                    onClick={() => void handleDownloadAudio()}
                  >
                    <HardDriveDownload size={16} />
                    {downloading
                      ? `Pause (${progress?.done ?? 0}/${progress?.total ?? totalAudio})`
                      : cachedCount >= totalAudio
                      ? 'Verify Audio Pack'
                      : 'Download All Audio'}
                  </button>
                  {cachedCount > 0 && !downloading && (
                    <button type="button" className="action-btn" onClick={() => void handleClearAudio()}>
                      <Trash2 size={15} />
                      Clear Cache
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="settings-group">
            <div className="section-label">Your Data & Backup</div>
            <div className="settings-card">
              <div className="settings-row">
                <div>
                  <div className="settings-row-title">Local-first storage</div>
                  <div className="settings-row-desc">
                    Bookmarks, lists, and flashcard intervals live privately on this device. Export a JSON file anytime to back up or move phones.
                  </div>
                </div>
              </div>
              <div className="settings-row" style={{ justifyContent: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="action-btn primary" onClick={onExportBackup}>
                  <Download size={16} />
                  Export Backup
                </button>
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} />
                  Import Backup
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
                      if (typeof reader.result === 'string') {
                        onImportBackup(reader.result);
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          <div className="settings-group">
            <div className="section-label">Add to Home Screen</div>
            <div className="settings-card">
              <div className="settings-row">
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Smartphone size={18} color="var(--accent)" style={{ marginTop: 2, flexShrink: 0 }} />
                  <div className="settings-row-desc" style={{ marginTop: 0, fontSize: 13 }}>
                    <strong>iPhone / iPad (Safari):</strong> tap Share → <em>Add to Home Screen</em>.
                    <br />
                    <strong>Android (Chrome):</strong> tap menu (⋮) → <em>Install app</em> / <em>Add to Home screen</em>.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="settings-group">
            <div className="section-label">Credits & Attribution</div>
            <div className="settings-card">
              <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
                <div className="settings-row-title">Kalamak · Egyptian Arabic Dictionary</div>
                <div className="settings-row-desc" style={{ fontSize: 13 }}>
                  Dictionary entries, romanizations, topic categories, and audio recordings originate from the community-shared AnkiWeb deck{' '}
                  <strong>“Misr words Egyptian”</strong> (based on ECAV — Egyptian Colloquial Arabic Vocabulary — and core 3amiya vocabulary). Full credit to the original deck authors and voice contributors.
                </div>
                <a
                  href={data.meta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    textDecoration: 'none',
                  }}
                >
                  View original deck on AnkiWeb
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
