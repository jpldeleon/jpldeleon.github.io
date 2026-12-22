(() => {
  'use strict';
  if (window.__jptAI) return;
  window.__jptAI = true;

  const API = 'https://quick-message.jpldeleon-paul.workers.dev/chat';
  const root = document.querySelector('.jpt');
  if (!root) return;

  const output = root.querySelector('.jpt-out');
  const input = root.querySelector('#jpt-chat-input');
  const sendButton = root.querySelector('.jpt-send');
  if (!output || !input || !sendButton) return;

  const history = [];
  let busy = false;
  const TOPICS = {
    about: 'Tell me about yourself.',
    experience: 'Where have you worked, and what did you do?',
    skills: 'What are your main skills and tools?',
    projects: 'What projects have you built? Explain the most relevant ones.',
    education: 'What education and training have you completed?',
    certs: 'What certifications or training do you have?',
    resume: 'Where can I view or download your resume?',
    contact: 'How can I contact you?',
    hobbies: 'What do you enjoy outside work?',
    help: 'What topics can I ask you about?'
  };

  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function formatReply(value) {
    let html = escapeHTML(value);
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) =>
      '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    return html.split('\n').map(line => {
      if (!line.trim()) return '<span class="jpt-gap"></span>';
      if (/^\s*[-•]\s/.test(line)) return '<span class="jpt-li">' + line.replace(/^\s*[-•]\s/, '') + '</span>';
      return '<span>' + line + '</span>';
    }).join('<br>');
  }

  function addMessage(content, kind) {
    const node = document.createElement('div');
    node.className = 'jpt-ln ' + kind;
    node.innerHTML = kind === 'u' ? escapeHTML(content) : formatReply(content);
    output.appendChild(node);
    output.scrollTop = output.scrollHeight;
    return node;
  }

  function syncButton() {
    sendButton.disabled = busy || !input.value.trim();
    sendButton.setAttribute('aria-busy', String(busy));
  }

  async function ask(question, label) {
    const message = String(question || '').trim();
    if (!message || busy) return;
    if (/^(clear|cls)$/i.test(message)) {
      history.length = 0;
      const clear = root.querySelector('.jpt-clr');
      if (clear) clear.click();
      return;
    }

    if (window.jptClose && /^(exit|quit|close)$/i.test(message)) {
      window.jptClose();
      return;
    }

    const visible = label || message;
    addMessage(visible, 'u');
    history.push({ role: 'user', content: message });
    const pending = addMessage('Thinking', 's');
    pending.classList.add('jpt-ai-pending');
    busy = true;
    syncButton();
    input.value = '';

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: history.slice(0, -1).slice(-10)
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || typeof data.reply !== 'string') {
        const errors = {
          rate_limited: 'I’m receiving too many requests right now. Please try again in a little while.',
          not_configured: 'The AI service is not configured yet. Please try again later.',
          upstream_error: 'I couldn’t reach the AI service just now. Please try again.',
          empty_response: 'I didn’t receive a usable answer. Please try asking another way.'
        };
        throw new Error(errors[data.error] || 'Something went wrong. Please try again.');
      }
      pending.remove();
      addMessage(data.reply, 's');
      history.push({ role: 'assistant', content: data.reply });
      if (history.length > 10) history.splice(0, history.length - 10);
    } catch (error) {
      pending.remove();
      addMessage(error.message || 'I couldn’t answer just now. Please try again.', 's');
      history.pop();
    } finally {
      busy = false;
      syncButton();
      input.focus();
    }
  }

  function intercept(event) {
    const target = event.target;
    if (!target || !target.closest) return false;
    const button = target.closest('.jpt-send, .jpt-cmd, .jpt-mi');
    if (!button || !root.contains(button)) return false;
    if (button.classList.contains('jpt-clr')) return false;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (button.classList.contains('jpt-send')) {
      ask(input.value);
      return true;
    }
    const key = button.dataset.q;
    const query = TOPICS[key] || key || button.dataset.label || button.textContent.trim();
    ask(query, button.dataset.label || (TOPICS[key] ? button.textContent.trim() : ''));
    return true;
  }

  document.addEventListener('click', event => {
    const target = event.target;
    if (target && target.closest && target.closest('.jpt-clr')) {
      history.length = 0;
      return;
    }
    intercept(event);
  }, true);

  document.addEventListener('keydown', event => {
    if (event.target !== input || event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    ask(input.value);
  }, true);

  document.addEventListener('submit', event => {
    const form = event.target;
    if (!form || !form.matches('form[data-ask]')) return;
    const field = form.querySelector('input');
    if (!field) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const question = field.value.trim();
    field.value = '';
    field.blur();
    if (window.jptOpen) window.jptOpen();
    if (question) ask(question);
  }, true);

  document.addEventListener('input', event => {
    if (event.target === input) syncButton();
  });
  syncButton();
})();
