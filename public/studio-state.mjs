const adminT = globalThis.adminT || (value => value);
// Pure editor state: no DOM, network, local storage or credentials.
export function normalizePage(page) {
    page.seo = page.seo && !Array.isArray(page.seo) ? page.seo : {};
    page.sections ||= [];
    page.sections.forEach(section => {
        section.content = section.content && !Array.isArray(section.content) ? section.content : {};
        section.settings = section.settings && !Array.isArray(section.settings) ? section.settings : {};
    });
    return page;
}

export function pageDocument(page) {
    return {
        title: page.title, slug: page.slug, locale: page.locale, seo: page.seo || {},
        sections: page.sections.map((section, position) => ({
            type: section.type, name: section.name, position, is_visible: Boolean(section.is_visible),
            content: section.content, settings: section.settings || {},
        })),
    };
}

export class DraftHistory {
    constructor(document, capacity = 50) {
        this.capacity = capacity;
        this.entries = [JSON.stringify(document)];
        this.index = 0;
        this.saved = this.entries[0];
    }

    get canUndo() { return this.index > 0; }
    get canRedo() { return this.index < this.entries.length - 1; }
    get dirty() { return this.entries[this.index] !== this.saved; }

    record(document) {
        const serialized = JSON.stringify(document);
        if (serialized === this.entries[this.index]) return false;
        this.entries.splice(this.index + 1);
        this.entries.push(serialized);
        if (this.entries.length > this.capacity) this.entries.shift();
        this.index = this.entries.length - 1;
        return true;
    }

    undo() { if (this.canUndo) this.index--; return JSON.parse(this.entries[this.index]); }
    redo() { if (this.canRedo) this.index++; return JSON.parse(this.entries[this.index]); }
    markSaved(document) { this.saved = JSON.stringify(document); }
}

export function moveSection(sections, source, destination) {
    if (!Number.isInteger(source) || !Number.isInteger(destination) || source < 0 || destination < 0 || source >= sections.length || destination >= sections.length) return false;
    if (source === destination) return false;
    sections.splice(destination, 0, sections.splice(source, 1)[0]);
    return true;
}

export function publicationState(page, now = Date.now()) {
    if (!page.published_at) return { key: 'draft', label: adminT('مسودة') };
    if (new Date(page.published_at).getTime() > now) return { key: 'scheduled', label: adminT('مجدولة') };
    return page.has_unpublished_changes ? { key: 'changed', label: adminT('تعديلات غير منشورة') } : { key: 'live', label: adminT('منشورة') };
}

export function hasPublishedChanges(page) {
    if (!page.published_snapshot) return true;
    const canonical = value => {
        if (Array.isArray(value)) return value.map(canonical);
        if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
        return value;
    };
    const published = normalizePage(structuredClone(page.published_snapshot));
    return JSON.stringify(canonical(pageDocument(normalizePage(structuredClone(page))))) !== JSON.stringify(canonical(pageDocument(published)));
}
