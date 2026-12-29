/**
 * iOS mutes Web Audio when the ringer switch is off, unless the page declares its audio
 * as "playback" (Safari 17+). Declaring that also makes the page's AudioContexts eligible
 * for Now Playing. WebKit applies the ringer behavior to the whole page, but decides
 * Now Playing from the document that owns the context, and a document without microphone
 * permission always counts as "auto". So: the page asks for playback, and the context
 * lives in a hidden frame that is denied the microphone.
 * See WebKit's AudioContext::isNowPlayingEligible and DOMAudioSession::typeForDocument.
 */

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };
type AudioWindow = Window & { AudioContext?: typeof AudioContext };

/**
 * Make clips audible with the ringer off. Call inside the tap, before starting sound.
 * Never handed back: it only affects other apps while our audio is running, and
 * switching back and forth gives iOS chances to start a clip under the old setting.
 */
export function requestPlayback(): void {
  const session = (navigator as AudioSessionNavigator).audioSession;
  try {
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch {
    // Unsupported: audio still plays, but follows the ringer switch
  }
}

/** Reused by every context, so rebuilding one doesn't pile up frames */
let frame: HTMLIFrameElement | null = null;

/** An AudioContext that iOS will not list in Now Playing. */
export function createQuietAudioContext(): AudioContext {
  if (!(navigator as AudioSessionNavigator).audioSession) return new AudioContext();
  try {
    if (!frame) {
      frame = document.createElement('iframe');
      // Must be set before the frame is attached, when its permissions are fixed
      frame.setAttribute('allow', "microphone 'none'");
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.title = 'Audio player';
      frame.style.cssText =
        'position:fixed;top:0;left:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
      document.body.appendChild(frame);
    }
    const Ctx = (frame.contentWindow as AudioWindow | null)?.AudioContext;
    if (Ctx) return new Ctx();
  } catch {
    // Fall through to a normal context
  }
  return new AudioContext();
}
