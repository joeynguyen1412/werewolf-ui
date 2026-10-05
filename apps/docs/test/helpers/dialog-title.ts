import ts from "typescript"

const tagName = (node: ts.JsxOpeningLikeElement) => node.tagName.getText()

/** How many <content> elements in this TSX source lack a <required> element inside them. Strings and comments are ignored. */
export function contentsWithout(code: string, content: string, required: string, fileName = "inline.tsx"): number {
  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let missing = 0

  const has = (node: ts.Node): boolean => {
    let found = false
    const visit = (n: ts.Node) => {
      if (found) return
      if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && tagName(n) === required) found = true
      else ts.forEachChild(n, visit)
    }
    ts.forEachChild(node, visit)
    return found
  }

  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node) && tagName(node.openingElement) === content && !has(node)) missing++
    if (ts.isJsxSelfClosingElement(node) && tagName(node) === content) missing++
    ts.forEachChild(node, visit)
  }
  visit(source)
  return missing
}

/** How many <DialogContent> elements in this TSX source have no <DialogTitle> inside them. Strings and comments are ignored. */
export const dialogContentsWithoutTitle = (code: string, fileName = "inline.tsx") =>
  contentsWithout(code, "DialogContent", "DialogTitle", fileName)
