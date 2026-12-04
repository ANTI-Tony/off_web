import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Matrix3,
  Matrix4,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { createRandom, createSwordCloud, NODE_COUNT, NODE_LINKS, nodeLayout, SWORD_LENGTH } from './swordGeometry.ts'

/**
 * 首屏的三维场景：一把由粒子构成、悬在一根线上的剑。
 *
 * 随着页面向下滚动（beat 从 0 到 3）：
 *   0  剑悬着，轻轻摆动
 *   1  还是这把剑，转得更开一些
 *   2  剑从剑尖开始散开，聚成六个小模型
 *   3  小模型之间连成网络
 *
 * 这个文件只管画，不读页面布局。布局（剑放在哪、多长）由 Story 组件量好后传进来。
 */

export interface StoryLayout {
  /** 画布的宽高（CSS 像素）。 */
  width: number
  height: number
  /** 剑柄顶端、剑尖距画布顶部的距离。 */
  swordTop: number
  swordTip: number
  /** 悬线从这个高度往上就看不见了：它不从页眉上的导航文字中间穿过去。 */
  threadTop: number
  /** 滚到第 1 段时剑尖落到的位置：那一段文字更靠下，剑可以放得更长，像是垂近了一些。 */
  swordTipNear: number
  /** 网络可以占用的范围：上下边界和半宽。 */
  netTop: number
  netBottom: number
  netHalfWidth: number
}

export interface SwordSceneOptions {
  /** 系统开启了「减少动态效果」：只画静止的一帧，不随时间和滚动变化。 */
  reducedMotion: boolean
  /** 粒子密度，1 约三万二千个点。 */
  density: number
}

const CAMERA_DISTANCE = 10
const CAMERA_FOV = 30
/** 在 z = 0 处，画面从上到下对应的世界高度。 */
const WORLD_HEIGHT = 2 * CAMERA_DISTANCE * Math.tan(((CAMERA_FOV / 2) * Math.PI) / 180)
/** 悬挂点在画面顶端以上多远（占画面高度的比例）。 */
const PIVOT_ABOVE = 0.06
/** 减少动态效果时，剑固定转过的角度。 */
const STILL_TWIST = 0.5

const particleVertex = /* glsl */ `
uniform float uTime;
uniform float uMorph;
uniform float uIntro;
uniform float uDpr;
uniform float uSwordScale;
uniform float uThreadLen;
uniform float uNodeScale;
uniform float uGlint;
uniform float uHaloGain;
uniform vec2 uHaloSize;
uniform float uThreadFade;
uniform float uThreadClip;
uniform vec3 uPivot;
uniform mat3 uSwordRot;
uniform vec3 uCenters[${NODE_COUNT}];

attribute vec3 aSword;
attribute vec3 aNodeLocal;
attribute vec4 aRand;
attribute float aKind;
attribute float aNode;
attribute float aOrder;

varying float vAlpha;

// 一个便宜的、看起来像气流的扰动场
vec3 flow(vec3 p) {
  return vec3(
    sin(p.y * 1.7 + sin(p.z * 1.3 + 1.0)),
    sin(p.z * 1.5 + sin(p.x * 1.9 + 2.0)),
    sin(p.x * 1.4 + sin(p.y * 1.6 + 3.0))
  );
}

void main() {
  bool isThread = aKind > 1.5 && aKind < 2.5;
  bool isHalo = aKind > 2.5 && aKind < 3.5;

  // 在剑上的位置：以悬挂点为轴摆动
  vec3 m = isThread ? vec3(0.0, aSword.y * uThreadLen, 0.0) : aSword * uSwordScale;
  m.y -= uThreadLen;
  vec3 onSword = uPivot + uSwordRot * m;

  // 在小模型上的位置：每个小模型各自缓慢自转
  int index = int(aNode + 0.5);
  float spin = uTime * (0.2 + aNode * 0.03) + aNode * 1.9;
  float c = cos(spin);
  float s = sin(spin);
  vec3 local = vec3(aNodeLocal.x * c + aNodeLocal.z * s, aNodeLocal.y, -aNodeLocal.x * s + aNodeLocal.z * c);
  vec3 onNode = uCenters[index] + local * uNodeScale;

  // 从剑到小模型：剑尖最先动身，悬线最后
  float delay = aOrder * 0.56 + aRand.y * 0.1;
  float t = clamp((uMorph - delay) / 0.34, 0.0, 1.0);
  float e = t * t * (3.0 - 2.0 * t);
  float midway = sin(e * 3.14159265);
  vec3 p = mix(onSword, onNode, e);
  // 途中不走直线：同一段的粒子顺着同一股气流走，成束而不成团
  vec3 stream = flow(onSword * 0.55 + vec3(aNode * 1.7, 0.0, uTime * 0.05));
  vec3 jitter = flow(aRand.xyz * 6.2831 + uTime * 0.09);
  p += (stream * 0.26 + jitter * (0.03 + aRand.z * 0.07)) * midway;

  // 入场：从悬线往下，一点点显形
  float introOrder = 1.0 - aOrder;
  float shown = smoothstep(introOrder - 0.3, introOrder, uIntro * 1.3);
  p += (1.0 - shown) * (flow(aRand.xyz * 9.0) * 0.3 + vec3(0.0, 0.22, 0.0));

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  // 大小和亮度。剑上的点比小模型上密得多，所以在剑上要暗一些，线条才不会糊成一片。
  float size;
  float onSwordAlpha;
  float onNodeAlpha;
  if (isHalo) {
    // 光晕的点很大，数量要少（每个点都要填很多像素）；密度低时每个点亮一些，总亮度不变。
    // 大小跟着剑（或小模型）在屏幕上的尺寸走：剑画得小，光晕也跟着小，不会糊成一团。
    size = mix(uHaloSize.x, uHaloSize.y, e);
    onSwordAlpha = 0.03 * uHaloGain;
    onNodeAlpha = 0.02 * uHaloGain;
  } else if (isThread) {
    size = 1.4;
    // 悬线越往上越淡，到画面顶端完全隐入黑暗，不会压在页眉的文字上。
    // 柄头处最亮，往上渐渐淡出，到页眉的文字那一行之前完全消失。
    float below = (1.0 - aSword.y * uThreadFade - uThreadClip) / (1.0 - uThreadClip);
    onSwordAlpha = 0.5 * pow(clamp(below, 0.0, 1.0), 1.2);
    onNodeAlpha = 0.85;
  } else if (aKind < 0.5) {
    size = 1.4;
    onSwordAlpha = 0.06;
    onNodeAlpha = 0.16;
  } else if (aKind < 1.5) {
    size = 1.9;
    onSwordAlpha = 0.34;
    onNodeAlpha = 0.85;
  } else {
    size = 1.6;
    onSwordAlpha = 0.17;
    onNodeAlpha = 0.6;
  }
  float alpha = mix(onSwordAlpha, onNodeAlpha, e);

  // 一道沿剑身滑向剑尖的反光（只在它还是一把剑的时候）
  float along = 1.0 - aOrder / 0.92;
  float sweep = fract(uTime / 6.5) * 1.7 - 0.35;
  float glint = exp(-pow((along - sweep) / 0.07, 2.0)) * uGlint * (1.0 - e);
  if (!isHalo && !isThread) {
    alpha *= 1.0 + glint * 2.4;
    size *= 1.0 + glint * 0.5;
  }

  // 轻微的闪烁
  alpha *= 0.82 + 0.18 * sin(uTime * 1.7 + aRand.x * 40.0);

  // 背向镜头的一面暗一些，显出厚度
  float reference = mix(uPivot.z, uCenters[index].z, e);
  float facing = smoothstep(-0.5, 0.5, (p.z - reference) / max(0.001, mix(uSwordScale * 0.08, uNodeScale, e)));
  if (!isHalo) alpha *= mix(0.5, 1.0, facing);

  // 飞行途中稍亮稍大，让这股流动看得清
  alpha *= 1.0 + midway * 0.5;
  size *= 1.0 + midway * 0.35;

  vAlpha = alpha * shown;
  gl_PointSize = size * uDpr;
}
`

const particleFragment = /* glsl */ `
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.2, d);
  gl_FragColor = vec4(0.95, 0.97, 1.0, a * vAlpha);
}
`

const linkVertex = /* glsl */ `
uniform float uTime;
uniform float uLines;
uniform float uDpr;
uniform float uNodeScale;
uniform vec3 uCenters[${NODE_COUNT}];

attribute float aFrom;
attribute float aTo;
attribute float aAlong;
attribute float aLink;

varying float vAlpha;

void main() {
  vec3 a = uCenters[int(aFrom + 0.5)];
  vec3 b = uCenters[int(aTo + 0.5)];
  float len = length(b - a);
  vec3 dir = (b - a) / max(len, 0.0001);
  // 两端留出小模型的位置
  float gap = uNodeScale * 1.75;
  vec3 p = a + dir * (gap + aAlong * max(0.0, len - gap * 2.0));

  // 各条线先后画出来
  float start = aLink * 0.085;
  float drawn = clamp((uLines - start) / 0.4, 0.0, 1.0);
  float visible = step(aAlong, drawn);

  // 沿线移动的亮点
  float phase = fract(uTime * 0.16 + aLink * 0.37);
  float pulse = exp(-pow((aAlong - phase) / 0.04, 2.0));

  vAlpha = visible * (0.34 + pulse * 0.66) * smoothstep(0.0, 0.2, uLines);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (1.5 + pulse * 1.8) * uDpr;
}
`

const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uDpr;
uniform float uIntro;
uniform vec2 uExtent;

attribute vec3 aSeed;
attribute float aPhase;

varying float vAlpha;

void main() {
  // 很慢地向上飘，飘出上边后从下边回来
  float y = mod(aSeed.y * uExtent.y * 2.0 + uTime * (0.012 + aPhase * 0.02), uExtent.y * 2.0) - uExtent.y;
  vec3 p = vec3((aSeed.x * 2.0 - 1.0) * uExtent.x, y, (aSeed.z * 2.0 - 1.0) * 2.5);
  p.x += sin(uTime * 0.1 + aPhase * 30.0) * 0.06;

  vAlpha = (0.1 + 0.3 * pow(0.5 + 0.5 * sin(uTime * 0.6 + aPhase * 60.0), 3.0)) * uIntro;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (1.0 + aPhase * 1.4) * uDpr;
}
`

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export class SwordScene {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 50)
  private readonly particles: ShaderMaterial
  private readonly links: ShaderMaterial
  private readonly dust: ShaderMaterial
  private readonly geometries: BufferGeometry[] = []
  private readonly centers = Array.from({ length: NODE_COUNT }, () => new Vector3())
  private readonly reducedMotion: boolean

  private layout: StoryLayout | null = null
  private frame = 0
  private lastTime = 0
  private time = 0
  private intro = 0
  private beat = 0
  private targetBeat = 0
  private pointerX = 0
  private pointerY = 0
  private targetPointerX = 0
  private targetPointerY = 0

  // 每帧复用的临时对象
  private readonly euler = new Euler()
  private readonly matrix4 = new Matrix4()
  private readonly swordRotation = new Matrix3()
  private readonly netCenter = new Vector3()
  private readonly offset = new Vector3()

  constructor(canvas: HTMLCanvasElement, options: SwordSceneOptions) {
    this.reducedMotion = options.reducedMotion
    // 自己先要一次 WebGL2：拿不到、或者只有软件渲染（会很卡）时直接抛错，由调用方改用静态的线稿。
    const context = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      failIfMajorPerformanceCaveat: true,
    })
    if (!context) throw new Error('WebGL2 is not available')
    this.renderer = new WebGLRenderer({ canvas, context })
    this.renderer.setClearColor(0x000000, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    this.camera.position.set(0, 0, CAMERA_DISTANCE)

    const additive = { transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending }

    // ---- 剑（以及它变成的小模型） ----
    const cloud = createSwordCloud(options.density)
    const swordGeometry = new BufferGeometry()
    // three 需要一个名为 position 的属性来确定点数；真正的位置在着色器里算。
    swordGeometry.setAttribute('position', new BufferAttribute(cloud.sword, 3))
    swordGeometry.setAttribute('aSword', new BufferAttribute(cloud.sword, 3))
    swordGeometry.setAttribute('aNodeLocal', new BufferAttribute(cloud.nodeLocal, 3))
    swordGeometry.setAttribute('aRand', new BufferAttribute(cloud.rand, 4))
    swordGeometry.setAttribute('aKind', new BufferAttribute(cloud.kind, 1))
    swordGeometry.setAttribute('aNode', new BufferAttribute(cloud.node, 1))
    swordGeometry.setAttribute('aOrder', new BufferAttribute(cloud.order, 1))
    this.particles = new ShaderMaterial({
      ...additive,
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uIntro: { value: 0 },
        uDpr: { value: 1 },
        uSwordScale: { value: 1 },
        uThreadLen: { value: 1 },
        uNodeScale: { value: 0.2 },
        uGlint: { value: 1 },
        uHaloGain: { value: 1 / Math.max(0.25, options.density) },
        uHaloSize: { value: new Vector2(30, 30) },
        uThreadFade: { value: 1 },
        uThreadClip: { value: 0 },
        uPivot: { value: new Vector3() },
        uSwordRot: { value: this.swordRotation },
        uCenters: { value: this.centers },
      },
    })

    // ---- 小模型之间的连线 ----
    const pointsPerLink = Math.max(80, Math.round(300 * options.density))
    const linkCount = NODE_LINKS.length * pointsPerLink
    const from = new Float32Array(linkCount)
    const to = new Float32Array(linkCount)
    const along = new Float32Array(linkCount)
    const link = new Float32Array(linkCount)
    NODE_LINKS.forEach(([a, b], linkIndex) => {
      for (let i = 0; i < pointsPerLink; i++) {
        const k = linkIndex * pointsPerLink + i
        from[k] = a
        to[k] = b
        along[k] = (i + 0.5) / pointsPerLink
        link[k] = linkIndex
      }
    })
    const linkGeometry = new BufferGeometry()
    linkGeometry.setAttribute('position', new BufferAttribute(new Float32Array(linkCount * 3), 3))
    linkGeometry.setAttribute('aFrom', new BufferAttribute(from, 1))
    linkGeometry.setAttribute('aTo', new BufferAttribute(to, 1))
    linkGeometry.setAttribute('aAlong', new BufferAttribute(along, 1))
    linkGeometry.setAttribute('aLink', new BufferAttribute(link, 1))
    this.links = new ShaderMaterial({
      ...additive,
      vertexShader: linkVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uLines: { value: 0 },
        uDpr: { value: 1 },
        uNodeScale: { value: 0.2 },
        uCenters: { value: this.centers },
      },
    })

    // ---- 背景里的微尘 ----
    const random = createRandom(7)
    const dustCount = Math.round(420 * options.density)
    const seeds = new Float32Array(dustCount * 3)
    const phases = new Float32Array(dustCount)
    for (let i = 0; i < dustCount; i++) {
      seeds.set([random(), random(), random()], i * 3)
      phases[i] = random()
    }
    const dustGeometry = new BufferGeometry()
    dustGeometry.setAttribute('position', new BufferAttribute(new Float32Array(dustCount * 3), 3))
    dustGeometry.setAttribute('aSeed', new BufferAttribute(seeds, 3))
    dustGeometry.setAttribute('aPhase', new BufferAttribute(phases, 1))
    this.dust = new ShaderMaterial({
      ...additive,
      vertexShader: dustVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uDpr: { value: 1 },
        uIntro: { value: 0 },
        uExtent: { value: new Vector2(1, 1) },
      },
    })

    for (const [geometry, material] of [
      [dustGeometry, this.dust],
      [linkGeometry, this.links],
      [swordGeometry, this.particles],
    ] as const) {
      const points = new Points(geometry, material)
      // 位置在着色器里算，包围盒无从谈起，关掉视锥剔除。
      points.frustumCulled = false
      this.scene.add(points)
      this.geometries.push(geometry)
    }

    if (this.reducedMotion) {
      this.intro = 1
      this.time = 3
    }
  }

  /** 画布尺寸或页面布局变了。 */
  setLayout(layout: StoryLayout): void {
    this.layout = layout
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(layout.width, layout.height, false)
    this.camera.aspect = layout.width / Math.max(1, layout.height)
    this.camera.updateProjectionMatrix()
    for (const material of [this.particles, this.links, this.dust]) {
      material.uniforms.uDpr!.value = dpr
    }
    if (!this.frame) this.render()
  }

  /**
   * 页面滚到了第几段（0 到 3，可以是小数）。
   * 这里只记下目标，不负责开动画：画面滚出视口后调用方会 stop()，不能因为页面还在滚就又转起来。
   */
  setBeat(beat: number): void {
    this.targetBeat = beat
  }

  /** 指针位置，x、y 都在 -1 到 1 之间。 */
  setPointer(x: number, y: number): void {
    this.targetPointerX = x
    this.targetPointerY = y
  }

  start(): void {
    if (this.reducedMotion) {
      this.render()
      return
    }
    if (this.frame) return
    // 重新开始后的第一帧不推进时间：停了多久都不会让画面跳一下。
    this.lastTime = 0
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick)
      const delta = this.lastTime ? Math.min(0.05, (now - this.lastTime) / 1000) : 0
      this.lastTime = now
      this.advance(delta)
      this.render()
    }
    this.frame = requestAnimationFrame(tick)
  }

  stop(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  dispose(): void {
    this.stop()
    for (const geometry of this.geometries) geometry.dispose()
    for (const material of [this.particles, this.links, this.dust]) material.dispose()
    this.renderer.dispose()
  }

  private advance(delta: number): void {
    this.time += delta
    this.intro = Math.min(1, this.intro + delta / 1.9)
    // 画面跟着滚动走，但带一点惯性，快速滚动时不会生硬。
    const follow = 1 - Math.exp(-delta * 7)
    this.beat += (this.targetBeat - this.beat) * follow
    const ease = 1 - Math.exp(-delta * 4)
    this.pointerX += (this.targetPointerX - this.pointerX) * ease
    this.pointerY += (this.targetPointerY - this.pointerY) * ease
  }

  private render(): void {
    const layout = this.layout
    if (!layout) return
    const { width, height } = layout
    const unitsPerPixel = WORLD_HEIGHT / Math.max(1, height)
    const worldY = (pixels: number) => (0.5 - pixels / height) * WORLD_HEIGHT
    const beat = this.reducedMotion ? 0 : this.beat
    const time = this.time

    const morph = smoothstep(1.12, 1.96, beat)
    const lines = smoothstep(2.08, 2.92, beat)

    // ---- 剑 ----
    const near = smoothstep(0.08, 0.92, beat)
    const swordTip = layout.swordTip + (layout.swordTipNear - layout.swordTip) * near
    const swordLength = Math.max(60, swordTip - layout.swordTop) * unitsPerPixel
    const threadLength = (layout.swordTop + PIVOT_ABOVE * height) * unitsPerPixel
    const pivotY = worldY(-PIVOT_ABOVE * height)

    // 第 1 段转得更开，让人把这把剑看清楚；但不转到完全侧对镜头，那样只剩一条线。
    const twistRange = 0.42 + 0.3 * near
    const twist = this.reducedMotion
      ? STILL_TWIST
      : Math.sin(time * 0.31) * twistRange + this.pointerX * 0.3 + 0.22
    const swayZ = this.reducedMotion ? 0 : Math.sin(time * 0.47) * 0.02 - this.pointerX * 0.015
    const swayX = this.reducedMotion ? 0 : Math.cos(time * 0.39) * 0.014 + this.pointerY * 0.03
    this.euler.set(swayX, twist, swayZ, 'ZXY')
    this.swordRotation.setFromMatrix4(this.matrix4.makeRotationFromEuler(this.euler))

    const particles = this.particles.uniforms
    particles.uTime!.value = time
    particles.uMorph!.value = morph
    particles.uIntro!.value = this.intro
    particles.uSwordScale!.value = swordLength / SWORD_LENGTH
    particles.uThreadLen!.value = threadLength
    // 悬线上比例为 r 的点，离画面顶端的距离是 swordTop × (1 − r × 这个系数)。
    particles.uThreadFade!.value = threadLength / Math.max(1, layout.swordTop * unitsPerPixel)
    particles.uThreadClip!.value = Math.min(0.9, Math.max(0, layout.threadTop / Math.max(1, layout.swordTop)))
    particles.uGlint!.value = this.reducedMotion ? 0 : 1
    ;(particles.uPivot!.value as Vector3).set(0, pivotY, 0)

    // ---- 小模型的位置 ----
    const halfWidth = layout.netHalfWidth * unitsPerPixel
    const halfHeight = (Math.max(120, layout.netBottom - layout.netTop) / 2) * unitsPerPixel
    this.netCenter.set(0, worldY((layout.netTop + layout.netBottom) / 2), 0)
    const nodeScale = Math.min(0.2, Math.max(0.1, Math.min(halfWidth, halfHeight) * 0.16))
    const turn = Math.sin(time * 0.19) * 0.3 + this.pointerX * 0.3
    const tilt = Math.cos(time * 0.23) * 0.08 + this.pointerY * 0.12
    this.euler.set(tilt, turn, 0, 'XYZ')
    this.matrix4.makeRotationFromEuler(this.euler)
    nodeLayout().forEach(([x, y, z], index) => {
      this.offset
        // 晶体竖着比横着长，上下各留出一个身位。
        .set(x * (halfWidth - nodeScale), y * (halfHeight - nodeScale * 1.5), z * 0.85)
        .applyMatrix4(this.matrix4)
      this.offset.y += Math.sin(time * 0.5 + index * 1.3) * 0.025
      this.centers[index]!.copy(this.netCenter).add(this.offset)
    })
    particles.uNodeScale!.value = nodeScale
    // 光晕的直径（CSS 像素）：约为剑长的 8%、小模型宽度的 1.3 倍。
    ;(particles.uHaloSize!.value as Vector2).set(
      Math.min(46, Math.max(12, (swordLength / unitsPerPixel) * 0.08)),
      Math.min(46, Math.max(12, (nodeScale / unitsPerPixel) * 2.6)),
    )

    const links = this.links.uniforms
    links.uTime!.value = time
    links.uLines!.value = lines
    links.uNodeScale!.value = nodeScale

    const dust = this.dust.uniforms
    dust.uTime!.value = time
    dust.uIntro!.value = this.intro
    ;(dust.uExtent!.value as Vector2).set((width * unitsPerPixel) / 2 + 0.6, WORLD_HEIGHT / 2 + 0.4)

    this.renderer.render(this.scene, this.camera)
  }
}
