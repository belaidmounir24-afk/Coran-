export interface DebouncedFunction<TArgs extends unknown[], TThis = unknown> {
  (this: TThis, ...args: TArgs): void;
  cancel: () => void;
}

export function debounce<TArgs extends unknown[], TThis = unknown>(
  func: (this: TThis, ...args: TArgs) => void,
  delayMs: number
): DebouncedFunction<TArgs, TThis> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const debounced = function (this: TThis, ...args: TArgs): void {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      timeoutId = undefined;
      func.apply(this, args);
    }, delayMs);
  };

  debounced.cancel = (): void => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}
