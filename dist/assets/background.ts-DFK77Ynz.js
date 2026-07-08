import{D as i}from"./index-06pg57Vi.js";const s=[{id:"ask-ai",title:'Ask AI about "%s"'},{id:"explain",title:'Explain "%s"'},{id:"summarize",title:'Summarize "%s"'},{id:"translate",title:'Translate "%s"'},{id:"improve",title:'Improve writing: "%s"'},{id:"fix-grammar",title:'Fix grammar: "%s"'},{id:"continue",title:'Continue writing: "%s"'}],o={"ask-ai":`Please answer the following:

`,explain:`Please explain the following text clearly and concisely:

`,summarize:`Please summarize the following text:

`,translate:`Please translate the following text to English (or specify target language):

`,improve:`Please improve the following writing while keeping the same meaning:

`,"fix-grammar":`Please fix the grammar and spelling in the following text:

`,continue:`Please continue writing from where this text left off:

`};chrome.runtime.onInstalled.addListener(async()=>{(await chrome.storage.local.get(["windowState"])).windowState||await chrome.storage.local.set({windowState:i.windowState,conversations:i.conversations,activeConversationId:i.activeConversationId});for(const e of s)chrome.contextMenus.create({id:e.id,title:e.title,contexts:["selection"]})});chrome.contextMenus.onClicked.addListener((t,e)=>{if(!(e!=null&&e.id)||!t.selectionText)return;const n=`${o[t.menuItemId]??""}${t.selectionText}`;chrome.tabs.sendMessage(e.id,{type:"CONTEXT_MENU_PROMPT",prompt:n}),chrome.tabs.sendMessage(e.id,{type:"OPEN_CHAT"})});chrome.commands.onCommand.addListener((t,e)=>{e!=null&&e.id&&(t==="toggle-chat"||t==="toggle-ai")&&chrome.tabs.sendMessage(e.id,{type:"TOGGLE_CHAT"})});
