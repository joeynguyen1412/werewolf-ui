const INDENT = '    ';

export class SwiftWriter {
  #lines = [];
  #depth = 0;

  line(text = '') {
    this.#lines.push(text === '' ? '' : `${INDENT.repeat(this.#depth)}${text}`);
  }

  blank() {
    const last = this.#lines.at(-1);
    if (last !== undefined && last !== '' && !last.endsWith('{')) this.#lines.push('');
  }

  indent(body) {
    this.#depth += 1;
    body();
    this.#depth -= 1;
  }

  block(open, body, close = '}') {
    this.line(open);
    this.indent(body);
    this.line(close);
  }

  marker(kind, value) {
    this.line(`// werewolf:${kind}=${value}`);
  }

  toString() {
    const lines = [...this.#lines];
    while (lines.at(-1) === '') lines.pop();
    return `${lines.join('\n')}\n`;
  }
}

export function pascal(value) {
  return String(value).replace(/(^|-)([a-zA-Z0-9])/g, (_, __, character) => character.toUpperCase());
}

export function camel(value) {
  return pascal(value).replace(/^[A-Z]/, character => character.toLowerCase());
}
