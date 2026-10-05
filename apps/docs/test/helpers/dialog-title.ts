import ts from "typescript"

const tagName = (node: ts.JsxOpeningLikeElement) => node.tagName.getText()

/** How many <DialogContent> elements in this TSX source have no <DialogTitle> inside them. Strings and comments are ignored. */
export function dialogContentsWithoutTitle(code: string, fileName = "inline.tsx"): number {
  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let missing = 0

  const hasTitle = (node: ts.Node): boolean => {
    let found = false
    const visit = (n: ts.Node) => {
      if (found) return
      if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && tagName(n) === "DialogTitle") found = true
      else ts.forEachChild(n, visit)
    }
    ts.forEachChild(node, visit)
    return found
  }

  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node) && tagName(node.openingElement) === "DialogContent" && !hasTitle(node)) missing++
    if (ts.isJsxSelfClosingElement(node) && tagName(node) === "DialogContent") missing++
    ts.forEachChild(node, visit)
  }
  visit(source)
  return missing
}
