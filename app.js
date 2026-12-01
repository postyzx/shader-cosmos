/**
 * SHADER COSMOS — WebGL2 / WebGL1 Engine, Interactive Uniforms & 1080p Exporter
 */

(function () {
  'use strict';

  const { VERTEX_SHADER_SOURCE, SHADER_SCENES } = window.SHADER_COSMOS_DATA;

  // DOM References
  const canvas = document.getElementById('gl-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');
  const fallbackMsg = document.getElementById('fallback-message');
  const hudRestorePill = document.getElementById('hud-restore-pill');
  const inspectorPanel = document.getElementById('inspector-panel');
  const shaderTabsEl = document.getElementById('shader-tabs');

  const fpsValEl = document.getElementById('fps-value');
  const resValEl = document.getElementById('res-value');
  const ctxValEl = document.getElementById('ctx-value');
  const mouseCoordsEl = document.getElementById('mouse-coords');

  const activeNameEl = document.getElementById('active-shader-name');
  const activeIndexEl = document.getElementById('active-shader-index');
  const activeDescEl = document.getElementById('active-shader-desc');

  const sliderSpeed = document.getElementById('slider-speed');
  const sliderScale = document.getElementById('slider-scale');
  const sliderHue = document.getElementById('slider-hue');
  const sliderIntensity = document.getElementById('slider-intensity');

  const valSpeed = document.getElementById('val-speed');
  const valScale = document.getElementById('val-scale');
  const valHue = document.getElementById('val-hue');
  const valIntensity = document.getElementById('val-intensity');

  const btnPlay = document.getElementById('btn-play');
  const iconPause = document.getElementById('icon-pause');
  const iconPlay = document.getElementById('icon-play');
  const btnExport = document.getElementById('btn-export');
  const btnCode = document.getElementById('btn-code');
  const btnHideHud = document.getElementById('btn-hide-hud');
  const btnInspectorToggle = document.getElementById('btn-inspector-toggle');
  const btnOrbit = document.getElementById('btn-orbit');
  const orbitLabel = document.getElementById('orbit-label');
  const btnQuality = document.getElementById('btn-quality');
  const qualityLabel = document.getElementById('quality-label');
  const btnRandomize = document.getElementById('btn-randomize');
  const btnReset = document.getElementById('btn-reset');

  const codeModal = document.getElementById('code-modal');
  const codeModalBackdrop = document.getElementById('code-modal-backdrop');
  const codeModalTitle = document.getElementById('code-modal-title');
  const glslCodeOutput = document.getElementById('glsl-code-output');
  const btnCopyGlsl = document.getElementById('btn-copy-glsl');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const toastEl = document.getElementById('toast');

  // Engine State
  const state = {
    activeIndex: 0,
    isPlaying: true,
    hudHidden: false,
    mouseReactive: true,
    ultraDpr: false,
    simTime: 0,
    lastFrameTs: 0,
    uniforms: {
      speed: 1.0,
      scale: 1.0,
      hue: 0.0,
      intensity: 1.05,
    },
    targetMouse: { x: 0.5, y: 0.5 },
    smoothMouse: { x: 0.5, y: 0.5 },
    fpsFrames: 0,
    fpsLastSample: 0,
    toastTimer: null,
  };

  let gl = null;
  let contextLabel = 'WEBGL1';
  let quadBuffer = null;
  const compiledPrograms = new Map();

  // Toast helper
  function showToast(message) {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    toastEl.textContent = message;
    toastEl.hidden = false;
    state.toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  // Initialize WebGL2 with automatic WebGL1 fallback
  function initWebGL() {
    const opts = {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    };

    gl = canvas.getContext('webgl2', opts);
    if (gl) {
      contextLabel = 'WEBGL2';
    } else {
      gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
      contextLabel = 'WEBGL1';
    }

    if (!gl) {
      fallbackEl.hidden = false;
      fallbackMsg.textContent =
        'Unable to acquire a WebGL2 or WebGL1 GPU context in this browser. Hardware acceleration may be disabled.';
      return false;
    }

    ctxValEl.textContent = contextLabel;

    // Create fullscreen quad vertex buffer
    quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      state.isPlaying = false;
      showToast('WebGL context lost — waiting to restore');
    });

    canvas.addEventListener('webglcontextrestored', () => {
      compiledPrograms.clear();
      initWebGL();
      selectScene(state.activeIndex, false);
      state.isPlaying = true;
      showToast('WebGL context restored');
    });

    return true;
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Unknown GLSL compilation error';
      gl.deleteShader(shader);
      throw new Error(log);
    }
    return shader;
  }

  function getOrCompileProgram(scene) {
    if (compiledPrograms.has(scene.id)) {
      return compiledPrograms.get(scene.id);
    }

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fs = compileShader(gl.FRAGMENT_SHADER, scene.fragment);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Unknown program link error';
      gl.deleteProgram(program);
      throw new Error(log);
    }

    const entry = {
      program,
      attribPos: gl.getAttribLocation(program, 'a_position'),
      locs: {
        resolution: gl.getUniformLocation(program, 'u_resolution'),
        time: gl.getUniformLocation(program, 'u_time'),
        mouse: gl.getUniformLocation(program, 'u_mouse'),
        speed: gl.getUniformLocation(program, 'u_speed'),
        scale: gl.getUniformLocation(program, 'u_scale'),
        hue: gl.getUniformLocation(program, 'u_hue'),
        intensity: gl.getUniformLocation(program, 'u_intensity'),
      },
    };

    compiledPrograms.set(scene.id, entry);
    return entry;
  }

  // Resize WebGL drawing buffer cleanly according to DPR policy
  function resizeCanvas() {
    if (!gl) return;
    const rawDpr = window.devicePixelRatio || 1;
    const cap = state.ultraDpr ? Math.min(rawDpr, 2.5) : Math.min(rawDpr, 1.5);
    const width = Math.max(1, Math.floor(window.innerWidth * cap));
    const height = Math.max(1, Math.floor(window.innerHeight * cap));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    resValEl.textContent = `${width}×${height}`;
  }

  // Render one frame at the given dimensions
  function renderFrame(width, height) {
    if (!gl) return;
    const scene = SHADER_SCENES[state.activeIndex];
    const entry = getOrCompileProgram(scene);

    gl.viewport(0, 0, width, height);
    gl.useProgram(entry.program);

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(entry.attribPos);
    gl.vertexAttribPointer(entry.attribPos, 2, gl.FLOAT, false, 0, 0);

    const { locs } = entry;
    gl.uniform2f(locs.resolution, width, height);
    gl.uniform1f(locs.time, state.simTime);
    gl.uniform2f(locs.mouse, state.smoothMouse.x, state.smoothMouse.y);
    gl.uniform1f(locs.speed, state.uniforms.speed);
    gl.uniform1f(locs.scale, state.uniforms.scale);
    gl.uniform1f(locs.hue, state.uniforms.hue);
    gl.uniform1f(locs.intensity, state.uniforms.intensity);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  // True 1920x1080 PNG Snapshot Exporter
  function export1080pSnapshot() {
    if (!gl) return;
    const scene = SHADER_SCENES[state.activeIndex];
    const prevW = canvas.width;
    const prevH = canvas.height;
    const exportW = 1920;
    const exportH = 1080;

    try {
      canvas.width = exportW;
      canvas.height = exportH;
      renderFrame(exportW, exportH);
      gl.finish();

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      link.download = `shader-cosmos-${scene.id}-1080p-${stamp}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast(`Exported 1920×1080 PNG · ${scene.name}`);
    } catch (err) {
      showToast('Export failed: ' + err.message);
    } finally {
      canvas.width = prevW;
      canvas.height = prevH;
      renderFrame(prevW, prevH);
    }
  }

  // Build bottom gallery dock buttons
  function buildSceneDock() {
    shaderTabsEl.innerHTML = '';
    SHADER_SCENES.forEach((scene, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shader-tab' + (idx === state.activeIndex ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === state.activeIndex ? 'true' : 'false');
      btn.dataset.index = String(idx);
      btn.innerHTML = `
        <span class="tab-swatch" style="background: ${scene.swatch}"></span>
        <span class="tab-info">
          <span class="tab-idx">${scene.index} // ${scene.shortTag.toUpperCase()}</span>
          <span class="tab-name">${scene.name}</span>
        </span>
      `;
      btn.addEventListener('click', () => selectScene(idx, true));
      shaderTabsEl.appendChild(btn);
    });
  }

  function syncUniformUI() {
    sliderSpeed.value = String(state.uniforms.speed);
    sliderScale.value = String(state.uniforms.scale);
    sliderHue.value = String(state.uniforms.hue);
    sliderIntensity.value = String(state.uniforms.intensity);

    valSpeed.textContent = `${state.uniforms.speed.toFixed(2)}×`;
    valScale.textContent = `${state.uniforms.scale.toFixed(2)}×`;
    valHue.textContent = `${Math.round(state.uniforms.hue * 360)}°`;
    valIntensity.textContent = state.uniforms.intensity.toFixed(2);
  }

  function selectScene(index, resetUniforms) {
    const safeIdx = ((index % SHADER_SCENES.length) + SHADER_SCENES.length) % SHADER_SCENES.length;
    state.activeIndex = safeIdx;
    const scene = SHADER_SCENES[safeIdx];

    if (resetUniforms) {
      state.uniforms = { ...scene.defaults };
      syncUniformUI();
    }

    // Update CSS accent variable to harmonize with active shader
    document.documentElement.style.setProperty('--accent', scene.accent);

    activeNameEl.textContent = scene.name;
    activeIndexEl.textContent = `${scene.index} / 0${SHADER_SCENES.length}`;
    activeDescEl.textContent = scene.description;

    const tabs = shaderTabsEl.querySelectorAll('.shader-tab');
    tabs.forEach((tab, idx) => {
      const isActive = idx === safeIdx;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (!codeModal.hidden) {
      codeModalTitle.textContent = `${scene.index} · ${scene.name}`;
      glslCodeOutput.textContent = scene.fragment;
    }

    try {
      getOrCompileProgram(scene);
      renderFrame(canvas.width, canvas.height);
    } catch (err) {
      fallbackEl.hidden = false;
      fallbackMsg.textContent = `Shader compile error (${scene.name}): ${err.message}`;
    }
  }

  function togglePlay() {
    state.isPlaying = !state.isPlaying;
    iconPause.hidden = !state.isPlaying;
    iconPlay.hidden = state.isPlaying;
    btnPlay.setAttribute('aria-pressed', state.isPlaying ? 'false' : 'true');
    const label = btnPlay.querySelector('.btn-label');
    if (label) label.textContent = state.isPlaying ? 'Pause' : 'Play';
    showToast(state.isPlaying ? 'Simulation resumed' : 'Simulation paused');
  }

  function toggleHud(forceHidden) {
    state.hudHidden = typeof forceHidden === 'boolean' ? forceHidden : !state.hudHidden;
    document.body.classList.toggle('hud-hidden', state.hudHidden);
    hudRestorePill.hidden = !state.hudHidden;
    if (state.hudHidden) {
      showToast('HUD hidden — press H to restore');
    }
  }

  function openCodeModal() {
    const scene = SHADER_SCENES[state.activeIndex];
    codeModalTitle.textContent = `${scene.index} · ${scene.name}`;
    glslCodeOutput.textContent = scene.fragment;
    codeModal.hidden = false;
  }

  function closeCodeModal() {
    codeModal.hidden = true;
  }

  // Bind UI & Pointer Events
  function bindEvents() {
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (!state.isPlaying) {
        renderFrame(canvas.width, canvas.height);
      }
    });

    // Smooth interactive mouse & touch tracking on canvas
    const updatePointer = (clientX, clientY) => {
      if (!state.mouseReactive) return;
      const nx = Math.min(1, Math.max(0, clientX / Math.max(1, window.innerWidth)));
      const ny = Math.min(1, Math.max(0, 1 - clientY / Math.max(1, window.innerHeight)));
      state.targetMouse.x = nx;
      state.targetMouse.y = ny;
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        updatePointer(e.clientX, e.clientY);
      },
      { passive: true }
    );

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        updatePointer(e.clientX, e.clientY);
      },
      { passive: true }
    );

    // Uniform Sliders
    sliderSpeed.addEventListener('input', () => {
      state.uniforms.speed = parseFloat(sliderSpeed.value);
      valSpeed.textContent = `${state.uniforms.speed.toFixed(2)}×`;
    });

    sliderScale.addEventListener('input', () => {
      state.uniforms.scale = parseFloat(sliderScale.value);
      valScale.textContent = `${state.uniforms.scale.toFixed(2)}×`;
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
    });

    sliderHue.addEventListener('input', () => {
      state.uniforms.hue = parseFloat(sliderHue.value);
      valHue.textContent = `${Math.round(state.uniforms.hue * 360)}°`;
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
    });

    sliderIntensity.addEventListener('input', () => {
      state.uniforms.intensity = parseFloat(sliderIntensity.value);
      valIntensity.textContent = state.uniforms.intensity.toFixed(2);
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
    });

    // Action Buttons
    btnPlay.addEventListener('click', togglePlay);
    btnExport.addEventListener('click', export1080pSnapshot);
    btnCode.addEventListener('click', openCodeModal);
    btnHideHud.addEventListener('click', () => toggleHud(true));
    hudRestorePill.addEventListener('click', () => toggleHud(false));

    btnInspectorToggle.addEventListener('click', () => {
      const open = inspectorPanel.classList.toggle('mobile-open');
      btnInspectorToggle.setAttribute('aria-expanded', String(open));
    });

    btnOrbit.addEventListener('click', () => {
      state.mouseReactive = !state.mouseReactive;
      btnOrbit.classList.toggle('active', state.mouseReactive);
      orbitLabel.textContent = state.mouseReactive ? 'Mouse Reactive' : 'Auto-Orbit';
      showToast(state.mouseReactive ? 'Interactive pointer reaction enabled' : 'Autonomous orbit active');
    });

    btnQuality.addEventListener('click', () => {
      state.ultraDpr = !state.ultraDpr;
      btnQuality.classList.toggle('active', state.ultraDpr);
      qualityLabel.textContent = state.ultraDpr ? 'Ultra Native DPR' : 'HiDPI Auto';
      resizeCanvas();
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
      showToast(state.ultraDpr ? 'Render quality: Native HiDPI' : 'Render quality: Balanced HiDPI');
    });

    btnRandomize.addEventListener('click', () => {
      state.uniforms.speed = Number((0.45 + Math.random() * 1.45).toFixed(2));
      state.uniforms.scale = Number((0.65 + Math.random() * 1.35).toFixed(2));
      state.uniforms.hue = Number(Math.random().toFixed(3));
      state.uniforms.intensity = Number((0.8 + Math.random() * 0.75).toFixed(2));
      syncUniformUI();
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
      showToast('Randomized shader uniforms');
    });

    btnReset.addEventListener('click', () => {
      const scene = SHADER_SCENES[state.activeIndex];
      state.uniforms = { ...scene.defaults };
      state.targetMouse = { x: 0.5, y: 0.5 };
      syncUniformUI();
      if (!state.isPlaying) renderFrame(canvas.width, canvas.height);
      showToast(`Reset ${scene.name} defaults`);
    });

    // Code Modal
    btnCloseModal.addEventListener('click', closeCodeModal);
    codeModalBackdrop.addEventListener('click', closeCodeModal);
    btnCopyGlsl.addEventListener('click', async () => {
      const source = SHADER_SCENES[state.activeIndex].fragment;
      try {
        await navigator.clipboard.writeText(source);
        showToast('GLSL fragment source copied to clipboard');
      } catch (_err) {
        showToast('Clipboard unavailable in this context');
      }
    });

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }

      if (e.key === 'Escape' && !codeModal.hidden) {
        closeCodeModal();
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'h') {
        e.preventDefault();
        toggleHud();
      } else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (lower === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        export1080pSnapshot();
      } else if (lower === 'r' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        btnReset.click();
      } else if (lower === 'g') {
        e.preventDefault();
        if (codeModal.hidden) openCodeModal();
        else closeCodeModal();
      } else if (e.key >= '1' && e.key <= '4') {
        selectScene(parseInt(e.key, 10) - 1, true);
      }
    });
  }

  // Animation & Telemetry Loop
  function tick(now) {
    requestAnimationFrame(tick);

    if (!state.lastFrameTs) {
      state.lastFrameTs = now;
      state.fpsLastSample = now;
    }

    const dt = Math.min((now - state.lastFrameTs) / 1000, 0.08);
    state.lastFrameTs = now;

    // Smooth mouse damping or autonomous figure-eight orbit
    if (state.mouseReactive) {
      const ease = 1 - Math.exp(-dt * 7.5);
      state.smoothMouse.x += (state.targetMouse.x - state.smoothMouse.x) * ease;
      state.smoothMouse.y += (state.targetMouse.y - state.smoothMouse.y) * ease;
    } else if (state.isPlaying) {
      const t = state.simTime * 0.45;
      state.smoothMouse.x = 0.5 + Math.sin(t) * 0.24;
      state.smoothMouse.y = 0.5 + Math.sin(t * 0.7) * 0.16;
    }

    if (state.isPlaying) {
      state.simTime += dt * state.uniforms.speed;
      renderFrame(canvas.width, canvas.height);
    }

    // Update FPS & pointer readout ~twice per second
    state.fpsFrames += 1;
    const elapsed = now - state.fpsLastSample;
    if (elapsed >= 450) {
      const fps = Math.round((state.fpsFrames * 1000) / elapsed);
      fpsValEl.textContent = String(Math.min(fps, 240));
      fpsValEl.classList.toggle('warn', fps < 42);
      mouseCoordsEl.textContent = `${state.smoothMouse.x.toFixed(2)}, ${state.smoothMouse.y.toFixed(2)}`;
      state.fpsFrames = 0;
      state.fpsLastSample = now;
    }
  }

  // Bootstrap
  function init() {
    buildSceneDock();
    bindEvents();
    if (!initWebGL()) return;
    resizeCanvas();
    selectScene(0, true);
    requestAnimationFrame(tick);
  }

  init();
})();
