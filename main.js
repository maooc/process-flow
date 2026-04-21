import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(50, 40, 60);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas'), antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 100, 50);
scene.add(directionalLight);

const flowchartGroup = new THREE.Group();
scene.add(flowchartGroup);

// 流程图数据
const flowData = {
    nodes: [
        { id: 1, name: '开始', type: 'start', x: 0, y: 20, z: 0, color: 0x4ecdc4 },
        { id: 2, name: '输入数据', type: 'process', x: 0, y: 10, z: 0, color: 0x45b7d1 },
        { id: 3, name: '验证数据', type: 'decision', x: 0, y: 0, z: 0, color: 0xfeca57 },
        { id: 4, name: '处理数据', type: 'process', x: -15, y: -10, z: 0, color: 0x45b7d1 },
        { id: 5, name: '保存数据', type: 'process', x: -15, y: -20, z: 0, color: 0x96ceb4 },
        { id: 6, name: '显示错误', type: 'process', x: 15, y: -10, z: 0, color: 0xff6b6b },
        { id: 7, name: '结束', type: 'end', x: 0, y: -30, z: 0, color: 0xff6b6b }
    ],
    edges: [
        { from: 1, to: 2 },
        { from: 2, to: 3 },
        { from: 3, to: 4, label: '有效' },
        { from: 3, to: 6, label: '无效' },
        { from: 4, to: 5 },
        { from: 5, to: 7 },
        { from: 6, to: 2 }
    ]
};

const nodeMeshes = [];
const edgeMeshes = [];

function createFlowchart() {
    flowchartGroup.clear();
    nodeMeshes.length = 0;
    edgeMeshes.length = 0;
    
    // 创建节点
    flowData.nodes.forEach(node => {
        let geometry;
        switch(node.type) {
            case 'start':
            case 'end':
                geometry = new THREE.CylinderGeometry(4, 4, 2, 32);
                break;
            case 'decision':
                geometry = new THREE.ConeGeometry(4, 6, 4);
                break;
            default:
                geometry = new THREE.BoxGeometry(8, 4, 2);
        }
        
        const material = new THREE.MeshPhongMaterial({ color: node.color });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(node.x, node.y, node.z);
        mesh.userData = node;
        flowchartGroup.add(mesh);
        nodeMeshes.push(mesh);
        
        // 标签
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        context.fillStyle = 'white';
        context.font = 'bold 20px Arial';
        context.textAlign = 'center';
        context.fillText(node.name, 128, 40);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(node.x, node.y, node.z + 2);
        sprite.scale.set(8, 2, 1);
        flowchartGroup.add(sprite);
    });
    
    // 创建边
    flowData.edges.forEach(edge => {
        const fromNode = flowData.nodes.find(n => n.id === edge.from);
        const toNode = flowData.nodes.find(n => n.id === edge.to);
        
        const points = [
            new THREE.Vector3(fromNode.x, fromNode.y - 2, fromNode.z),
            new THREE.Vector3(toNode.x, toNode.y + 2, toNode.z)
        ];
        
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0x888888, linewidth: 2 });
        const line = new THREE.Line(geometry, material);
        flowchartGroup.add(line);
        edgeMeshes.push(line);
    });
}

createFlowchart();

// 鼠标交互
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');

window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(nodeMeshes);

    if (intersects.length > 0) {
        const node = intersects[0].object.userData;
        tooltip.style.display = 'block';
        tooltip.style.left = event.clientX + 10 + 'px';
        tooltip.style.top = event.clientY + 10 + 'px';
        tooltip.innerHTML = `
            <strong>${node.name}</strong><br>
            类型: ${node.type}<br>
            ID: ${node.id}
        `;
        document.body.style.cursor = 'pointer';
        
        intersects[0].object.material.emissive = new THREE.Color(0x333333);
    } else {
        tooltip.style.display = 'none';
        document.body.style.cursor = 'default';
        
        nodeMeshes.forEach(mesh => {
            mesh.material.emissive = new THREE.Color(0x000000);
        });
    }
});

// 动画
let flowAnimation = false;
let flowProgress = 0;

function animate() {
    requestAnimationFrame(animate);
    
    if (flowAnimation) {
        flowProgress += 0.01;
        if (flowProgress > 1) flowProgress = 0;
        
        // 流动效果
        edgeMeshes.forEach((edge, index) => {
            edge.material.color.setHSL((flowProgress + index * 0.1) % 1, 1, 0.5);
        });
    }
    
    controls.update();
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById('animateBtn').addEventListener('click', () => {
    flowAnimation = !flowAnimation;
});
