import { XMLParser } from "fast-xml-parser";

/** A small ordered XML tree (mixed content preserved), namespace prefixes removed. */
export interface XNode {
  tag: string;
  attrs: Record<string, string>;
  children: Array<XNode | string>;
}

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "",
  removeNSPrefix: true,
  trimValues: false,
  parseTagValue: false,
  parseAttributeValue: false,
  processEntities: true,
  htmlEntities: true,
});

type Ordered = Array<Record<string, unknown>>;

function convert(list: Ordered): Array<XNode | string> {
  const out: Array<XNode | string> = [];
  for (const entry of list) {
    const attrs = (entry[":@"] as Record<string, string>) ?? {};
    for (const [key, value] of Object.entries(entry)) {
      if (key === ":@") continue;
      if (key === "#text") {
        out.push(String(value));
        continue;
      }
      if (key.startsWith("?") || key === "#comment") continue;
      out.push({ tag: key, attrs, children: convert((value as Ordered) ?? []) });
    }
  }
  return out;
}

export function parseXml(xml: string): XNode {
  const children = convert(parser.parse(xml) as Ordered);
  return { tag: "#document", attrs: {}, children };
}

export const isNode = (n: XNode | string): n is XNode => typeof n !== "string";

export function* walk(node: XNode): Generator<XNode> {
  yield node;
  for (const c of node.children) if (isNode(c)) yield* walk(c);
}

export function findAll(node: XNode, tag: string): XNode[] {
  return [...walk(node)].filter((n) => n.tag === tag);
}

export function first(node: XNode, tag: string): XNode | undefined {
  for (const n of walk(node)) if (n !== node && n.tag === tag) return n;
  return undefined;
}

export function textContent(node: XNode | string): string {
  if (typeof node === "string") return node;
  return node.children.map(textContent).join("");
}
