const $ = id => document.getElementById(id);
let chapters = [], current, busy = false;
function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}
async function api(path, options = {}) {
  const response = await fetch('/api/chapters' + path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Error(typeof error.detail === 'string' ? error.detail : 'Request failed. Check the fields and retry.');
  }
  return response.json();
}
function post(data) { return {method:'POST', headers:{'X-Chapterdesk':'1'}, body:data}; }
async function task(action, message = '') {
  if (busy) return;
  busy = true;
  document.querySelector('main').inert = true;
  document.querySelector('aside').inert = true;
  $('status').textContent = message;
  try { await action(); $('status').textContent = ''; }
  catch (error) { $('status').textContent = error.message; }
  finally {
    busy = false;
    document.querySelector('main').inert = false;
    document.querySelector('aside').inert = false;
  }
}
function sidebar() {
  const nav = $('library');
  nav.replaceChildren();
  const filtered = chapters.filter(c => !$('filter').value || c.track === $('filter').value);
  const groups = new Map();
  for (const c of filtered) {
    const key = c.track + ' · ' + c.topic;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  for (const [group, entries] of groups) {
    nav.append(element('h3', group));
    for (const c of entries) {
      const button = element('button', c.title);
      button.append(element('small', c.ready + '/' + c.parts + ' segments ready'));
      button.onclick = () => task(() => openChapter(c.id));
      nav.append(button);
    }
  }
  if (!filtered.length) nav.append(element('p','No chapters here yet.'));
}
async function refresh() {
  const data = await api('');
  chapters = data.chapters;
  if (!$('track').options.length) for (const track of data.tracks) {
    $('track').add(new Option(track)); $('filter').add(new Option(track));
  }
  sidebar();
}
function showSegment() {
  const part = current.segments[Number($('segment').value)-1];
  $('source').textContent = part.material;
  $('prompt').value = part.prompt;
  $('answer').value = '';
  $('generator').hidden = !!part.guide;
  const lesson = $('lesson');
  lesson.replaceChildren();
  if (!part.guide) return;
  let body;
  for (const line of part.guide.split('\n')) {
    if (line.trim().startsWith('## ')) {
      const title = line.trim().slice(3);
      const container = title === 'Answers and reasoning' ? element('details','') : lesson;
      if (container !== lesson) { container.append(element('summary','Reveal answers and reasoning')); lesson.append(container); }
      else container.append(element('h2',title));
      body = element('div',''); body.className = 'body'; container.append(body);
    } else if (body) body.append(document.createTextNode(line + '\n'));
  }
}
async function openChapter(id, part = 1) {
  current = await api('/' + id);
  $('compose').hidden = true; $('reader').hidden = false;
  $('title').textContent = current.title; $('meta').textContent = current.track + ' · ' + current.topic;
  $('filename').textContent = current.source;
  $('download').href = '/api/chapters/' + id + '/export';
  $('segment').replaceChildren(...current.segments.map(s => new Option('Segment ' + s.n + (s.guide ? ' · ready' : ' · pending'), s.n)));
  $('generate-all').hidden = current.segments.length === 1 || current.segments.every(s => s.guide);
  $('segment').value = part; showSegment();
}
$('upload').onsubmit = event => {
  event.preventDefault();
  task(async () => {
    const form = new FormData($('upload'));
    if (!form.get('file').name) form.delete('file');
    const result = await api('',post(form));
    $('filter').value = ''; await refresh(); await openChapter(result.id); $('upload').reset();
  }, 'Reading your chapter…');
};
$('filter').onchange = sidebar;
$('segment').onchange = showSegment;
$('new').onclick = () => { $('reader').hidden = true; $('compose').hidden = false; $('status').textContent = ''; };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('prompt').value); $('status').textContent = 'Prompt copied.'; }
  catch { $('prompt').select(); $('status').textContent = 'Prompt selected. Use your keyboard to copy it.'; }
};
$('generate-all').onclick = () => task(async () => {
  const id = current.id;
  try {
    for (const part of current.segments.filter(s => !s.guide)) {
      $('status').textContent = 'Generating segment ' + part.n + ' of ' + current.segments.length + '…';
      const form = new FormData();
      form.set('mode', 'ollama');
      form.set('model', $('model').value);
      await api('/' + id + '/' + part.n, post(form));
    }
  } finally {
    await refresh();
    await openChapter(id);
  }
});
function submit(mode) {
  task(async () => {
    const n = $('segment').value, id = current.id;
    const form = new FormData();
    form.set('mode',mode); form.set('model',$('model').value); form.set('guide',$('answer').value);
    await api('/' + id + '/' + n,post(form));
    await refresh(); await openChapter(id,n);
  },mode === 'ollama' ? 'Generating this segment locally. This can take several minutes…' : 'Saving lesson…');
}
$('generate').onclick = () => submit('ollama');
$('save').onclick = () => submit('import');
task(refresh);
