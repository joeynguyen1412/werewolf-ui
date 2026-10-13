import { Transform } from 'node:stream';

const MAX_MESSAGE_BYTES = 10 * 1024 * 1024;

/** Validate framing because the SDK silently discards malformed JSON lines. */
export function protocolInput() {
  let buffered = Buffer.alloc(0);
  const input = new Transform({ transform(chunk, encoding, callback) {
    try {
      buffered = Buffer.concat([buffered, chunk]);
      let newline;
      while ((newline = buffered.indexOf('\n')) !== -1) {
        if (newline > MAX_MESSAGE_BYTES) throw new Error('Protocol message exceeds the buffer limit.');
        const bytes = buffered.subarray(0, newline);
        const text = bytes.toString('utf8');
        if (!Buffer.from(text).equals(bytes)) throw new Error('Protocol input is not UTF-8.');
        JSON.parse(text);
        this.push(buffered.subarray(0, newline + 1));
        buffered = buffered.subarray(newline + 1);
      }
      if (buffered.length > MAX_MESSAGE_BYTES) throw new Error('Protocol message exceeds the buffer limit.');
      callback();
    } catch (error) { callback(error); }
  } });
  return { input, complete: () => buffered.length === 0 };
}
