/** Minimal DOM parser indirection: browser DOMParser, or xmldom injected in Node/tests. */
export interface XmlParser {
  parseFromString(text: string, mime: string): unknown;
}
let parser: XmlParser | null = null;
export function setDomParser(p: XmlParser): void {
  parser = p;
}
export function parseXml(text: string): Document {
  let p = parser;
  if (!p) {
    const D = (globalThis as { DOMParser?: new () => XmlParser }).DOMParser;
    if (!D) throw new Error('no DOMParser');
    p = new D();
  }
  const doc = p.parseFromString(text, 'text/xml') as Document;
  const bad = doc.getElementsByTagName('parsererror');
  if (bad.length) throw new Error(`XML parse error: ${bad[0].textContent ?? ''}`);
  return doc;
}
