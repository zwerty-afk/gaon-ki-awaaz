class FieldAudio extends AudioWorkletProcessor {
  buffer = new Float32Array(4096);
  position = 0;

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    for (const sample of input) {
      this.buffer[this.position++] = sample;
      if (this.position === this.buffer.length) {
        this.port.postMessage(this.buffer, [this.buffer.buffer]);
        this.buffer = new Float32Array(4096);
        this.position = 0;
      }
    }
    return true;
  }
}

registerProcessor('field-audio', FieldAudio);
