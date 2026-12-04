import { describe, expect, it } from 'vitest'
import {
  bladeHalfWidth,
  createRandom,
  createSwordCloud,
  Kind,
  NODE_COUNT,
  NODE_LINKS,
  nodeLayout,
  SWORD_LENGTH,
} from './swordGeometry.ts'

const cloud = createSwordCloud(1)
const indices = Array.from({ length: cloud.count }, (_, index) => index)
const kindOf = (index: number) => cloud.kind[index]!
const swordAt = (index: number) => [cloud.sword[index * 3]!, cloud.sword[index * 3 + 1]!, cloud.sword[index * 3 + 2]!] as const
const localAt = (index: number) =>
  [cloud.nodeLocal[index * 3]!, cloud.nodeLocal[index * 3 + 1]!, cloud.nodeLocal[index * 3 + 2]!] as const
const threads = indices.filter((index) => kindOf(index) === Kind.thread)
const solid = indices.filter((index) => kindOf(index) !== Kind.thread)

describe('随机数', () => {
  it('同一个种子给出同一串数，都在 0 到 1 之间', () => {
    const a = createRandom(42)
    const b = createRandom(42)
    const values = Array.from({ length: 200 }, () => a())
    expect(values).toEqual(Array.from({ length: 200 }, () => b()))
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...values)).toBeLessThan(1)
    expect(new Set(values).size).toBeGreaterThan(190)
  })
})

describe('剑的点云', () => {
  it('每次生成的结果完全一样', () => {
    const again = createSwordCloud(1)
    expect(again.count).toBe(cloud.count)
    expect(again.sword).toEqual(cloud.sword)
    expect(again.nodeLocal).toEqual(cloud.nodeLocal)
    expect(again.order).toEqual(cloud.order)
  })

  it('密度为 1 时约三万个点，各个数组的长度对得上', () => {
    expect(cloud.count).toBeGreaterThan(26000)
    expect(cloud.count).toBeLessThan(38000)
    expect(cloud.sword).toHaveLength(cloud.count * 3)
    expect(cloud.nodeLocal).toHaveLength(cloud.count * 3)
    expect(cloud.rand).toHaveLength(cloud.count * 4)
    for (const array of [cloud.node, cloud.order, cloud.kind]) expect(array).toHaveLength(cloud.count)
  })

  it('密度调低，点数按比例减少（手机上用）', () => {
    const light = createSwordCloud(0.55)
    expect(light.count / cloud.count).toBeGreaterThan(0.5)
    expect(light.count / cloud.count).toBeLessThan(0.6)
  })

  it('没有坏数据：每个数都是有限的，类型都在定义之内', () => {
    for (const array of [cloud.sword, cloud.nodeLocal, cloud.node, cloud.order, cloud.kind, cloud.rand]) {
      expect(array.every((value) => Number.isFinite(value))).toBe(true)
    }
    const kinds = new Set<number>(Object.values(Kind))
    expect(indices.every((index) => kinds.has(kindOf(index)))).toBe(true)
  })

  it('剑身在柄顶和剑尖之间，左右不超出护手', () => {
    for (const index of solid) {
      const [x, y, z] = swordAt(index)
      expect(y).toBeLessThanOrEqual(1e-6)
      expect(y).toBeGreaterThanOrEqual(-SWORD_LENGTH - 1e-6)
      expect(Math.abs(x)).toBeLessThanOrEqual(0.28)
      expect(Math.abs(z)).toBeLessThanOrEqual(0.07)
    }
    const lowest = Math.min(...solid.map((index) => swordAt(index)[1]))
    expect(lowest).toBeLessThan(-SWORD_LENGTH * 0.985)
  })

  it('悬线是一条竖直的线，位置用 0 到 1 的比例表示', () => {
    expect(threads.length).toBeGreaterThan(500)
    for (const index of threads) {
      const [x, y, z] = swordAt(index)
      expect(x).toBe(0)
      expect(z).toBe(0)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(1)
    }
  })

  it('光晕的点只有几百个（每个点要填很多像素）', () => {
    const halos = indices.filter((index) => kindOf(index) === Kind.halo)
    expect(halos.length).toBeGreaterThan(200)
    expect(halos.length).toBeLessThan(600)
  })

  it('剑身的宽度从根部到剑尖只减不增，剑尖收成一个点', () => {
    const widths = Array.from({ length: 101 }, (_, step) => bladeHalfWidth(step / 100))
    expect(widths[0]).toBeGreaterThan(0.05)
    expect(widths[100]).toBe(0)
    for (let step = 1; step < widths.length; step++) expect(widths[step]!).toBeLessThanOrEqual(widths[step - 1]!)
  })
})

describe('拆成小模型', () => {
  it(`每个点都有去处，剑身被平均分给 ${NODE_COUNT} 个小模型`, () => {
    const counts = new Array<number>(NODE_COUNT).fill(0)
    for (const index of solid) {
      const node = cloud.node[index]!
      expect(Number.isInteger(node) && node >= 0 && node < NODE_COUNT).toBe(true)
      counts[node]! += 1
    }
    const share = solid.length / NODE_COUNT
    for (const count of counts) expect(Math.abs(count - share)).toBeLessThanOrEqual(NODE_COUNT)
  })

  it('越靠下的一段，去往越靠下的小模型；悬线跟着最上面一个', () => {
    const sum = new Array<number>(NODE_COUNT).fill(0)
    const size = new Array<number>(NODE_COUNT).fill(0)
    for (const index of solid) {
      sum[cloud.node[index]!]! += swordAt(index)[1]
      size[cloud.node[index]!]! += 1
    }
    const mean = sum.map((total, node) => total / size[node]!)
    for (let node = 1; node < NODE_COUNT; node++) expect(mean[node]!).toBeGreaterThan(mean[node - 1]!)
    expect(threads.every((index) => cloud.node[index] === NODE_COUNT - 1)).toBe(true)
  })

  it('拆解从剑尖开始，悬线最后', () => {
    for (const index of indices) {
      expect(cloud.order[index]!).toBeGreaterThanOrEqual(0)
      expect(cloud.order[index]!).toBeLessThanOrEqual(1)
    }
    const tip = solid.reduce((lowest, index) => (swordAt(index)[1] < swordAt(lowest)[1] ? index : lowest), solid[0]!)
    expect(cloud.order[tip]!).toBeLessThan(0.01)
    const lastSolid = Math.max(...solid.map((index) => cloud.order[index]!))
    const firstThread = Math.min(...threads.map((index) => cloud.order[index]!))
    expect(firstThread).toBeGreaterThanOrEqual(lastSolid - 1e-6)
    expect(Math.max(...threads.map((index) => cloud.order[index]!))).toBeGreaterThan(0.99)
  })

  it('在小模型里的位置都落在晶体的范围内', () => {
    for (const index of indices) {
      const [x, y, z] = localAt(index)
      if (kindOf(index) === Kind.halo) {
        expect(Math.abs(x)).toBeLessThanOrEqual(0.75)
        expect(Math.abs(y)).toBeLessThanOrEqual(1.05)
        expect(Math.abs(z)).toBeLessThanOrEqual(0.75)
      } else {
        // 八面体：|x| + |z| ≤ 1 − |y| / 1.4
        expect(Math.abs(x) + Math.abs(z)).toBeLessThanOrEqual(1 - Math.abs(y) / 1.4 + 1e-5)
      }
    }
  })

  it('线上的点均匀铺在晶体的十二条棱上，没有哪一段是空的', () => {
    const lines = indices.filter(
      (index) => cloud.node[index] === 0 && (kindOf(index) === Kind.edge || kindOf(index) === Kind.ridge),
    )
    // 上半部分的四条斜棱：按高度分成十段，每段都应该有点。
    const upper = lines.filter((index) => localAt(index)[1] > 0.02)
    const bins = new Array<number>(10).fill(0)
    for (const index of upper) bins[Math.min(9, Math.floor((localAt(index)[1] / 1.4) * 10))]! += 1
    expect(Math.min(...bins)).toBeGreaterThan(0)
    expect(Math.max(...bins) / Math.min(...bins)).toBeLessThan(2.5)
  })
})

describe('小模型的位置与连线', () => {
  const layout = nodeLayout()

  it(`有 ${NODE_COUNT} 个位置，都在可用区域内，从下往上排`, () => {
    expect(layout).toHaveLength(NODE_COUNT)
    for (const [x, y] of layout) {
      expect(Math.abs(x)).toBeLessThanOrEqual(1)
      expect(Math.abs(y)).toBeLessThanOrEqual(1)
    }
    for (let node = 1; node < NODE_COUNT; node++) expect(layout[node]![1]).toBeGreaterThan(layout[node - 1]![1])
  })

  it('任意两个小模型都不会挤在一起', () => {
    for (let a = 0; a < NODE_COUNT; a++) {
      for (let b = a + 1; b < NODE_COUNT; b++) {
        const distance = Math.hypot(layout[a]![0] - layout[b]![0], layout[a]![1] - layout[b]![1])
        expect(distance, `${a} 与 ${b}`).toBeGreaterThan(0.45)
      }
    }
  })

  it('连线没有重复、不连自己，整张网是连通的，每个小模型至少连着两个', () => {
    const seen = new Set<string>()
    const degree = new Array<number>(NODE_COUNT).fill(0)
    for (const [a, b] of NODE_LINKS) {
      expect(a).not.toBe(b)
      for (const node of [a, b]) expect(Number.isInteger(node) && node >= 0 && node < NODE_COUNT).toBe(true)
      const key = [Math.min(a, b), Math.max(a, b)].join('-')
      expect(seen.has(key)).toBe(false)
      seen.add(key)
      degree[a]! += 1
      degree[b]! += 1
    }
    expect(Math.min(...degree)).toBeGreaterThanOrEqual(2)

    const reached = new Set([0])
    for (let round = 0; round < NODE_COUNT; round++) {
      for (const [a, b] of NODE_LINKS) {
        if (reached.has(a)) reached.add(b)
        if (reached.has(b)) reached.add(a)
      }
    }
    expect(reached.size).toBe(NODE_COUNT)
  })
})
