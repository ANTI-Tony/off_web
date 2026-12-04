/**
 * 首屏那把剑的点云，以及它拆开后要去的位置。
 *
 * 这里只生成数据，不碰 WebGL，所以可以直接做单元测试。
 *
 * 模型坐标：剑柄顶端在原点，剑身沿 -y 方向向下，剑尖在 y = -SWORD_LENGTH。
 * 悬线单独处理：y 取 0 到 1，表示从剑柄顶端到悬挂点的比例，实际长度在渲染时再乘。
 */

/** 剑从柄顶到剑尖的长度（模型单位）。 */
export const SWORD_LENGTH = 2

/** 拆开后聚成几个小模型。 */
export const NODE_COUNT = 6

/** 每个点的类型，决定亮度和大小。 */
export const Kind = {
  /** 面上的散点：暗 */
  face: 0,
  /** 轮廓线上的点：亮 */
  edge: 1,
  /** 悬线 */
  thread: 2,
  /** 光晕：很大、很淡 */
  halo: 3,
  /** 脊线、缠绕线：中等亮度 */
  ridge: 4,
} as const

export interface SwordCloud {
  count: number
  /** 剑上的位置（xyz）。悬线的点 x、z 为 0，y 是 0 到 1 的比例。 */
  sword: Float32Array
  /** 在所属小模型里的位置（xyz，单位大小）。 */
  nodeLocal: Float32Array
  /** 去往哪一个小模型（0 到 NODE_COUNT - 1）。 */
  node: Float32Array
  /** 拆解的先后：0 最先（剑尖），1 最后（悬线顶端）。 */
  order: Float32Array
  kind: Float32Array
  /** 四个随机数，给闪烁和扰动用。 */
  rand: Float32Array
}

// 剑的各段在 y 方向的位置（都是负数，越往下越小）
const POMMEL_H = 0.11
const GRIP_TOP = -POMMEL_H
const GRIP_BOTTOM = -0.43
const GUARD_TOP = GRIP_BOTTOM
const GUARD_BOTTOM = -0.48
const BLADE_TOP = GUARD_BOTTOM
const BLADE_LENGTH = SWORD_LENGTH + BLADE_TOP
const GUARD_HALF_WIDTH = 0.27

/** 可复现的随机数（mulberry32），同一个种子每次生成的剑完全一样。 */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 剑尖一段的收窄：前 84% 不收，之后收成尖。 */
function tipFactor(v: number): number {
  if (v < 0.84) return 1
  return Math.max(0, 1 - ((v - 0.84) / 0.16) ** 1.7)
}

/** 剑身在 v 处（0 是根部，1 是剑尖）的半宽。 */
export function bladeHalfWidth(v: number): number {
  return 0.078 * (1 - 0.4 * v) * tipFactor(v)
}

/** 剑身在 v 处中脊的半厚。 */
function bladeHalfThickness(v: number): number {
  return 0.017 * (1 - 0.45 * v) * tipFactor(v)
}

type Point = [number, number, number]

interface Sample {
  position: Point
  kind: number
}

/** 生成整把剑（不含悬线）的采样点。density 为 1 时约三万一千个点。 */
function sampleSword(density: number, random: () => number): Sample[] {
  const samples: Sample[] = []
  const add = (position: Point, kind: number) => samples.push({ position, kind })
  const n = (base: number) => Math.max(1, Math.round(base * density))

  // ---- 剑身：菱形截面，两条刃、两条脊、四个面 ----
  const bladeY = (v: number) => BLADE_TOP - v * BLADE_LENGTH

  for (const side of [-1, 1]) {
    for (let i = 0, total = n(3600); i < total; i++) {
      const v = (i + random()) / total
      add([side * bladeHalfWidth(v), bladeY(v), 0], Kind.edge)
    }
    for (let i = 0, total = n(1700); i < total; i++) {
      const v = (i + random()) / total
      add([0, bladeY(v), side * bladeHalfThickness(v)], Kind.ridge)
    }
  }
  for (let i = 0, total = n(10000); i < total; i++) {
    // 面积近似正比于半宽，剑尖附近的点自然变少。
    let v = random()
    while (random() > bladeHalfWidth(v) / bladeHalfWidth(0)) v = random()
    const s = random() // 0 在刃上，1 在脊上
    const x = (random() < 0.5 ? -1 : 1) * bladeHalfWidth(v) * (1 - s)
    const z = (random() < 0.5 ? -1 : 1) * bladeHalfThickness(v) * s
    add([x, bladeY(v), z], Kind.face)
  }
  // 根部一圈收口
  for (let i = 0, total = n(500); i < total; i++) {
    const s = random()
    const x = (random() < 0.5 ? -1 : 1) * bladeHalfWidth(0) * (1 - s)
    const z = (random() < 0.5 ? -1 : 1) * bladeHalfThickness(0) * s
    add([x, BLADE_TOP, z], Kind.ridge)
  }

  // ---- 护手：一根两端收细、略微下垂的横条 ----
  const guardMidY = (GUARD_TOP + GUARD_BOTTOM) / 2
  const guardShape = (u: number) => {
    // u 从 -1 到 1
    const a = Math.abs(u)
    return {
      x: u * GUARD_HALF_WIDTH,
      halfH: ((GUARD_TOP - GUARD_BOTTOM) / 2) * (1 - 0.5 * a ** 1.5),
      halfD: 0.03 * (1 - 0.45 * a),
      droop: -0.035 * a * a,
    }
  }
  for (let i = 0, total = n(2400); i < total; i++) {
    const u = ((i + random()) / total) * 2 - 1
    const g = guardShape(u)
    const sy = i % 2 === 0 ? 1 : -1
    const sz = i % 4 < 2 ? 1 : -1
    add([g.x, guardMidY + g.droop + sy * g.halfH, sz * g.halfD], Kind.edge)
  }
  for (let i = 0, total = n(1500); i < total; i++) {
    const u = random() * 2 - 1
    const g = guardShape(u)
    // 落在四个面里的某一个上
    const onFrontBack = random() < 0.6
    const a = random() * 2 - 1
    const y = guardMidY + g.droop + (onFrontBack ? a * g.halfH : (random() < 0.5 ? 1 : -1) * g.halfH)
    const z = onFrontBack ? (random() < 0.5 ? 1 : -1) * g.halfD : a * g.halfD
    add([g.x, y, z], Kind.face)
  }
  // 两端的端面
  for (const side of [-1, 1]) {
    const g = guardShape(side)
    for (let i = 0, total = n(140); i < total; i++) {
      const angle = random() * Math.PI * 2
      add([g.x, guardMidY + g.droop + Math.sin(angle) * g.halfH, Math.cos(angle) * g.halfD], Kind.ridge)
    }
  }

  // ---- 剑柄：椭圆柱，两股方向相反的缠绕线 ----
  const gripLength = GRIP_TOP - GRIP_BOTTOM
  const gripRadius = (w: number) => {
    // w 从 0（靠柄头）到 1（靠护手），中间略鼓
    const swell = 1 + 0.16 * Math.sin(w * Math.PI)
    return { rx: 0.027 * swell, rz: 0.022 * swell }
  }
  const turns = 9
  for (const direction of [-1, 1]) {
    for (let i = 0, total = n(1100); i < total; i++) {
      const w = (i + random()) / total
      const r = gripRadius(w)
      const angle = direction * w * turns * Math.PI * 2
      add([Math.cos(angle) * r.rx, GRIP_TOP - w * gripLength, Math.sin(angle) * r.rz], Kind.ridge)
    }
  }
  for (let i = 0, total = n(900); i < total; i++) {
    const w = random()
    const r = gripRadius(w)
    const angle = random() * Math.PI * 2
    add([Math.cos(angle) * r.rx, GRIP_TOP - w * gripLength, Math.sin(angle) * r.rz], Kind.face)
  }
  // 柄的两端各一圈
  for (const w of [0, 1]) {
    const r = gripRadius(w)
    for (let i = 0, total = n(180); i < total; i++) {
      const angle = random() * Math.PI * 2
      add([Math.cos(angle) * r.rx * 1.25, GRIP_TOP - w * gripLength, Math.sin(angle) * r.rz * 1.25], Kind.edge)
    }
  }

  // ---- 柄头：一颗压扁的八面体，和拆开后的小模型是同一种形状 ----
  const pommel = octahedron(0.06, POMMEL_H / 2, 0.042)
  const pommelCenter: Point = [0, -POMMEL_H / 2, 0]
  for (let i = 0, total = n(1300); i < total; i++) {
    const p = pointOnEdges(pommel, random)
    add([p[0] + pommelCenter[0], p[1] + pommelCenter[1], p[2] + pommelCenter[2]], Kind.edge)
  }
  for (let i = 0, total = n(800); i < total; i++) {
    const p = pointOnFaces(pommel, random)
    add([p[0] + pommelCenter[0], p[1] + pommelCenter[1], p[2] + pommelCenter[2]], Kind.face)
  }

  // ---- 光晕：沿剑身和护手排一些又大又淡的点 ----
  // 每个点要填很多像素，数量控制在几百个；等距排开（不是随机撒），亮度才均匀、不成团。
  for (let i = 0, total = n(300); i < total; i++) {
    const v = (i + random()) / total
    add([(random() * 2 - 1) * bladeHalfWidth(v) * 0.5, bladeY(v), 0], Kind.halo)
  }
  for (let i = 0, total = n(70); i < total; i++) {
    const u = ((i + random()) / total) * 2 - 1
    const g = guardShape(u)
    add([g.x, guardMidY + g.droop, 0], Kind.halo)
  }
  for (let i = 0, total = n(40); i < total; i++) {
    add([0, -((i + random()) / total) * (POMMEL_H - GRIP_BOTTOM) * 0.9, 0], Kind.halo)
  }

  return samples
}

interface Octahedron {
  vertices: Point[]
  edges: Array<[number, number]>
  faces: Array<[number, number, number]>
}

/** 八面体：上下两个顶点，中间一圈四个顶点。 */
function octahedron(rx: number, ry: number, rz: number): Octahedron {
  const vertices: Point[] = [
    [0, ry, 0],
    [0, -ry, 0],
    [rx, 0, 0],
    [0, 0, rz],
    [-rx, 0, 0],
    [0, 0, -rz],
  ]
  const ring = [2, 3, 4, 5]
  const edges: Array<[number, number]> = []
  const faces: Array<[number, number, number]> = []
  for (let i = 0; i < 4; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % 4]!
    edges.push([a, b], [0, a], [1, a])
    faces.push([0, a, b], [1, a, b])
  }
  return { vertices, edges, faces }
}

function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function pointOnEdges(shape: Octahedron, random: () => number): Point {
  const edge = shape.edges[Math.floor(random() * shape.edges.length)]!
  return mix(shape.vertices[edge[0]]!, shape.vertices[edge[1]]!, random())
}

/**
 * 把 total 个点均匀地排到各条棱上，返回其中第 index 个。
 * 随机撒点会有疏有密，棱线看起来像虚线；这样排出来的线是连续的。
 */
function pointAlongEdges(shape: Octahedron, index: number, total: number, random: () => number): Point {
  const edgeCount = shape.edges.length
  const edge = shape.edges[index % edgeCount]!
  const perEdge = Math.max(1, Math.ceil(total / edgeCount))
  const t = Math.min(1, (Math.floor(index / edgeCount) + random()) / perEdge)
  return mix(shape.vertices[edge[0]]!, shape.vertices[edge[1]]!, t)
}

function pointOnFaces(shape: Octahedron, random: () => number): Point {
  const face = shape.faces[Math.floor(random() * shape.faces.length)]!
  let u = random()
  let v = random()
  if (u + v > 1) {
    u = 1 - u
    v = 1 - v
  }
  const a = shape.vertices[face[0]]!
  const b = shape.vertices[face[1]]!
  const c = shape.vertices[face[2]]!
  return [
    a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v,
    a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v,
    a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v,
  ]
}

/** 小模型的形状：一颗竖长的八面体晶体（单位大小）。 */
const crystal = octahedron(1, 1.4, 1)

/**
 * 生成点云。
 *
 * density：1 约三万二千个点，手机上用更小的值。
 * 剑从下往上被切成 NODE_COUNT 段，每段点数相同，各自去往一个小模型；
 * 悬线上的点跟着最上面一段走。
 */
export function createSwordCloud(density = 1, seed = 20261205): SwordCloud {
  const random = createRandom(seed)
  const samples = sampleSword(density, random)

  // 按高度从低到高排，等分成几段。
  const sorted = samples
    .map((sample, index) => ({ sample, index }))
    .sort((a, b) => a.sample.position[1] - b.sample.position[1])
  const perNode = Math.ceil(sorted.length / NODE_COUNT)
  const threadCount = Math.max(60, Math.round(900 * density))

  const count = samples.length + threadCount

  const cloud: SwordCloud = {
    count,
    sword: new Float32Array(count * 3),
    nodeLocal: new Float32Array(count * 3),
    node: new Float32Array(count),
    order: new Float32Array(count),
    kind: new Float32Array(count),
    rand: new Float32Array(count * 4),
  }

  const isLine = (kind: number) => kind === Kind.edge || kind === Kind.ridge || kind === Kind.thread
  const nodeOf = (rank: number) => Math.min(NODE_COUNT - 1, Math.floor(rank / perNode))

  // 每个小模型会收到多少个「线上的点」，用来把它们均匀排到棱上。
  const lineTotals = new Array<number>(NODE_COUNT).fill(0)
  sorted.forEach(({ sample }, rank) => {
    if (isLine(sample.kind)) lineTotals[nodeOf(rank)]! += 1
  })
  lineTotals[NODE_COUNT - 1]! += threadCount
  const lineSeen = new Array<number>(NODE_COUNT).fill(0)

  const write = (i: number, position: Point, kind: number, node: number, order: number) => {
    cloud.sword.set(position, i * 3)
    cloud.kind[i] = kind
    cloud.node[i] = node
    cloud.order[i] = order
    cloud.rand.set([random(), random(), random(), random()], i * 4)

    let local: Point
    if (isLine(kind)) {
      local = pointAlongEdges(crystal, lineSeen[node]!, lineTotals[node]!, random)
      lineSeen[node]! += 1
    } else if (kind === Kind.halo) {
      // 光晕散在晶体内外，成为它周围的一团微光
      local = [(random() - 0.5) * 1.5, (random() - 0.5) * 2.1, (random() - 0.5) * 1.5]
    } else {
      local = pointOnFaces(crystal, random)
    }
    cloud.nodeLocal.set(local, i * 3)
  }

  // 悬线占拆解顺序的最后一小段，其余按高度排。
  const THREAD_SHARE = 0.08
  sorted.forEach(({ sample }, rank) => {
    const node = nodeOf(rank)
    const height = (sample.position[1] + SWORD_LENGTH) / SWORD_LENGTH // 0 剑尖，1 柄顶
    write(rank, sample.position, sample.kind, node, height * (1 - THREAD_SHARE))
  })
  for (let i = 0; i < threadCount; i++) {
    const u = (i + random()) / threadCount
    write(samples.length + i, [0, u, 0], Kind.thread, NODE_COUNT - 1, 1 - THREAD_SHARE + u * THREAD_SHARE)
  }

  return cloud
}

/**
 * 小模型之间的连线：外圈相邻的连起来，再加两条斜向的。
 * 序号对应 nodeLayout() 返回的位置顺序。
 */
export const NODE_LINKS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 5],
  [1, 2],
  [3, 4],
]

/**
 * 小模型在画面里的位置，单位是「可用区域的半宽、半高」，x、y 都在 -1 到 1 之间，z 是前后。
 * 序号从下往上：0 在最下面（接住剑尖那一段），5 在最上面（接住剑柄和悬线）。
 */
export function nodeLayout(): Point[] {
  return [
    [0.06, -0.9, 0.5],
    [-0.74, -0.42, -0.35],
    [0.8, -0.3, 0.2],
    [-0.9, 0.44, 0.35],
    [0.66, 0.56, -0.45],
    [-0.1, 0.94, -0.1],
  ]
}
