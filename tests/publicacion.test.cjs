const assert = require('node:assert/strict');
const { readFileSync, readdirSync, statSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const site = new URL('https://example.test/app/');

function localFile(reference, source) {
  const value = reference.trim();
  if (!value || value.startsWith('#')) return;
  const url = new URL(value, new URL(source, site));
  if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname)) return;
  const target = decodeURIComponent(url.pathname.slice(site.pathname.length)) || 'index.html';
  assert.ok(statSync(path.join(root, target), { throwIfNoEntry: false })?.isFile(),
    `${source} apunta a un archivo que falta: ${reference}`);
}

test('los enlaces internos y archivos de la app existen', () => {
  for (const file of readdirSync(root).filter(name => name.endsWith('.html'))) {
    const html = read(file).replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, match => match.startsWith('<!--') ? '' : match.slice(0, match.indexOf('>') + 1));
    for (const [, reference] of html.matchAll(/<(?:a|link|script|img|audio|video|source|iframe)\b[^>]*?\b(?:href|src|poster)\s*=\s*["']([^"']+)["']/gi)) {
      localFile(reference, file);
    }
  }
  for (const name of readdirSync(path.join(root, 'css')).filter(file => file.endsWith('.css'))) {
    const file = 'css/' + name;
    for (const [, reference] of read(file).matchAll(/url\(\s*["']?([^"'()]+)["']?\s*\)/gi)) localFile(reference, file);
  }
  const app = { window: {} };
  for (const file of ['js/alabanzas-data.js', 'js/biblioteca-data.js', 'js/revista-data.js', 'js/meditaciones-data.js']) {
    vm.runInNewContext(read(file), app);
  }
  for (const song of app.window.VOZ_ALABANZAS) {
    localFile(song.pdf, 'alabanzas.html');
    if (song.audio) localFile(song.audio, 'alabanzas.html');
  }
  for (const book of app.window.VOZ_BIBLIOTECA) localFile(book.file, 'biblioteca.html');
  for (const issue of app.window.VOZ_REVISTAS) {
    localFile(issue.portada, 'voz-juvenil.html');
    localFile(issue.pdf, 'voz-juvenil.html');
    for (let page = 1; page <= issue.paginas; page++) {
      localFile(app.window.VOZ_REVISTA_LECTURA.pagePath(issue, page), 'revista-leer.html');
    }
  }
  for (const item of app.window.VOZ_MEDITACIONES) {
    if (item.date != null) validDate(item.date, item.id);
    if (item.audio) localFile(item.audio, 'meditaciones.html');
  }
});

function validDate(date, title) {
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/, title);
  const parsed = new Date(date);
  assert.ok(Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date, `Fecha inválida: ${title} (${date})`);
}

function loadEntries(file, expression, { search = '', fixtures = '' } = {}) {
  class Element {
    children = [];
    value = '';
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    addEventListener() {}
    get childElementCount() { return this.children.length; }
  }
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    },
    createElement: () => new Element()
  };
  const source = [read('js/agenda-comunicados-data.js'), fixtures, read(file), expression].join('\n');
  return vm.runInNewContext(source, { document, TextEncoder, URLSearchParams, location: { search } });
}

test('la agenda y los avisos tienen fechas válidas', () => {
  const events = loadEntries('js/cronograma.js', 'events');
  const ids = new Set();
  for (const event of events) {
    validDate(event.fecha, event.titulo);
    assert.match(event.hora, /^(?:[01]\d|2[0-3]):[0-5]\d$/, event.titulo);
    if (event.mapUrl) assert.ok(['http:', 'https:'].includes(new URL(event.mapUrl).protocol), event.titulo);
    if (event.id != null) {
      assert.match(event.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, event.titulo);
      assert.ok(!ids.has(event.id), `ID de actividad duplicado: ${event.id}`);
      ids.add(event.id);
    }
  }
  for (const notice of loadEntries('js/comunicados.js', 'items')) {
    validDate(notice.fecha, notice.texto);
    if (notice.actividad != null) assert.ok(ids.has(notice.actividad), notice.texto);
    if (notice.hasta != null) {
      validDate(notice.hasta, notice.texto);
      assert.ok(notice.hasta >= notice.fecha, notice.texto);
    }
  }
});

test('un comunicado y su actividad se enlazan en ambos sentidos en el historial', () => {
  const options = {
    search: '?actividad=encuentro-prueba',
    fixtures: `
      actividadesArchivadas.push({ id: 'encuentro-prueba', fecha: '2000-01-10', hora: '19:00', titulo: 'Encuentro' });
      comunicadosArchivados.push({ actividad: 'encuentro-prueba', fecha: '2000-01-09', texto: 'Aviso del encuentro' });
      comunicados.push({ actividad: 'encuentro-prueba', fecha: '9999-01-01', texto: 'Aviso futuro' });
    `
  };
  const agenda = loadEntries('js/cronograma.js', `({
    cards: $('agenda-historial').children, open: $('historial').open,
    allHidden: $('agenda-completa').hidden
  })`, options);
  assert.equal(agenda.cards.length, 1);
  assert.equal(agenda.cards[0].children.at(-1).children[0].href, 'comunicados.html?actividad=encuentro-prueba');
  assert.equal(agenda.open, true);
  assert.equal(agenda.allHidden, false);

  const notices = loadEntries('js/comunicados.js', `({
    cards: $('comunicados-historial').children, current: $('chat').children.length, open: $('historial').open
  })`, options);
  assert.equal(notices.cards.length, 1);
  assert.equal(notices.cards[0].children.at(-1).href, 'cronograma.html?actividad=encuentro-prueba');
  assert.equal(notices.current, 0);
  assert.equal(notices.open, true);
});

test('el calendario conserva la hora argentina y los caracteres del encuentro', () => {
  const calendar = loadEntries('js/cronograma.js', 'eventCalendar');
  const file = calendar({
    fecha: '2026-12-04', hora: '22:30', titulo: 'Reunión; jóvenes',
    comentario: 'Primera línea\nSegunda línea', direccion: 'San Martín, 56', filial: 'Santa Fe'
  }, new Date('2026-11-24T14:00:00Z'));
  assert.ok(file.includes('DTSTART:20261205T013000Z\r\n'));
  assert.ok(file.includes('SUMMARY:Reunión\\; jóvenes'));
  assert.ok(file.includes('DESCRIPTION:Primera línea\\nSegunda línea'));
  assert.ok(file.includes('LOCATION:San Martín\\, 56 · Santa Fe'));
});
