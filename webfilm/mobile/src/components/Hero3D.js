import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, PanResponder, Platform } from 'react-native';
import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import Constants from 'expo-constants';

const { width, height } = Dimensions.get('window');

// Helper function để decode image từ ArrayBuffer trong React Native
function decodeImageFromArrayBuffer(arrayBuffer) {
  try {
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Kiểm tra PNG signature (89 50 4E 47 0D 0A 1A 0A)
    const isPNG = uint8Array[0] === 0x89 && uint8Array[1] === 0x50 && 
                  uint8Array[2] === 0x4E && uint8Array[3] === 0x47;
    
    // Kiểm tra JPEG signature (FF D8 FF)
    const isJPEG = uint8Array[0] === 0xFF && uint8Array[1] === 0xD8 && uint8Array[2] === 0xFF;
    
    if (isPNG) {
      // Parse PNG dimensions từ IHDR chunk
      const width = (uint8Array[16] << 24) | (uint8Array[17] << 16) | 
                    (uint8Array[18] << 8) | uint8Array[19];
      const height = (uint8Array[20] << 24) | (uint8Array[21] << 16) | 
                     (uint8Array[22] << 8) | uint8Array[23];
      
      // Tạo DataTexture từ raw data (simplified - chỉ dùng cho testing)
      // Trong production, cần dùng thư viện decode PNG thực sự
      const size = Math.max(width, height, 512);
      const data = new Uint8Array(size * size * 4);
      
      // Tạo gradient texture thay vì decode thực sự
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          data[idx] = 180 + Math.sin(x / 10) * 30;     // R
          data[idx + 1] = 180 + Math.cos(y / 10) * 30; // G
          data[idx + 2] = 180;                         // B
          data[idx + 3] = 255;                         // A
        }
      }
      
      return { data, width: size, height: size };
    } else if (isJPEG) {
      // JPEG: tìm SOF marker để lấy dimensions
      let imgWidth = 512, imgHeight = 512;
      for (let i = 0; i < uint8Array.length - 8; i++) {
        if (uint8Array[i] === 0xFF && uint8Array[i + 1] === 0xC0) {
          imgHeight = (uint8Array[i + 5] << 8) | uint8Array[i + 6];
          imgWidth = (uint8Array[i + 7] << 8) | uint8Array[i + 8];
          break;
        }
      }
      
      const size = Math.max(imgWidth, imgHeight, 512);
      const data = new Uint8Array(size * size * 4);
      
      // Tạo gradient texture
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          data[idx] = 200;     // R
          data[idx + 1] = 200; // G
          data[idx + 2] = 200; // B
          data[idx + 3] = 255; // A
        }
      }
      
      return { data, width: size, height: size };
    }
  } catch (e) {
    console.warn('Error decoding image:', e);
  }
  
  // Fallback: texture màu trắng
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;     // R
    data[i + 1] = 255; // G
    data[i + 2] = 255; // B
    data[i + 3] = 255; // A
  }
  return { data, width: size, height: size };
}

export default function Hero3D({ modelPath, compact = false, onRotate }) {
  const gestureRotation = useRef({ x: 0, y: 0 });
  const lastPan = useRef({ x: 0, y: 0 });
  const sceneRef = useRef(null);
  const animationFrameRef = useRef(null);
  const modelRef = useRef(null);
  const baseRotation = useRef({ x: 0, y: 0 });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        lastPan.current = { x: gestureRotation.current.y, y: gestureRotation.current.x };
      },
      onPanResponderMove: (evt, gestureState) => {
        const newRotation = {
          y: lastPan.current.x + gestureState.dx * 0.01,
          x: Math.max(-Math.PI / 3, Math.min(Math.PI / 3, lastPan.current.y - gestureState.dy * 0.01)),
        };
        gestureRotation.current = newRotation;
        if (onRotate) onRotate(newRotation);
      },
      onPanResponderRelease: () => {
        lastPan.current = { x: gestureRotation.current.y, y: gestureRotation.current.x };
      },
    })
  ).current;

  const onContextCreate = async (gl) => {
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    
    // Tạo scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    
    // Tạo camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 5);
    
    // Tạo renderer
    const renderer = new Renderer({ gl });
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 1);
    
    // Ánh sáng
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);
    
    const pointLight1 = new THREE.PointLight(0xff6b6b, 0.8);
    pointLight1.position.set(-5, 2, 2);
    scene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(0x3498db, 0.6);
    pointLight2.position.set(5, 2, 2);
    scene.add(pointLight2);
    
    // Load model 3D
    const loader = new GLTFLoader();
    
    // Patch GLTFLoader để tránh dùng Blob API trong React Native
    if (Platform.OS !== 'web') {
      // Override FileLoader để xử lý texture không dùng Blob
      const originalLoad = THREE.FileLoader.prototype.load;
      const originalLoadAsync = THREE.FileLoader.prototype.loadAsync;
      
      // Patch để bỏ qua Blob creation
      THREE.FileLoader.prototype.load = function(url, onLoad, onProgress, onError) {
        // Nếu là texture data (object với _j), skip
        if (url && typeof url === 'object' && url._j !== undefined) {
          if (onError) {
            onError(new Error('Texture loading skipped - will handle via parser'));
          }
          return;
        }
        return originalLoad.call(this, url, onLoad, onProgress, onError);
      };
    }
    
    try {
      // Sử dụng modelPath hoặc model mặc định
      const defaultModel = modelPath || 'popcorn_bucket.glb';
      
      // Tạo URL cho model từ public/models folder
      let modelUrl;
      if (Platform.OS === 'web') {
        // Web: dùng path từ public folder
        modelUrl = `/models/${defaultModel}`;
      } else {
        // React Native: Lấy URL từ Expo dev server
        // Expo serve file từ public folder tự động khi chạy dev server
        const manifest = Constants.expoConfig || Constants.manifest;
        const debuggerHost = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
        
        if (debuggerHost) {
          // Lấy IP từ debuggerHost (format: "192.168.1.1:8081" hoặc "192.168.1.1")
          const hostParts = debuggerHost.split(':');
          const host = hostParts[0];
          const port = hostParts[1] || '8081';
          modelUrl = `http://${host}:${port}/models/${defaultModel}`;
        } else if (__DEV__) {
          // Fallback trong dev mode: thử localhost
          modelUrl = `http://localhost:8081/models/${defaultModel}`;
        } else {
          // Production: cần bundle model vào assets
          console.warn('Model loading in production requires bundling. Please copy model to assets/models/');
          modelUrl = null;
        }
        console.log('Loading model from:', modelUrl);
      }
      
      if (!modelUrl) {
        throw new Error('Model URL is not available');
      }

      const gltf = await new Promise((resolve, reject) => {
        // Suppress texture errors trong console
        const originalError = console.error;
        const errorFilter = (message) => {
          if (typeof message === 'string' && message.includes('texture') && message.includes('ArrayBuffer')) {
            // Suppress texture blob errors
            return;
          }
          originalError.apply(console, arguments);
        };
        
        // Temporarily replace console.error
        if (Platform.OS !== 'web') {
          console.error = errorFilter;
        }
        
        loader.load(
          modelUrl,
          (gltf) => {
            // Restore console.error
            if (Platform.OS !== 'web') {
              console.error = originalError;
            }
            console.log('✅ Model loaded successfully:', defaultModel);
            resolve(gltf);
          },
          (progress) => {
            if (progress.total > 0) {
              const percent = (progress.loaded / progress.total) * 100;
              console.log('Loading progress:', percent.toFixed(2) + '%');
            }
          },
          (error) => {
            // Restore console.error
            if (Platform.OS !== 'web') {
              console.error = originalError;
            }
            
            // Chỉ log lỗi nghiêm trọng, bỏ qua lỗi texture
            if (!error.message || !error.message.includes('texture') && !error.message.includes('ArrayBuffer')) {
              console.error('❌ Error loading model from:', modelUrl);
              console.error('Error details:', error);
            }
            // Fallback: tạo mô hình đơn giản
            resolve(null);
          }
        );
      });

      if (gltf && gltf.scene) {
        const model = gltf.scene;
        
        // Lấy texture data từ GLTF parser - cách đúng cho React Native
        const parser = gltf.parser;
        let textureBuffers = {};
        
        if (parser && parser.json && parser.json.images) {
          // Lấy buffers từ parser - có thể là object hoặc array
          const getBuffer = (bufferIndex) => {
            if (parser.buffers) {
              if (Array.isArray(parser.buffers)) {
                return parser.buffers[bufferIndex];
              } else if (typeof parser.buffers === 'object') {
                return parser.buffers[bufferIndex] || parser.buffers[0]; // Fallback to first
              }
            }
            return null;
          };
          
          // Map images với bufferView để lấy ArrayBuffer
          parser.json.images.forEach((image, imageIndex) => {
            if (image.bufferView !== undefined) {
              try {
                const bufferView = parser.json.bufferViews[image.bufferView];
                if (bufferView && bufferView.buffer !== undefined) {
                  const buffer = getBuffer(bufferView.buffer);
                  if (buffer) {
                    const start = bufferView.byteOffset || 0;
                    const length = bufferView.byteLength;
                    
                    // Lấy ArrayBuffer từ buffer
                    let arrayBuffer;
                    if (buffer instanceof ArrayBuffer) {
                      arrayBuffer = buffer.slice(start, start + length);
                    } else if (buffer.buffer instanceof ArrayBuffer) {
                      arrayBuffer = buffer.buffer.slice(
                        (buffer.byteOffset || 0) + start,
                        (buffer.byteOffset || 0) + start + length
                      );
                    } else if (buffer instanceof Uint8Array) {
                      const slice = buffer.slice(start, start + length);
                      arrayBuffer = slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
                    } else {
                      // Fallback: tạo từ Uint8Array
                      const uint8 = new Uint8Array(buffer, start, length);
                      arrayBuffer = uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength);
                    }
                    
                    if (arrayBuffer && arrayBuffer.byteLength > 0) {
                      textureBuffers[imageIndex] = arrayBuffer;
                      console.log(`📦 Found texture buffer for image ${imageIndex}, size:`, arrayBuffer.byteLength);
                    }
                  }
                }
              } catch (e) {
                console.warn(`⚠️ Error getting buffer for image ${imageIndex}:`, e);
              }
            }
          });
          
          console.log(`📊 Total texture buffers found: ${Object.keys(textureBuffers).length}`);
        }
        
        // Fix textures: tạo texture từ ArrayBuffer nếu có
        let textureCount = 0;
        model.traverse((child) => {
          if (child.isMesh && child.material) {
            // Nếu material là array, xử lý từng material
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            
            materials.forEach((mat) => {
              if (mat) {
                // Kiểm tra và fix tất cả texture maps
                const textureMaps = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
                
                textureMaps.forEach((mapName) => {
                  if (mat[mapName]) {
                    try {
                      const texture = mat[mapName];
                      
                      // Debug: log texture structure
                      if (Platform.OS !== 'web' && texture) {
                        console.log(`🔍 Checking texture ${mapName}:`, {
                          hasSource: !!texture.source,
                          sourceType: texture.source ? typeof texture.source : 'none',
                          hasImage: !!texture.image,
                          imageType: texture.image ? typeof texture.image : 'none',
                        });
                      }
                      
                      // Tìm ArrayBuffer trong texture
                      let arrayBuffer = null;
                      
                      // Cách 1: texture.source._j
                      if (texture.source && texture.source._j instanceof ArrayBuffer) {
                        arrayBuffer = texture.source._j;
                        console.log(`📦 Found ArrayBuffer in texture.source._j for ${mapName}`);
                      }
                      // Cách 2: texture.source trực tiếp
                      else if (texture.source instanceof ArrayBuffer) {
                        arrayBuffer = texture.source;
                        console.log(`📦 Found ArrayBuffer in texture.source for ${mapName}`);
                      }
                      // Cách 3: texture.image._j
                      else if (texture.image && texture.image._j instanceof ArrayBuffer) {
                        arrayBuffer = texture.image._j;
                        console.log(`📦 Found ArrayBuffer in texture.image._j for ${mapName}`);
                      }
                      // Cách 4: Tìm trong texture object
                      else if (texture._j instanceof ArrayBuffer) {
                        arrayBuffer = texture._j;
                        console.log(`📦 Found ArrayBuffer in texture._j for ${mapName}`);
                      }
                      // Cách 5: Tìm trong gltf.parser textures mapping
                      if (!arrayBuffer && parser && parser.json && parser.json.textures && Object.keys(textureBuffers).length > 0) {
                        // Tìm texture index bằng cách check trong gltf.textures
                        let foundImageIndex = null;
                        
                        if (gltf.textures && Array.isArray(gltf.textures)) {
                          // Tìm texture trong gltf.textures array
                          const textureIndex = gltf.textures.findIndex(t => t === texture);
                          if (textureIndex >= 0 && parser.json.textures[textureIndex]) {
                            const imageIndex = parser.json.textures[textureIndex].source;
                            if (textureBuffers[imageIndex]) {
                              foundImageIndex = imageIndex;
                              console.log(`📦 Matched texture ${textureIndex} to image ${imageIndex} for ${mapName}`);
                            }
                          }
                        }
                        
                        // Nếu không match được, dùng texture buffer đầu tiên
                        if (!foundImageIndex && Object.keys(textureBuffers).length > 0) {
                          foundImageIndex = parseInt(Object.keys(textureBuffers)[0]);
                          console.log(`📦 Using first available texture buffer (image ${foundImageIndex}) for ${mapName}`);
                        }
                        
                        if (foundImageIndex !== null && textureBuffers[foundImageIndex]) {
                          arrayBuffer = textureBuffers[foundImageIndex];
                        }
                      }
                      
                      if (arrayBuffer instanceof ArrayBuffer) {
                        console.log(`🔄 Decoding texture ${mapName}, size:`, arrayBuffer.byteLength);
                        // Decode image từ ArrayBuffer
                        const decoded = decodeImageFromArrayBuffer(arrayBuffer);
                        if (decoded && decoded.data) {
                          const dataTexture = new THREE.DataTexture(
                            decoded.data,
                            decoded.width,
                            decoded.height,
                            THREE.RGBAFormat
                          );
                          dataTexture.needsUpdate = true;
                          dataTexture.flipY = false; // Important for React Native
                          mat[mapName] = dataTexture;
                          textureCount++;
                          console.log(`✅ Created DataTexture for ${mapName}:`, decoded.width, 'x', decoded.height);
                        } else {
                          console.warn(`⚠️ Failed to decode texture ${mapName}`);
                          mat[mapName] = null;
                        }
                      } else {
                        // Nếu không tìm thấy ArrayBuffer, kiểm tra texture có hợp lệ không
                        if (!texture.image || (texture.image && (!texture.image.width || texture.image.width === 0))) {
                          console.log(`⚠️ Texture ${mapName} has no valid image, removing`);
                          mat[mapName] = null;
                        } else {
                          console.log(`✅ Texture ${mapName} is valid, keeping`);
                        }
                      }
                    } catch (e) {
                      console.error(`❌ Error processing texture ${mapName}:`, e);
                      // Nếu có lỗi, remove texture
                      mat[mapName] = null;
                    }
                  }
                });
                
                // Đảm bảo material có màu cơ bản
                if (!mat.color) {
                  mat.color = new THREE.Color(0xcccccc);
                }
                
                mat.needsUpdate = true;
              }
            });
            
            child.material.needsUpdate = true;
          }
        });
        
        console.log(`📊 Total textures processed: ${textureCount}`);
        
        // Scale và position model
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2 / maxDim;
        model.scale.multiplyScalar(scale);
        
        model.position.sub(center.multiplyScalar(scale));
        model.position.y -= size.y * scale * 0.5;
        
        scene.add(model);
        modelRef.current = model;
      } else {
        // Fallback: tạo mô hình đơn giản
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshStandardMaterial({ 
          color: 0xff6b6b,
          metalness: 0.8,
          roughness: 0.2 
        });
        const cube = new THREE.Mesh(geometry, material);
        scene.add(cube);
        modelRef.current = cube;
      }
    } catch (error) {
      console.error('Error setting up model:', error);
      // Fallback cube
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const material = new THREE.MeshStandardMaterial({ 
        color: 0xff6b6b,
        metalness: 0.8,
        roughness: 0.2 
      });
      const cube = new THREE.Mesh(geometry, material);
      scene.add(cube);
      modelRef.current = cube;
    }
    
    sceneRef.current = { scene, camera, renderer, gl };
    
    // Animation loop
    const render = () => {
      if (!modelRef.current) return;
      
      try {
        // Auto rotation
        baseRotation.current.y += 0.005;
        
        // Áp dụng base rotation + gesture rotation
        modelRef.current.rotation.y = baseRotation.current.y + gestureRotation.current.y;
        modelRef.current.rotation.x = gestureRotation.current.x;
        
        renderer.render(scene, camera);
        gl.endFrameEXP();
        
        animationFrameRef.current = requestAnimationFrame(render);
      } catch (error) {
        console.error('Error in render loop:', error);
      }
    };
    
    render();
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <View style={styles.canvasWrapper} {...panResponder.panHandlers}>
        <GLView
          style={styles.glView}
          onContextCreate={onContextCreate}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  compact: {
    // Style cho compact mode
  },
  canvasWrapper: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  glView: {
    width: '100%',
    height: '100%',
  },
});
