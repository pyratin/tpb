type BuildTuple<
  T,
  N extends number,
  Acc extends T[] = []
> = Acc['length'] extends N ? Acc : BuildTuple<T, N, [...Acc, T]>;

/** Fixed-length tuple of `N` elements of type `T`. */
export type Tuple<T, N extends number> = N extends N
  ? number extends N
    ? T[]
    : BuildTuple<T, N>
  : never;
