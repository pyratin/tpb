import { create } from 'zustand';
import { combine, subscribeWithSelector, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { current, produce } from 'immer';
import _ from 'lodash';
import random from 'random';
import { Assets } from 'pixi.js';

import blindTypeDefinitionCollection from '#/definition/blindType.json';
import bossBlindTypeDefinitionCollection from '#/definition/bossBlindType.json';
import bundleDefinition from '#/definition/bundle.json';
import handTypeDefinitionCollection from '#/definition/handType.json';

/** @typedef {(state: object) => object} setType */

const localStorageKey = process.env.npm_package_name;

const rankLength = 13;

const suitLength = 4;

const localStorageItemGet = (/** @type {string} */ key) => {
  return JSON.parse(localStorage.getItem(localStorageKey))?.state[key];
};

const cardGet = (
  /** @type {number} */ suitIndex,
  /** @type {number} */ _rankIndex,
  /** @type {number} */ packIndex = _rankIndex + suitIndex * rankLength
) => {
  const suitIndexCollection = [suitIndex];

  const suit = ['heart', 'club', 'diamond', 'spade'][suitIndexCollection[0]];

  const rankIndex = _.isFinite(_rankIndex) ? _rankIndex + 1 : _rankIndex;

  const rankIndexCollection = [
    rankIndex,
    ...(_rankIndex === rankLength - 1 ? [0] : [])
  ];

  const [rank, faceFlag, chip] = (() => {
    const rankIndexFaceCardMinimum = 10;

    switch (true) {
      case rankIndex < rankIndexFaceCardMinimum:
        return (() => {
          const rank = rankIndex + 1;

          return [rank, false, rank];
        })();

      case rankIndex < 13:
        return [
          ['jack', 'queen', 'king'][rankIndex - rankIndexFaceCardMinimum],
          true,
          rankIndexFaceCardMinimum
        ];

      case rankIndex === 13:
        return ['Ace', false, rankIndexFaceCardMinimum + 1];

      default:
        return [undefined, false, 0];
    }
  })();

  return {
    id: packIndex,
    packIndex,
    rankIndex,
    rankIndexCollection,
    rank,
    faceFlag,
    chip,
    suitIndex,
    suitIndexCollection,
    suit,
    enhancementType: undefined,
    editionType: undefined,
    sealType: undefined,
    faceDownFlag: false,
    activeFlag: false,
    scoringFlag: false,
    entryFlag: false,
    discardFlag: false,
    playedFlag: false,
    _rankIndex: rankIndex,
    _suitIndex: suitIndex
  };
};

const pack = Array.from({ length: suitLength }).flatMap((_, suitIndex) =>
  Array.from({ length: rankLength }).map((_, rankIndex) =>
    cardGet(suitIndex, rankIndex)
  )
);

const seedGet = () => {
  const collection = [
    ...Array.from({ length: 10 }).map((_, index) => index),
    ...Array.from({ length: 26 }).map((_, index) =>
      String.fromCharCode(65 + index)
    )
  ];

  return Array.from({ length: 8 }).reduce(
    (memo) =>
      `${memo}${collection[Math.floor(Math.random() * collection.length)]}`,
    ''
  );
};

const displayDimensionGet = () => {
  const { innerWidth, innerHeight } = window;

  return { width: innerWidth, height: innerHeight };
};

const displayDefinitionGet = () => {
  return {
    widthMaximum: 707,
    dimension: displayDimensionGet()
  };
};

const collectionSuffledGet = (
  /** @type {object} */ collection,
  /** @type {string} */ seed
) => {
  return random.clone(seed).shuffle(collection);
};

const handSortedGet = (
  /** @type {number} */ handSortTypeIndex,
  /** @type {ReturnType<typeof cardGet>[]} */ hand
) => {
  const keyCollection = ['rankIndexCollection', 'suitIndexCollection'];

  const [partition, _partition] = _.partition(
    hand,
    ({ suitIndex, rankIndex }) => _.isFinite(suitIndex) && _.isFinite(rankIndex)
  );

  return [
    ...partition.sort((a, b) => {
      const fn = (/** @type {ReturnType<typeof cardGet>} */ object) => {
        return object[keyCollection[handSortTypeIndex]][0];
      };

      const _fn = (/** @type {ReturnType<typeof cardGet>} */ object) =>
        object[keyCollection[1 - handSortTypeIndex]][0];

      const _collection = [a, b];

      const collection = !handSortTypeIndex
        ? _collection
        : [..._collection].reverse();

      return (
        fn(collection[1]) - fn(collection[0]) ||
        _fn(collection[0]) - _fn(collection[1])
      );
    }),
    ..._partition
  ];
};

const roundInitializedGet = (
  /** @type {number} */ anteIndex,
  /** @type {number} */ handSize,
  /** @type {number} */ handSortTypeIndex,
  /** @type {ReturnType<typeof cardGet>[]} */ pack,
  /** @type {string} */ seed,
  /** @type {number} */ index = 0
) => {
  const _deck = collectionSuffledGet(
    pack,
    `roundInitializedGet-${anteIndex}-${index}-${seed}`
  ).map((card, deckIndex) => ({ ...card, deckIndex }));

  const hand = handSortedGet(handSortTypeIndex, _deck.slice(0, handSize));

  const deck = _deck.slice(handSize);

  return {
    index,
    handPlayedCount: 0,
    discardCount: 0,
    deck,
    hand,
    handPlayed: undefined,
    muck: undefined,
    handTypeIndex: undefined
  };
};

const bossBlindTypeIndexGet = (
  /** @type {number} */ anteIndex,
  /** @type {number[]} */ bossBlindTypeIndexCollection,
  /** @type {string} */ seed
) => {
  const anteWin = 7;

  const _showdownFlag = anteIndex % (anteWin + 1) === anteWin;

  const collection = bossBlindTypeDefinitionCollection.reduce(
    (memo, { showdownFlag, anteMinimum }, index) => {
      const eligibleFlag = _showdownFlag
        ? showdownFlag
        : !showdownFlag && anteMinimum - 1 <= anteIndex;

      return eligibleFlag ? [...memo, index] : memo;
    },
    /** @type {number[]} */ ([])
  );

  const countMap = _.countBy(bossBlindTypeIndexCollection);

  const minCount = _.min(collection.map((index) => countMap[index] ?? 0));

  return random
    .clone(`bossBlindTypeIndexGet-${anteIndex}-${seed}`)
    .choice(collection.filter((index) => (countMap[index] ?? 0) === minCount));
};

const roundHandSizeGet = (
  /** @type {number} */ handSize,
  /** @type {number} */ roundIndex,
  /** @type {number} */ bossBlindTypeIndex
) => {
  const bossBlindFlag = roundIndex === blindTypeDefinitionCollection.length - 1;

  switch (true) {
    case bossBlindFlag && bossBlindTypeIndex === 12:
      return Math.max(1, handSize - 1);

    default:
      return handSize;
  }
};

const anteInitializedGet = (
  /** @type {number} */ handSize,
  /** @type {number} */ handSortTypeIndex,
  /** @type {ReturnType<typeof cardGet>[]} */ pack,
  /** @type {string} */ seed,
  /** @type {number} */ index = 0,
  /** @type {number[]} */ bossBlindTypeIndexCollection = []
) => {
  const bossBlindTypeIndex = bossBlindTypeIndexGet(
    index,
    bossBlindTypeIndexCollection,
    seed
  );

  const roundIndex = 0;

  return {
    index,
    bossBlindTypeIndex,
    round: roundInitializedGet(
      index,
      roundHandSizeGet(handSize, roundIndex, bossBlindTypeIndex),
      handSortTypeIndex,
      pack,
      seed,
      roundIndex
    )
  };
};

const bundleInitializedGet = async () => {
  Assets.init({
    manifest: {
      bundles: Object.entries(bundleDefinition).map(([name, value]) => ({
        name,
        assets: value.map(({ alias, src, extension, ...rest }) => ({
          ...rest,
          alias,
          src: `/asset/${src}/${alias}.${extension}`
        }))
      }))
    }
  });

  const entryCollection = await Promise.all(
    Object.entries(bundleDefinition).map(async ([name, value]) => {
      const bundle = await Assets.loadBundle(name);

      return value.map(({ alias, extension }) => [
        alias,
        (() => {
          const asset = bundle[alias];

          switch (extension) {
            case 'json':
              return asset.textures;

            default:
              return asset;
          }
        })()
      ]);
    })
  );

  return Object.fromEntries(entryCollection.flat());
};

const stateInitializedGet = async (/** @type {string} */ seed) => {
  const handSize = 5;

  const handSortTypeIndex = 0;

  const ante = anteInitializedGet(handSize, handSortTypeIndex, pack, seed);

  return {
    displayDefinition: displayDefinitionGet(),
    bundle: await bundleInitializedGet(),
    seed,
    roundCountMaximum: 8 * blindTypeDefinitionCollection.length,
    handPlayedCountMaximum: 4,
    discardCardCountMaximum: 3,
    discardCountMaximum: 4,
    cash: 4,
    handSize,
    handSortTypeIndex,
    pack,
    handTypeStatusCollection: handTypeDefinitionCollection.map(({ id }) => ({
      id,
      level: 1,
      count: 0
    })),
    ante,
    wonFlag: false,
    shopFlag: false,
    redirect: undefined,
    bossBlindTypeIndexCollection: [ante.bossBlindTypeIndex]
  };
};

const onWindowResizeHandle = (/** @type {setType} */ set) =>
  set(
    /** @type {setType} */
    (state) => {
      const { displayDefinition, ...rest } =
        /** @type {Awaited<ReturnType<typeof stateInitializedGet>>} */ (
          current(state)
        );

      return /** @type {Awaited<ReturnType<typeof stateInitializedGet>>} */ ({
        ...rest,
        displayDefinition: produce((displayDefinition) => {
          const rest = /** @type {ReturnType<typeof displayDefinitionGet>} */ (
            current(displayDefinition)
          );

          return /** @type {ReturnType<typeof displayDefinitionGet>} */ ({
            ...rest,
            dimension: displayDimensionGet()
          });
        })(displayDefinition)
      });
    }
  );

const useStore = create(
  persist(
    subscribeWithSelector(
      immer(
        combine(
          await stateInitializedGet(localStorageItemGet('seed') || seedGet()),
          (set) => ({
            onWindowResizeHandle: () => onWindowResizeHandle(set)
          })
        )
      )
    ),
    {
      name: localStorageKey,
      partialize: ({ displayDefinition, bundle, ...rest }) => rest
    }
  )
);

const _onWindowResizeHandle = () => {
  const { getState } = useStore;

  const { onWindowResizeHandle } = getState();

  onWindowResizeHandle();
};

useStore.subscribe(() => {}, _onWindowResizeHandle, { fireImmediately: true });

window.removeEventListener('resize', _onWindowResizeHandle);

window.addEventListener('resize', _onWindowResizeHandle);

export default useStore;
