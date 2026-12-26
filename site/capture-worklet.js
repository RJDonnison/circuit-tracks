class PerformanceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.remaining = sampleRate * 120;
    this.length = 0;
    this.done = false;
    this.allocate();
    this.port.onmessage = () => this.finish();
  }

  allocate() {
    this.left = new Float32Array(4096);
    this.right = new Float32Array(4096);
  }

  send() {
    if (!this.length) return;
    const { left, right, length } = this;
    this.port.postMessage({ left, right, length }, [left.buffer, right.buffer]);
    this.length = 0;
  }

  finish() {
    if (this.done) return;
    this.send();
    this.done = true;
    this.port.postMessage({ done: true, limit: this.remaining === 0 });
  }

  process(inputs) {
    if (this.done) return false;
    const [left, right = left] = inputs[0];
    if (!left) return true;
    for (let frame = 0; frame < left.length && this.remaining > 0; frame++) {
      this.left[this.length] = left[frame];
      this.right[this.length] = right[frame];
      this.length++;
      this.remaining--;
      if (this.length === this.left.length) {
        this.send();
        this.allocate();
      }
    }
    if (!this.remaining) this.finish();
    return !this.done;
  }
}

registerProcessor("groove-performance-capture", PerformanceCapture);
