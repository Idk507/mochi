// The "plug in your Claude" checklist.
import type { ChatApi, ChatState } from '../../core/chat';
import { checklist } from '../logic/chatView';
import { byId, setText } from '../ui/dom';

export function createSetup(api: ChatApi) {
  const panel = byId<HTMLDetailsElement>('setup');
  const startAtLogin = byId<HTMLInputElement>('start-at-login');
  let openedForProblem = false;

  byId('recheck').addEventListener('click', () => api.recheck());
  byId('install-plugin').addEventListener('click', () => api.installPlugin());
  byId('copy-sign-in').addEventListener('click', () => api.copySignIn());
  byId('guide').addEventListener('click', () => api.openGuide());
  startAtLogin.addEventListener('change', () => api.setStartAtLogin(startAtLogin.checked));

  return {
    update(state: ChatState): void {
      const { claude } = state;
      const checks = checklist(state);
      const problem = checks.some((check) => !check.ok);
      setText(
        byId('setup-summary'),
        !claude.checked
          ? 'Checking Claude Code...'
          : problem
            ? 'Finish setting up'
            : 'Connected to Claude Code',
      );
      panel.classList.toggle('ready', claude.checked && !problem);
      byId('checks').replaceChildren(
        ...checks.map((check) =>
          Object.assign(document.createElement('li'), {
            className: check.ok ? 'ok' : 'todo',
            textContent: check.text,
          }),
        ),
      );
      byId('guide').hidden = !claude.checked || claude.found;
      byId('copy-sign-in').hidden = claude.signedIn !== false;
      byId('sign-in-help').hidden = claude.signedIn !== false;
      byId('install-plugin').hidden = claude.pluginInstalled !== false;
      startAtLogin.checked = state.startAtLogin;
      // Open once when something needs doing; after that it is the user's to close.
      if (claude.checked && problem && !openedForProblem) {
        openedForProblem = true;
        panel.open = true;
      }
    },
  };
}
