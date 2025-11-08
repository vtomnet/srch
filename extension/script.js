const BASE_URL = 'http://localhost:7777';
const textarea = document.getElementById('promptTextarea');

async function loadContent() {
  try {
    const response = await fetch(`${BASE_URL}/instructions`);
    if (!response.ok) {
      throw new Error('Failed to load');
    }
    const data = await response.json();
    if (data.content !== undefined && textarea.value !== data.content) {
      textarea.value = data.content;
    }
  } catch (error) {
    console.error('Error loading content:', error);
  }
}

async function saveContent() {
  const trimmed = textarea.value.trim();
  if (textarea.value !== trimmed) {
    textarea.value = trimmed;
  }
  try {
    const response = await fetch(`${BASE_URL}/instructions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: textarea.value })
    });
    if (!response.ok) {
      console.error('Failed to save:', response.statusText);
    }
  } catch (error) {
    console.error('Error saving content:', error);
  }
}

loadContent();

textarea.addEventListener('change', saveContent);

window.addEventListener('focus', loadContent);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    loadContent();
  } else {
    textarea.blur();
  }
});

window.addEventListener('blur', () => {
  textarea.blur();
});
