import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { eraseLocalData, getEraser, setEraserForTesting, type EraseService } from '@/privacy/erase';

class FakeEraser implements EraseService {
  calls = 0;
  result: 'erased' | 'unavailable' | 'failed';

  constructor(result: 'erased' | 'unavailable' | 'failed') {
    this.result = result;
  }

  async erase(): Promise<'erased' | 'unavailable' | 'failed'> {
    this.calls += 1;
    return this.result;
  }
}

describe('eraseLocalData', () => {
  afterEach(() => {
    setEraserForTesting(null);
    jest.clearAllMocks();
  });

  it('returns cancelled without confirmation and never touches the eraser', async () => {
    const eraser = new FakeEraser('erased');
    setEraserForTesting(eraser);
    expect(await eraseLocalData(false)).toBe('cancelled');
    expect(eraser.calls).toBe(0);
  });

  it('returns the eraser result for each path after confirmation', async () => {
    for (const result of ['erased', 'unavailable', 'failed'] as const) {
      const eraser = new FakeEraser(result);
      setEraserForTesting(eraser);
      expect(await eraseLocalData(true)).toBe(result);
      expect(eraser.calls).toBe(1);
    }
  });

  it('default eraser clears storage and reports erased without a wire erase module', async () => {
    setEraserForTesting(null);
    expect(await eraseLocalData(true)).toBe('erased');
  });

  it('exposes the active eraser and a reset seam', () => {
    const eraser = new FakeEraser('erased');
    setEraserForTesting(eraser);
    expect(getEraser()).toBe(eraser);
    setEraserForTesting(null);
    expect(getEraser().erase()).toBeInstanceOf(Promise);
  });
});
