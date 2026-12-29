import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createUpdates, isEmbedded, offersFullScreen, saveForOffline } from '../site/device.js';

test('only #incorporato says that the game is inside another page', () => {
  assert.deepEqual(['#incorporato', '', '#console', '#incorporato2', 'incorporato'].map(isEmbedded), [true, false, false, false, false]);
});

test('the full-screen button is offered only when it can do something', () => {
  const allowed = { enabled: true, embedded: false, installed: false, full: null };
  assert.equal(offersFullScreen(allowed), true);
  for (const change of [{ enabled: false }, { enabled: undefined }, { embedded: true }, { installed: true }, { full: {} }]) {
    assert.equal(offersFullScreen({ ...allowed, ...change }), false, JSON.stringify(change));
  }
});

function registrationsAt(change) {
  const registered = [];
  const serviceWorker = {
    register(file) {
      registered.push(file);
      return Promise.reject(new Error('refused'));
    },
  };
  saveForOffline({ embedded: false, protocol: 'https:', hostname: 'lab.example', search: '', serviceWorker, ...change });
  return registered;
}

test('the offline copy is registered on the public page, and a refusal is ignored', async () => {
  assert.deepEqual(registrationsAt({}), ['sw.js']);
  await new Promise((resolve) => setImmediate(resolve));
});

test('the offline copy is not registered inside another page, from a local file or without service workers', () => {
  assert.deepEqual(registrationsAt({ embedded: true }), []);
  assert.deepEqual(registrationsAt({ protocol: 'file:', hostname: '' }), []);
  assert.deepEqual(registrationsAt({ serviceWorker: undefined }), []);
});

test('the local server registers the offline copy only when the address asks for it', () => {
  for (const hostname of ['localhost', '127.0.0.1']) {
    const local = { protocol: 'http:', hostname };
    assert.deepEqual(registrationsAt(local), [], hostname);
    assert.deepEqual(registrationsAt({ ...local, search: '?frame=offline' }), [], hostname);
    assert.deepEqual(registrationsAt({ ...local, search: '?offline' }), ['sw.js'], hostname);
  }
});

function openPage({ controller = null, getRegistration = async () => undefined } = {}) {
  const done = [];
  const page = { done, isFree: true };
  const serviceWorker = { controller, getRegistration, addEventListener: (type, listener) => (page[type] = listener) };
  page.updates = createUpdates({ serviceWorker, isFree: () => page.isFree, flush: () => done.push('flush'), reload: () => done.push('reload') });
  return page;
}

test('the first installation does not reload the page, the version after it does', () => {
  const page = openPage();
  page.controllerchange();
  page.updates.apply();
  assert.deepEqual(page.done, []);
  page.controllerchange();
  assert.deepEqual(page.done, ['flush', 'reload']);
});

test('a new version saves and then reloads a free page, only once', () => {
  const page = openPage({ controller: {} });
  page.updates.apply();
  assert.deepEqual(page.done, []);
  page.controllerchange();
  page.controllerchange();
  page.updates.apply();
  assert.deepEqual(page.done, ['flush', 'reload']);
});

test('a new version waits until the page is free', () => {
  const page = openPage({ controller: {} });
  page.isFree = false;
  page.controllerchange();
  page.updates.apply();
  assert.deepEqual(page.done, []);
  page.isFree = true;
  assert.deepEqual(page.done, []);
  page.updates.apply();
  assert.deepEqual(page.done, ['flush', 'reload']);
});

test('looking for a new version asks the registration, and any refusal is ignored', async () => {
  let asked = 0;
  const registration = {
    async update() {
      asked += 1;
      throw new TypeError('offline');
    },
  };
  await openPage({ getRegistration: async () => registration }).updates.look();
  assert.equal(asked, 1);
  await openPage({ getRegistration: () => Promise.reject(new Error('blocked')) }).updates.look();
  await openPage().updates.look();
});

test('a browser without service workers never looks and never reloads', async () => {
  const fail = () => assert.fail('nothing to update');
  const updates = createUpdates({ serviceWorker: undefined, isFree: () => true, flush: fail, reload: fail });
  updates.apply();
  await updates.look();
});
