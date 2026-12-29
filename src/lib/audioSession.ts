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

const holders = new Set<string>();

function apply() {
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (!session) return;
  const type = holders.size > 0 ? 'playback' : 'auto';
  try {
    if (session.type !== type) session.type = type;
  } catch {
    // Unsupported: audio still plays, but follows the ringer switch
  }
}

/** Make audio play with the ringer off. Call before starting sound. */
export function holdPlayback(holder: string): void {
  holders.add(holder);
  apply();
}

/** Hand the audio session back once this holder has gone quiet. */
export function releasePlayback(holder: string): void {
  if (holders.delete(holder)) apply();
}

/** An AudioContext that iOS will not list in Now Playing. */
export function createQuietAudioContext(): AudioContext {
  if (!(navigator as AudioSessionNavigator).audioSession) return new AudioContext();
  try {
    const frame = document.createElement('iframe');
    // Must be set before the frame is attached, when its permissions are fixed
    frame.setAttribute('allow', "microphone 'none'");
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.title = 'Audio player';
    frame.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(frame);
    const Ctx = (frame.contentWindow as AudioWindow | null)?.AudioContext;
    if (Ctx) return new Ctx();
    frame.remove();
  } catch {
    // Fall through to a normal context
  }
  return new AudioContext();
}
