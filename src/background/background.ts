import { DEFAULT_STORAGE } from '../storage/index';

const CONTEXT_MENU_ITEMS = [
  { id: 'ask-ai', title: 'Ask AI about "%s"' },
  { id: 'explain', title: 'Explain "%s"' },
  { id: 'summarize', title: 'Summarize "%s"' },
  { id: 'translate', title: 'Translate "%s"' },
  { id: 'improve', title: 'Improve writing: "%s"' },
  { id: 'fix-grammar', title: 'Fix grammar: "%s"' },
  { id: 'continue', title: 'Continue writing: "%s"' },
] as const;

const PROMPT_MAP: Record<string, string> = {
  'ask-ai': 'Please answer the following:\n\n',
  explain: 'Please explain the following text clearly and concisely:\n\n',
  summarize: 'Please summarize the following text:\n\n',
  translate: 'Please translate the following text to English (or specify target language):\n\n',
  improve: 'Please improve the following writing while keeping the same meaning:\n\n',
  'fix-grammar': 'Please fix the grammar and spelling in the following text:\n\n',
  continue: 'Please continue writing from where this text left off:\n\n',
};

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['windowState']);
  if (!existing.windowState) {
    await chrome.storage.local.set({
      windowState: DEFAULT_STORAGE.windowState,
      conversations: DEFAULT_STORAGE.conversations,
      activeConversationId: DEFAULT_STORAGE.activeConversationId,
    });
  }

  for (const item of CONTEXT_MENU_ITEMS) {
    chrome.contextMenus.create({
      id: item.id,
      title: item.title,
      contexts: ['selection'],
    });
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id || !info.selectionText) return;

  const prefix = PROMPT_MAP[info.menuItemId as string] ?? '';
  const prompt = `${prefix}${info.selectionText}`;

  chrome.tabs.sendMessage(tab.id, {
    type: 'CONTEXT_MENU_PROMPT',
    prompt,
  });
  chrome.tabs.sendMessage(tab.id, { type: 'OPEN_CHAT' });
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (!tab?.id) return;

  if (command === 'toggle-chat' || command === 'toggle-ai') {
    chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_CHAT' });
  }
});
