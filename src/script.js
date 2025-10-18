import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import * as dat from 'lil-gui'

/**
 * Base
 */
// Debug GUI
const gui = new dat.GUI()

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()

// ✅ use import.meta.env.BASE_URL for correct GitHub Pages path
const matcapTexture = textureLoader.load(`${import.meta.env.BASE_URL}textures/matcaps/4.png`)
matcapTexture.colorSpace = THREE.SRGBColorSpace
matcapTexture.minFilter = THREE.LinearMipmapLinearFilter
matcapTexture.magFilter = THREE.LinearFilter

const MAX_MATCAP_ID = 14
const matcapOptions = Array.from({ length: MAX_MATCAP_ID }, (_, i) => String(i + 1))

// Material customization params
const params = {
    tint: '#ffffff',
    opacity: 1,
    flatShading: false,
    wireframe: false,
    exposure: 1,
    matcapId: '4',
    side: 'Front',
    depthWrite: true,
    depthTest: true,
}

/**
 * Fonts
 */
const fontLoader = new FontLoader()

// ✅ Fixed font path
fontLoader.load(`${import.meta.env.BASE_URL}fonts/helvetiker_regular.typeface.json`, (font) =>
{
    // Material
    const material = new THREE.MeshMatcapMaterial({
        matcap: matcapTexture,
        color: new THREE.Color(params.tint),
        flatShading: params.flatShading,
        transparent: true,
        opacity: params.opacity,
        wireframe: params.wireframe,
        side: params.side === 'Front' ? THREE.FrontSide : params.side === 'Back' ? THREE.BackSide : THREE.DoubleSide,
        depthWrite: params.depthWrite,
        depthTest: params.depthTest
    })

    // Text geometry
    const textGeometry = new TextGeometry('Three.js 💫', {
        font: font,
        size: 0.6,
        height: 0.25,
        curveSegments: 14,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.02,
        bevelOffset: 0,
        bevelSegments: 4
    })
    textGeometry.center()

    const text = new THREE.Mesh(textGeometry, material)
    text.rotation.x = 0.1
    scene.add(text)

    // Donuts in circular pattern
    const donutGeometry = new THREE.TorusGeometry(0.3, 0.15, 32, 64)
    const donuts = []

    for (let i = 0; i < 60; i++) {
        const donut = new THREE.Mesh(donutGeometry, material)
        const angle = (i / 60) * Math.PI * 2
        const radius = 4 + Math.random() * 1.5
        donut.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 3, Math.sin(angle) * radius)
        donut.rotation.x = Math.random() * Math.PI
        donut.rotation.y = Math.random() * Math.PI
        const scale = 0.3 + Math.random() * 0.7
        donut.scale.set(scale, scale, scale)
        scene.add(donut)
        donuts.push(donut)
    }

    /**
     * Matcap handling
     */
    const applyMatcapSettings = (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.magFilter = THREE.LinearFilter
        tex.anisotropy = renderer?.capabilities?.getMaxAnisotropy?.() ?? 8
    }

    const loadMatcapById = (id) => {
        const onSuccess = (tex) => {
            applyMatcapSettings(tex)
            material.matcap = tex
            material.needsUpdate = true
        }

        const loadFallback = () => {
            textureLoader.load(`${import.meta.env.BASE_URL}textures/matcaps/4.png`, (fallback) => {
                applyMatcapSettings(fallback)
                material.matcap = fallback
                material.needsUpdate = true
            })
        }

        const tryJpg = () => {
            textureLoader.load(`${import.meta.env.BASE_URL}textures/matcaps/${id}.jpg`, onSuccess, undefined, loadFallback)
        }

        textureLoader.load(`${import.meta.env.BASE_URL}textures/matcaps/${id}.png`, onSuccess, undefined, tryJpg)
    }

    /**
     * GUI controls
     */
    gui.addColor(params, 'tint').name('Tint').onChange((v) => material.color.set(v))
    gui.add(params, 'opacity', 0, 1, 0.01).name('Opacity').onChange((v) => {
        material.opacity = v
        material.transparent = v < 1
    })
    gui.add(params, 'flatShading').name('Flat').onChange((v) => {
        material.flatShading = v
        material.needsUpdate = true
    })
    gui.add(params, 'wireframe').name('Wireframe').onChange((v) => { material.wireframe = v })
    gui.add(params, 'matcapId', matcapOptions).name('Matcaps').onChange((id) => loadMatcapById(id))

    loadMatcapById(params.matcapId)

    /**
     * Animation loop
     */
    const clock = new THREE.Clock()
    const tick = () => {
        const elapsed = clock.getElapsedTime()
        text.rotation.y = elapsed * 0.3

        donuts.forEach((d) => {
            d.rotation.x += 0.01
            d.rotation.y += 0.015
        })

        controls.update()
        renderer.render(scene, camera)
        requestAnimationFrame(tick)
    }
    tick()
})

/**
 * Sizes
 */
const sizes = { width: window.innerWidth, height: window.innerHeight }
window.addEventListener('resize', () => {
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.set(2, 1.5, 4)
scene.add(camera)

const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({ canvas })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = params.exposure
matcapTexture.anisotropy = renderer.capabilities.getMaxAnisotropy()
