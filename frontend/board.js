const editor = document.querySelector('#editor');
const title = document.querySelector('#title');
const body = document.querySelector('#body');
const save = document.querySelector('#save');
const cancel = document.querySelector('#cancel');
const status = document.querySelector('#status');
const posts = document.querySelector('#posts');
let editingId = null;

async function request(path = '', options) {
  const response = await fetch('/api/posts' + path, options);
  if (!response.ok) throw new Error('요청 실패 (HTTP ' + response.status + ')');
  return response;
}

function resetEditor() {
  editingId = null;
  editor.reset();
  document.querySelector('#editor-title').textContent = '새 게시글';
  save.textContent = '작성';
  cancel.hidden = true;
}

function action(label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

async function refresh() {
  const items = await (await request()).json();
  posts.replaceChildren();
  if (items.length === 0) posts.textContent = '아직 게시글이 없습니다.';
  for (const post of items) {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    const content = document.createElement('p');
    heading.textContent = post.title;
    content.textContent = post.body;
    article.append(heading, content, action('수정', () => {
      editingId = post.id;
      title.value = post.title;
      body.value = post.body;
      document.querySelector('#editor-title').textContent = '게시글 수정';
      save.textContent = '저장';
      cancel.hidden = false;
      title.focus();
    }), action('삭제', async (event) => {
      if (!confirm('이 게시글을 삭제할까요?')) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await request('/' + post.id, { method: 'DELETE' });
        if (editingId === post.id) resetEditor();
        status.textContent = '게시글을 삭제했습니다.';
        await refresh();
      } catch (error) {
        showError(error);
      } finally {
        button.disabled = false;
      }
    }));
    posts.append(article);
  }
}

function showError(error) {
  status.textContent = error.message;
}

cancel.addEventListener('click', resetEditor);
editor.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = editingId;
  save.disabled = true;
  try {
    await request(id === null ? '' : '/' + id, {
      method: id === null ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.value.trim(), body: body.value })
    });
    resetEditor();
    status.textContent = id === null ? '게시글을 작성했습니다.' : '게시글을 수정했습니다.';
    await refresh();
  } catch (error) {
    showError(error);
  } finally {
    save.disabled = false;
  }
});
refresh().catch(showError);