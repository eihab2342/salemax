import test from 'node:test';
import assert from 'node:assert/strict';
import { DraftHistory, hasPublishedChanges, moveSection, normalizePage, pageDocument, publicationState } from '../public/studio-state.mjs';

const sample = () => ({ title: 'Home', slug: 'home', locale: 'ar', version: 3, seo: null, sections: [
    { id: 7, type: 'hero', name: 'Hero', content: [], settings: [], is_visible: true },
    { id: 8, type: 'faq', name: 'FAQ', content: { items: [] }, settings: null, is_visible: false },
] });

test('empty PHP JSON arrays become editable objects without losing entered data', () => {
    const page = normalizePage(sample());
    page.sections[0].content.title = 'Edited';
    page.sections[0].settings.alignment = 'center';
    const output = JSON.parse(JSON.stringify(pageDocument(page)));
    assert.equal(output.sections[0].content.title, 'Edited');
    assert.equal(output.sections[0].settings.alignment, 'center');
});

test('document serialization drops server ids and reindexes section order', () => {
    const page = normalizePage(sample());
    page.sections[0]._open = true;
    moveSection(page.sections, 0, 1);
    const document = pageDocument(page);
    assert.equal(document.sections[0].type, 'faq');
    assert.equal(document.sections[0].position, 0);
    assert.equal(document.sections[1].position, 1);
    assert.equal('id' in document.sections[0], false);
    assert.equal('_open' in document.sections[1], false);
    assert.equal('version' in document, false);
});

test('history restores edits, tracks saved baseline and keeps independent snapshots', () => {
    const document = pageDocument(normalizePage(sample()));
    const history = new DraftHistory(document);
    document.sections[0].content.title = 'Version two';
    history.record(document);
    assert.equal(history.dirty, true);
    history.markSaved(document);
    assert.equal(history.dirty, false);
    const original = history.undo();
    assert.equal(original.sections[0].content.title, undefined);
    assert.equal(history.dirty, true);
    assert.equal(history.redo().sections[0].content.title, 'Version two');
    assert.equal(history.dirty, false);
    original.sections[0].name = 'Mutated reference';
    assert.equal(history.undo().sections[0].name, 'Hero');
});

test('an edit after undo discards the abandoned redo branch', () => {
    const history = new DraftHistory({ text: 'a' });
    history.record({ text: 'b' }); history.record({ text: 'c' }); history.undo();
    history.record({ text: 'd' });
    assert.equal(history.canRedo, false);
    assert.equal(history.undo().text, 'b');
});

test('duplicate states are ignored and history is bounded', () => {
    const history = new DraftHistory({ value: 0 }, 3);
    assert.equal(history.record({ value: 0 }), false);
    for (let value = 1; value < 10; value++) history.record({ value });
    assert.equal(history.entries.length, 3);
    assert.equal(history.undo().value, 8);
    assert.equal(history.undo().value, 7);
    assert.equal(history.canUndo, false);
});

test('invalid drag targets do not remove or reorder content', () => {
    const sections = ['a', 'b', 'c'];
    for (const [source, target] of [[null, 1], [0, -1], [0, 3], [10, 0], [1, 1]]) assert.equal(moveSection(sections, source, target), false);
    assert.deepEqual(sections, ['a', 'b', 'c']);
    assert.equal(moveSection(sections, 2, 0), true);
    assert.deepEqual(sections, ['c', 'a', 'b']);
});

test('draft, scheduled, live and changed publication states stay distinct', () => {
    const now = Date.parse('2026-10-26T12:00:00Z');
    assert.equal(publicationState({}, now).key, 'draft');
    assert.equal(publicationState({ published_at: '2026-10-27T12:00:00Z' }, now).key, 'scheduled');
    assert.equal(publicationState({ published_at: '2026-10-25T12:00:00Z' }, now).key, 'live');
    assert.equal(publicationState({ published_at: '2026-10-25T12:00:00Z', has_unpublished_changes: true }, now).key, 'changed');
});

test('published comparison ignores object key order and empty-array transport differences', () => {
    const page = normalizePage(sample());
    page.published_snapshot = { ...pageDocument(page), seo: null };
    page.published_snapshot.sections[0].settings = [];
    assert.equal(hasPublishedChanges(page), false);
    page.sections[0].content = { description: 'Description', title: 'Title' };
    assert.equal(hasPublishedChanges(page), true);
    page.published_snapshot.sections[0].content = { title: 'Title', description: 'Description' };
    assert.equal(hasPublishedChanges(page), false);
});
